import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isAdminLevel, requireAuth } from '@/lib/jwt'
import { badRequest, forbidden, ok, serverError } from '@/lib/api-response'
import { paginate, parsePagination } from '@/lib/helpers'
import { paymentStatusSql } from '@/lib/credit-payment-report'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  const { page } = parsePagination(request.nextUrl.searchParams, ['createdAt'])
  const limit = 10
  if (!Number.isSafeInteger(page) || page > 1_000_000) return badRequest('Halaman tidak valid')
  const status = request.nextUrl.searchParams.get('status') ?? 'all'
  if (!['all', 'paid', 'expired', 'pending'].includes(status)) return badRequest('Status tidak valid')

  try {
    const base = Prisma.sql`WITH payments AS (
      SELECT p.id, p."createdAt", ${paymentStatusSql} AS status
      FROM "tbl_credit_purchases" p WHERE p."paymentId" IS NOT NULL
    )`
    const filter = status === 'all' ? Prisma.empty : Prisma.sql`WHERE status = ${status}`
    const [ids, totals] = await Promise.all([
      prisma.$queryRaw<{ id: string; status: string }[]>(Prisma.sql`${base}
        SELECT id, status FROM payments ${filter} ORDER BY "createdAt" DESC, id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`),
      prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`${base} SELECT COUNT(*)::bigint AS count FROM payments ${filter}`),
    ])
    const purchases = ids.length ? await prisma.creditPurchase.findMany({
      where: { id: { in: ids.map((row) => row.id) } },
      select: { id: true, userId: true, quantity: true, amount: true, paymentId: true, paidAt: true, createdAt: true },
      take: limit,
    }) : []
    const users = purchases.length ? await prisma.user.findMany({
        where: { id: { in: [...new Set(purchases.map((purchase) => purchase.userId))] } },
        select: { id: true, fullname: true, email: true },
        take: limit,
      }) : []
    const purchaseById = new Map(purchases.map((purchase) => [purchase.id, purchase]))
    const userById = new Map(users.map((user) => [user.id, user]))
    const rows = ids.flatMap(({ id, status }) => {
      const purchase = purchaseById.get(id)
      return purchase ? [{
        id: purchase.id,
        paymentId: purchase.paymentId,
        userId: purchase.userId,
        user: userById.get(purchase.userId) ?? null,
        quantity: purchase.quantity,
        amount: purchase.amount,
        createdAt: purchase.createdAt.toISOString(),
        paidAt: purchase.paidAt?.toISOString() ?? null,
        status,
      }] : []
    })
    return ok(paginate(rows, Number(totals[0]?.count ?? 0), page, limit))
  } catch {
    return serverError('Gagal memuat riwayat pembayaran QRIS')
  }
}
