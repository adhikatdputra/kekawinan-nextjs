import { nanoid } from 'nanoid'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { verifyPitiSignature } from '@/lib/piti-signature'

export async function POST(request: Request) {
  const secret = process.env.PITI_WEBHOOK_SECRET
  const apiKey = process.env.PITI_API_KEY
  if (!secret || !apiKey) return new Response('Webhook unavailable', { status: 500 })

  const body = Buffer.from(await request.arrayBuffer())
  const signature = request.headers.get('LayerbeatPay-Signature')
  if (!signature || !verifyPitiSignature(body, signature, secret)) {
    return new Response('Invalid signature', { status: 400 })
  }

  try {
    const event = JSON.parse(body.toString('utf8'))
    const mode = apiKey.startsWith('lbp_test_') ? 'test' : 'live'
    if (typeof event.id !== 'string' || event.id.length < 1 || event.id.length > 64 ||
        typeof event.type !== 'string' || event.type.length < 1 || event.type.length > 64 || event.mode !== mode) {
      return new Response('Invalid event', { status: 400 })
    }

    let receipt
    try {
      receipt = await prisma.pitiWebhookReceipt.create({
        data: {
          id: event.id,
          type: event.type,
          body: body.toString('utf8'),
          signature,
          processedAt: event.type === 'payment.paid' || event.type === 'payment.expired' ? null : new Date(),
        },
        select: { processedAt: true },
      })
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error
      receipt = await prisma.pitiWebhookReceipt.findUnique({ where: { id: event.id }, select: { processedAt: true } })
    }
    if (!receipt) throw new Error('Receipt missing')
    if (receipt.processedAt || (event.type !== 'payment.paid' && event.type !== 'payment.expired')) return new Response(null, { status: 200 })

    const payment = event.data
    if (!payment || payment.status !== (event.type === 'payment.paid' ? 'paid' : 'expired') || payment.method !== 'qris' || payment.currency !== 'IDR' ||
        payment.mode !== mode || typeof payment.id !== 'string' || typeof payment.reference !== 'string') {
      return new Response('Invalid payment', { status: 400 })
    }
    const purchase = await prisma.creditPurchase.findUnique({
      where: { id: payment.reference },
      select: { id: true, userId: true, quantity: true, amount: true, paymentId: true },
    })
    if (!purchase) return new Response('Purchase missing', { status: 500 })
    if (purchase.amount !== payment.amount || (purchase.paymentId && purchase.paymentId !== payment.id)) {
      return new Response('Payment mismatch', { status: 400 })
    }

    if (event.type === 'payment.expired') {
      await prisma.pitiWebhookReceipt.updateMany({
        where: { id: event.id, processedAt: null },
        data: { purchaseId: purchase.id, processedAt: new Date() },
      })
      return new Response(null, { status: 200 })
    }

    await prisma.$transaction(async (tx) => {
      const receiptClaim = await tx.pitiWebhookReceipt.updateMany({
        where: { id: event.id, processedAt: null },
        data: { processedAt: new Date(), purchaseId: purchase.id },
      })
      if (receiptClaim.count === 0) return

      const claimed = await tx.creditPurchase.updateMany({
        where: { id: purchase.id, paidAt: null, OR: [{ paymentId: null }, { paymentId: payment.id }] },
        data: { paymentId: payment.id, paidAt: new Date() },
      })
      if (claimed.count === 0) return

      // shortcut: purchases use internal codes because UserCredit requires one; split sources when accounting needs distinct ledgers.
      const redemptionCodeId = purchase.id
      await tx.redemptionCode.create({ data: {
        id: redemptionCodeId,
        code: `PITI-${purchase.id}`,
        packageType: 'GRAND',
        totalCredit: purchase.quantity,
        remainingCredit: 0,
        usedBy: purchase.userId,
        usedAt: new Date(),
        status: 'USED',
        note: `Pembelian QRIS ${payment.id}`,
        generatedBy: 'PITI',
      } })
      await tx.userCredit.createMany({ data: Array.from({ length: purchase.quantity }, () => ({
        id: nanoid(),
        userId: purchase.userId,
        packageType: 'GRAND' as const,
        redemptionCodeId,
      })) })
    })

    return new Response(null, { status: 200 })
  } catch {
    return new Response('Webhook processing failed', { status: 500 })
  }
}
