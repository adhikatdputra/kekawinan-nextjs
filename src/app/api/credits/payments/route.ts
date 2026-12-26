import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/jwt'
import { badRequest, ok, serverError } from '@/lib/api-response'
import { paginate, parsePagination } from '@/lib/helpers'
import { getOldPitiPaymentStatus } from '@/lib/piti-payment-status'

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  const { page, limit: requestedLimit } = parsePagination(request.nextUrl.searchParams, ['createdAt'])
  const limit = Math.min(requestedLimit, 10)
  if (!Number.isSafeInteger(page) || page > 1_000_000) return badRequest('Halaman tidak valid')

  try {
    const where = { userId: auth.id, paymentId: { not: null } }
    const [purchases, count] = await prisma.$transaction([
      prisma.creditPurchase.findMany({
        where,
        select: { id: true, quantity: true, amount: true, paymentId: true, checkoutUrl: true, paidAt: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.creditPurchase.count({ where }),
    ])
    const unpaidIds = purchases.filter((purchase) => !purchase.paidAt).map((purchase) => purchase.id)
    const expiredReceipts = unpaidIds.length ? await prisma.pitiWebhookReceipt.findMany({
      where: { purchaseId: { in: unpaidIds }, type: 'payment.expired' },
      select: { purchaseId: true },
      take: limit,
    }) : []
    const expiredIds = new Set(expiredReceipts.map((receipt) => receipt.purchaseId))

    const rows = await Promise.all(purchases.map(async (purchase) => {
      let status: 'paid' | 'expired' | 'pending' | 'processing' | 'unknown' = 'pending'
      if (purchase.paidAt) status = 'paid'
      else if (expiredIds.has(purchase.id)) status = 'expired'
      else {
        try {
          const providerStatus = await getOldPitiPaymentStatus(purchase, process.env.PITI_API_KEY)
          if (providerStatus === 'expired') status = 'expired'
          else if (providerStatus === 'paid') status = 'processing'
          else if (providerStatus === 'failed' || providerStatus === 'refunded') status = 'unknown'
        } catch {
          status = 'unknown'
        }
      }
      return {
        id: purchase.id,
        paymentId: purchase.paymentId,
        quantity: purchase.quantity,
        amount: purchase.amount,
        createdAt: purchase.createdAt.toISOString(),
        status,
        checkoutUrl: status === 'pending' ? purchase.checkoutUrl : null,
      }
    }))

    return ok(paginate(rows, count, page, limit))
  } catch {
    return serverError('Gagal memuat riwayat pembayaran')
  }
}
