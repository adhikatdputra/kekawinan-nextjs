import { Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdminLevel, requireAuth } from '@/lib/jwt'
import { badRequest, forbidden, ok, serverError } from '@/lib/api-response'
import { parseReportRange, paymentStatusSql } from '@/lib/credit-payment-report'

type StatusRow = { status: string; count: bigint }
type TrendRow = { bucket: string; transactions: bigint; amount: bigint; credits: bigint }

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  const range = parseReportRange(request.nextUrl.searchParams)
  if (!range) return badRequest('Rentang tanggal tidak valid atau lebih dari 366 hari')
  const unit = range.days <= 45 ? 'day' : range.days <= 180 ? 'week' : 'month'

  try {
    const [statuses, trend] = await Promise.all([
      prisma.$queryRaw<StatusRow[]>(Prisma.sql`
        SELECT status, COUNT(*)::bigint AS count FROM (
          SELECT ${paymentStatusSql} AS status
          FROM "tbl_credit_purchases" p
          WHERE p."paymentId" IS NOT NULL AND p."createdAt" >= ${range.start} AND p."createdAt" < ${range.end}
        ) purchases GROUP BY status`),
      prisma.$queryRaw<TrendRow[]>(Prisma.sql`
        SELECT to_char(date_trunc(${unit}, p."paidAt" AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM-DD') AS bucket,
          COUNT(*)::bigint AS transactions, COALESCE(SUM(p.amount), 0)::bigint AS amount,
          COALESCE(SUM(p.quantity), 0)::bigint AS credits
        FROM "tbl_credit_purchases" p
        WHERE p."paymentId" IS NOT NULL AND p."paidAt" >= ${range.start} AND p."paidAt" < ${range.end}
        GROUP BY 1 ORDER BY 1`),
    ])
    const counts = { paid: 0, expired: 0, pending: 0 }
    for (const row of statuses) if (row.status in counts) counts[row.status as keyof typeof counts] = Number(row.count)
    const values = new Map(trend.map((row) => [row.bucket, row]))
    const current = new Date(`${range.from}T00:00:00Z`)
    if (unit === 'week') current.setUTCDate(current.getUTCDate() - ((current.getUTCDay() + 6) % 7))
    if (unit === 'month') current.setUTCDate(1)
    const endDate = new Date(`${range.to}T00:00:00Z`)
    const series = []
    while (current <= endDate) {
      const bucket = current.toISOString().slice(0, 10)
      const row = values.get(bucket)
      series.push({ date: bucket, transactions: Number(row?.transactions ?? 0), amount: Number(row?.amount ?? 0), credits: Number(row?.credits ?? 0) })
      if (unit === 'day') current.setUTCDate(current.getUTCDate() + 1)
      else if (unit === 'week') current.setUTCDate(current.getUTCDate() + 7)
      else current.setUTCMonth(current.getUTCMonth() + 1)
    }
    return ok({ from: range.from, to: range.to, unit, counts, total: Object.values(counts).reduce((sum, value) => sum + value, 0),
      revenue: series.reduce((sum, row) => sum + row.amount, 0),
      successfulPayments: series.reduce((sum, row) => sum + row.transactions, 0),
      creditsSold: series.reduce((sum, row) => sum + row.credits, 0), series })
  } catch {
    return serverError('Gagal memuat laporan pembayaran QRIS')
  }
}
