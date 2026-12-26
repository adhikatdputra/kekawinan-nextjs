import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/jwt'
import { badRequest, conflict, created, notFound, ok, serverError } from '@/lib/api-response'
import { getOldPitiPaymentStatus } from '@/lib/piti-payment-status'

async function creditPrice() {
  const setting = await prisma.setting.findUnique({ where: { key: 'credit_value' }, select: { value: true } })
  const price = Number(setting?.value ?? '5000')
  if (!Number.isSafeInteger(price) || price < 1000 || price > 10_000_000) throw new Error('Invalid credit price')
  return price
}

async function isExpiredPurchase(purchase: { id: string; paymentId: string | null; amount: number; createdAt: Date }, apiKey?: string) {
  const expiredEvent = await prisma.pitiWebhookReceipt.findFirst({
    where: { purchaseId: purchase.id, type: 'payment.expired' },
    select: { id: true },
  })
  if (expiredEvent) return true

  return (await getOldPitiPaymentStatus(purchase, apiKey)) === 'expired'
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const intentId = request.nextUrl.searchParams.get('intentId')
    if (intentId) {
      const purchase = await prisma.creditPurchase.findFirst({
        where: { id: intentId, userId: auth.id },
        select: { id: true, quantity: true, amount: true, paymentId: true, checkoutUrl: true, paidAt: true, createdAt: true },
      })
      if (!purchase) return notFound('Pembayaran tidak ditemukan')
      const expired = purchase.paidAt === null && await isExpiredPurchase(purchase, process.env.PITI_API_KEY)
      return ok({ quantity: purchase.quantity, amount: purchase.amount, checkoutUrl: purchase.checkoutUrl, paid: purchase.paidAt !== null, expired })
    }
    if (!process.env.PITI_API_KEY || !process.env.PITI_WEBHOOK_SECRET) return serverError('Pembayaran QRIS belum tersedia')
    const pricePerCredit = await creditPrice()
    const candidate = await prisma.creditPurchase.findFirst({
      where: { userId: auth.id, paidAt: null, checkoutUrl: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, paymentId: true, amount: true, createdAt: true },
    })
    const pendingPurchase = candidate && !(await isExpiredPurchase(candidate, process.env.PITI_API_KEY)) ? { id: candidate.id } : null
    return ok({ pricePerCredit, maxCredits: Math.floor(10_000_000 / pricePerCredit), pendingPurchase })
  } catch {
    return serverError('Gagal memuat pembayaran QRIS')
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  const apiKey = process.env.PITI_API_KEY
  if (!apiKey || !process.env.PITI_WEBHOOK_SECRET) return serverError('Pembayaran QRIS belum tersedia')

  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') return badRequest('Data pembelian tidak valid')
    const { quantity, unitPrice, intentId } = body
    if (typeof intentId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(intentId)) {
      return badRequest('ID pembelian tidak valid')
    }
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 1000 || unitPrice > 10_000_000 ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > Math.floor(10_000_000 / unitPrice)) {
      return badRequest('Jumlah credit tidak valid')
    }

    const amount = quantity * unitPrice
    const select = { id: true, userId: true, quantity: true, amount: true, paymentId: true, checkoutUrl: true, returnUrl: true, paidAt: true, createdAt: true } as const
    let purchase = await prisma.creditPurchase.findUnique({ where: { id: intentId }, select })
    if (!purchase) {
      if (unitPrice !== await creditPrice()) return conflict('Harga credit berubah, coba lagi')
      const returnUrl = new URL(`/user/credit/success/${intentId}`, request.url)
      const validReturnUrl = returnUrl.protocol === 'https:' || (apiKey.startsWith('lbp_test_') && returnUrl.protocol === 'http:')
      try {
        purchase = await prisma.creditPurchase.create({
          data: { id: intentId, userId: auth.id, quantity, amount, returnUrl: validReturnUrl ? returnUrl.toString() : null },
          select,
        })
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error
        purchase = await prisma.creditPurchase.findUnique({ where: { id: intentId }, select })
      }
    }
    if (!purchase || purchase.userId !== auth.id || purchase.quantity !== quantity || purchase.amount !== amount) {
      return conflict('ID pembelian sudah digunakan untuk pesanan lain')
    }
    if (!purchase.paidAt && (purchase.paymentId || purchase.checkoutUrl) && await isExpiredPurchase(purchase, apiKey)) {
      return conflict('Pembayaran sudah kedaluwarsa, buat pembayaran baru')
    }
    if (purchase.checkoutUrl) return created({ checkoutUrl: purchase.checkoutUrl })

    const response = await fetch('https://pay.piti.id/v1/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': purchase.id,
      },
      body: JSON.stringify({
        amount,
        reference: purchase.id,
        method: 'qris',
        description: `${quantity} credit Kekawinan`,
        ...(purchase.returnUrl && { return_url: purchase.returnUrl }),
      }),
      cache: 'no-store',
    })
    if (!response.ok) return serverError('Gagal membuat pembayaran QRIS')

    const payment: { id?: string; checkout_url?: string; amount?: number; status?: string } = await response.json()
    if (!payment.id || !payment.checkout_url || payment.amount !== amount || !['pending', 'paid'].includes(payment.status ?? '') ||
        (purchase.paymentId && purchase.paymentId !== payment.id) ||
        !payment.checkout_url.startsWith('https://pay.piti.id/pay/')) {
      return serverError('Respons pembayaran QRIS tidak valid')
    }

    await prisma.creditPurchase.update({ where: { id: purchase.id }, data: { paymentId: payment.id, checkoutUrl: payment.checkout_url } })
    return created({ checkoutUrl: payment.checkout_url })
  } catch {
    return serverError('Gagal membuat pembayaran QRIS')
  }
}
