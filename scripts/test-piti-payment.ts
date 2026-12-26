import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { NextRequest } from 'next/server'

process.env.PITI_API_KEY = 'lbp_test_fake'
process.env.PITI_WEBHOOK_SECRET = 'whsec_fake'
process.env.SECRET_KEY_JWT = 'test-piti-payment'

const purchase = { id: 'order_1', userId: 'user_1', quantity: 2, amount: 10_000, paymentId: 'pay_1', paidAt: null as Date | null, createdAt: new Date() }
const codes: unknown[] = []
const credits: unknown[] = []
const purchases = new Map<string, Record<string, unknown>>([[purchase.id, purchase]])
const receipts = new Map<string, Record<string, unknown>>()
let price = '5000'
let failCreditOnce = false
const tx = {
  pitiWebhookReceipt: { updateMany: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const row = receipts.get(where.id)
    if (!row || row.processedAt) return { count: 0 }
    Object.assign(row, data)
    return { count: 1 }
  } },
  creditPurchase: { updateMany: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const row = purchases.get(where.id)
    if (!row || row.paidAt) return { count: 0 }
    Object.assign(row, data)
    return { count: 1 }
  } },
  redemptionCode: { create: async ({ data }: { data: unknown }) => { codes.push(data) } },
  userCredit: { createMany: async ({ data }: { data: unknown[] }) => {
    if (failCreditOnce) { failCreditOnce = false; throw new Error('temporary database error') }
    credits.push(...data)
  } },
}
;(globalThis as Record<string, unknown>).prisma = {
  user: { findUnique: async () => ({ level: 'user', status: 'ACTIVE', password: null }) },
  setting: { findUnique: async () => ({ value: price }) },
  pitiWebhookReceipt: {
    findUnique: async ({ where }: { where: { id: string } }) => receipts.get(where.id) ?? null,
    findFirst: async ({ where }: { where: { purchaseId: string; type: string } }) =>
      [...receipts.values()].find((row) => row.purchaseId === where.purchaseId && row.type === where.type) ?? null,
    findMany: async ({ where, take }: { where: { purchaseId: { in: string[] }; type: string }; take: number }) =>
      [...receipts.values()].filter((row) => row.type === where.type && where.purchaseId.in.includes(String(row.purchaseId))).slice(0, take),
    updateMany: tx.pitiWebhookReceipt.updateMany,
    create: async ({ data }: { data: Record<string, unknown> }) => {
      if (receipts.has(String(data.id))) throw new Prisma.PrismaClientKnownRequestError('duplicate receipt', { code: 'P2002', clientVersion: '6.19.3' })
      receipts.set(String(data.id), data)
      return data
    },
  },
  creditPurchase: {
    findUnique: async ({ where }: { where: { id: string } }) => purchases.get(where.id) ?? null,
    findFirst: async ({ where }: { where: { id?: string; userId: string; paidAt?: null; checkoutUrl?: { not: null } } }) => {
      if (where.id) {
        const row = purchases.get(where.id)
        return row?.userId === where.userId ? row : null
      }
      return [...purchases.values()].reverse().find((row) => row.userId === where.userId && !row.paidAt && row.checkoutUrl) ?? null
    },
    findMany: async ({ where, skip, take }: { where: { userId: string; paymentId: { not: null } }; skip: number; take: number }) =>
      [...purchases.values()].filter((row) => row.userId === where.userId && row.paymentId)
        .sort((a, b) => (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime()).slice(skip, skip + take),
    count: async ({ where }: { where: { userId: string; paymentId: { not: null } } }) =>
      [...purchases.values()].filter((row) => row.userId === where.userId && row.paymentId).length,
    create: async ({ data }: { data: Record<string, unknown> }) => {
      if (purchases.has(String(data.id))) throw new Prisma.PrismaClientKnownRequestError('duplicate purchase', { code: 'P2002', clientVersion: '6.19.3' })
      const row = { ...data, paymentId: null, checkoutUrl: null, paidAt: null, createdAt: new Date() }
      purchases.set(String(data.id), row)
      return row
    },
    update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
      const row = purchases.get(where.id)!
      Object.assign(row, data)
      return row
    },
  },
  $transaction: async (run: ((client: typeof tx) => Promise<void>) | Promise<unknown>[]) => {
    if (Array.isArray(run)) return Promise.all(run)
    const savedReceipts = new Map([...receipts].map(([id, row]) => [id, { ...row }]))
    const savedPurchases = new Map([...purchases].map(([id, row]) => [id, { ...row }]))
    const codeCount = codes.length
    const creditCount = credits.length
    try { return await run(tx) } catch (error) {
      receipts.clear(); savedReceipts.forEach((row, id) => receipts.set(id, row))
      purchases.clear(); savedPurchases.forEach((row, id) => purchases.set(id, row))
      codes.length = codeCount
      credits.length = creditCount
      throw error
    }
  },
}

async function main() {
  const { POST } = await import('../src/app/api/webhooks/piti/route')
  const timestamp = Math.floor(Date.now() / 1000)
  const event = { id: 'evt_paid_1', type: 'payment.paid', mode: 'test', data: {
    id: 'pay_1', reference: purchase.id, status: 'paid', method: 'qris', currency: 'IDR',
    mode: 'test', amount: purchase.amount,
  } }
  const request = (payload: unknown, sign = true) => {
    const body = JSON.stringify(payload)
    const digest = createHmac('sha256', process.env.PITI_WEBHOOK_SECRET!).update(`${timestamp}.${sign ? body : 'other'}`).digest('hex')
    return new Request('http://localhost/api/webhooks/piti', { method: 'POST', body,
      headers: { 'LayerbeatPay-Signature': `t=${timestamp},v1=${digest}` } })
  }

  assert.equal((await POST(request(event, false))).status, 400)
  assert.equal(codes.length, 0)
  assert.equal((await POST(request({ ...event, id: 'evt_bad_amount', data: { ...event.data, amount: 5000 } }))).status, 400)
  assert.equal(codes.length, 0)
  assert.equal(receipts.get('evt_bad_amount')?.processedAt, null)
  assert.equal((await POST(request(event))).status, 200)
  assert.equal((await POST(request(event))).status, 200)
  assert.equal(codes.length, 1)
  assert.equal(credits.length, 2)
  assert.equal(receipts.size, 2)
  assert.equal(receipts.get(event.id)?.purchaseId, purchase.id)
  assert.equal(receipts.get(event.id)?.body, JSON.stringify(event))
  assert.equal((await POST(request({ ...event, id: 'evt_paid_2' }))).status, 200)
  assert.equal(receipts.size, 3)
  assert.equal(credits.length, 2)
  assert.equal((await POST(request({ id: 'evt_test', type: 'webhook.test', mode: 'test', data: {} }))).status, 200)
  assert.equal(receipts.size, 4)

  purchases.set('order_2', { id: 'order_2', userId: 'user_1', quantity: 1, amount: 5000, paymentId: 'pay_3', paidAt: null, createdAt: new Date() })
  const retryEvent = { ...event, id: 'evt_retry', data: { ...event.data, id: 'pay_3', reference: 'order_2', amount: 5000 } }
  failCreditOnce = true
  assert.equal((await POST(request(retryEvent))).status, 500)
  assert.equal(receipts.get('evt_retry')?.processedAt, null)
  assert.equal(credits.length, 2)
  assert.equal((await POST(request(retryEvent))).status, 200)
  assert.ok(receipts.get('evt_retry')?.processedAt instanceof Date)
  assert.equal(credits.length, 3)

  const { GET: getPurchase, POST: createPayment } = await import('../src/app/api/credits/purchase/route')
  const { signAccessToken } = await import('../src/lib/token')
  const token = signAccessToken({ id: 'user_1', level: 'user' })
  const intentId = '531abca9-02b3-43b6-9ae2-4fb3ab41f132'
  const checkout = (quantity: number, unitPrice = 5000, id = intentId, origin = 'https://kekawinan.com') => createPayment(new NextRequest(`${origin}/api/credits/purchase`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity, unitPrice, intentId: id }),
  }))
  assert.equal((await createPayment(new NextRequest('https://kekawinan.com/api/credits/purchase', {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: '{',
  }))).status, 400)
  assert.equal((await checkout(0)).status, 400)
  assert.equal((await checkout(2, 4000)).status, 409)
  assert.equal(purchases.size, 2)

  let sentAmount = 0
  let sentReturnUrl: string | undefined
  const sentKeys: string[] = []
  const sentBodies: string[] = []
  const providerPayments = new Map<string, Record<string, unknown>>()
  globalThis.fetch = async (url, init) => {
    if (!init?.method || init.method === 'GET') {
      const payment = providerPayments.get(String(url).split('/').at(-1) ?? '')
      return payment ? Response.json(payment) : Response.json({ error: 'missing' }, { status: 404 })
    }
    sentBodies.push(String(init?.body))
    const body = JSON.parse(String(init?.body))
    sentAmount = body.amount
    sentReturnUrl = body.return_url
    sentKeys.push(new Headers(init?.headers).get('Idempotency-Key') ?? '')
    if (sentKeys.length === 1) return Response.json({ error: 'temporary' }, { status: 502 })
    return Response.json({ id: 'pay_2', checkout_url: 'https://pay.piti.id/pay/pay_2', amount: sentAmount, status: 'pending' }, { status: 201 })
  }
  assert.equal((await checkout(2)).status, 500)
  assert.equal(purchases.size, 3)
  assert.equal((await checkout(2, 5000, intentId, 'https://retry.example')).status, 201)
  assert.equal((await checkout(2)).status, 201)
  assert.equal(sentAmount, 10_000)
  assert.equal(sentReturnUrl, `https://kekawinan.com/user/credit/success/${intentId}`)
  assert.deepEqual(sentKeys, [intentId, intentId])
  assert.equal(sentBodies[0], sentBodies[1])
  const status = (id: string, userToken = token) => getPurchase(new NextRequest(`https://kekawinan.com/api/credits/purchase?intentId=${id}`, {
    headers: { Authorization: `Bearer ${userToken}` },
  }))
  assert.deepEqual((await (await status(intentId)).json()).data, {
    quantity: 2, amount: 10_000, checkoutUrl: 'https://pay.piti.id/pay/pay_2', paid: false, expired: false,
  })
  const priceStatus = (userToken = token) => getPurchase(new NextRequest('https://kekawinan.com/api/credits/purchase', {
    headers: { Authorization: `Bearer ${userToken}` },
  }))
  const { GET: getPaymentHistory } = await import('../src/app/api/credits/payments/route')
  const paymentHistory = (userToken: string, page = 1, limit = 10) => getPaymentHistory(new NextRequest(
    `https://kekawinan.com/api/credits/payments?page=${page}&limit=${limit}`,
    { headers: { Authorization: `Bearer ${userToken}` } },
  ))
  assert.equal((await (await priceStatus()).json()).data.pendingPurchase.id, intentId)
  assert.equal((await (await priceStatus(signAccessToken({ id: 'user_2', level: 'user' }))).json()).data.pendingPurchase, null)
  assert.equal((await status(intentId, signAccessToken({ id: 'user_2', level: 'user' }))).status, 404)
  assert.equal((await (await status(purchase.id)).json()).data.paid, true)

  const expiredToken = signAccessToken({ id: 'user_3', level: 'user' })
  const expiredIntentId = '5fac160c-f024-453b-b3f4-980125a42818'
  purchases.set(expiredIntentId, { id: expiredIntentId, userId: 'user_3', quantity: 1, amount: 5000,
    paymentId: 'pay_expired', checkoutUrl: 'https://pay.piti.id/pay/pay_expired', paidAt: null, createdAt: new Date() })
  const expiredEvent = { ...event, id: 'evt_expired_1', type: 'payment.expired', data: {
    ...event.data, id: 'pay_expired', reference: expiredIntentId, amount: 5000, status: 'expired',
  } }
  assert.equal((await POST(request({ ...expiredEvent, id: 'evt_expired_bad', data: { ...expiredEvent.data, amount: 10_000 } }))).status, 400)
  assert.equal(receipts.get('evt_expired_bad')?.processedAt, null)
  assert.equal((await POST(request(expiredEvent))).status, 200)
  assert.equal((await POST(request(expiredEvent))).status, 200)
  assert.equal(receipts.get(expiredEvent.id)?.purchaseId, expiredIntentId)
  assert.equal(credits.length, 3)
  assert.equal((await (await status(expiredIntentId, expiredToken)).json()).data.expired, true)
  assert.equal((await (await priceStatus(expiredToken)).json()).data.pendingPurchase, null)
  assert.equal((await (await paymentHistory(expiredToken)).json()).data.rows[0].status, 'expired')
  assert.equal((await createPayment(new NextRequest('https://kekawinan.com/api/credits/purchase', {
    method: 'POST', headers: { Authorization: `Bearer ${expiredToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: 1, unitPrice: 5000, intentId: expiredIntentId }),
  }))).status, 409)
  const paidLateEvent = { ...expiredEvent, id: 'evt_paid_late', type: 'payment.paid', data: {
    ...expiredEvent.data, status: 'paid', paid_late: true,
  } }
  assert.equal((await POST(request(paidLateEvent))).status, 200)
  assert.equal((await (await status(expiredIntentId, expiredToken)).json()).data.paid, true)
  assert.equal((await (await paymentHistory(expiredToken)).json()).data.rows[0].status, 'paid')
  assert.equal(credits.length, 4)

  const legacyToken = signAccessToken({ id: 'user_4', level: 'user' })
  purchases.set('legacy_expired', { id: 'legacy_expired', userId: 'user_4', quantity: 1, amount: 5000,
    paymentId: 'pay_legacy', checkoutUrl: 'https://pay.piti.id/pay/pay_legacy', paidAt: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) })
  providerPayments.set('pay_legacy', { id: 'pay_legacy', reference: 'legacy_expired', amount: 5000, status: 'expired' })
  assert.equal((await (await status('legacy_expired', legacyToken)).json()).data.expired, true)
  assert.equal((await (await priceStatus(legacyToken)).json()).data.pendingPurchase, null)
  assert.equal((await (await paymentHistory(legacyToken)).json()).data.rows[0].status, 'expired')

  const legacyPendingToken = signAccessToken({ id: 'user_5', level: 'user' })
  purchases.set('legacy_pending', { id: 'legacy_pending', userId: 'user_5', quantity: 1, amount: 5000,
    paymentId: 'pay_pending', checkoutUrl: 'https://pay.piti.id/pay/pay_pending', paidAt: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) })
  providerPayments.set('pay_pending', { id: 'pay_pending', reference: 'legacy_pending', amount: 5000, status: 'pending' })
  assert.equal((await (await status('legacy_pending', legacyPendingToken)).json()).data.expired, false)
  assert.equal((await (await priceStatus(legacyPendingToken)).json()).data.pendingPurchase.id, 'legacy_pending')
  assert.equal((await (await paymentHistory(legacyPendingToken)).json()).data.rows[0].status, 'pending')

  price = '6000'
  assert.equal((await checkout(2)).status, 201)
  assert.deepEqual(sentKeys, [intentId, intentId])
  assert.equal((await checkout(2, 4000)).status, 409)
  const nextIntentId = 'e7f9dc0d-85d7-4b86-9c4e-e1390333dbdb'
  assert.deepEqual((await Promise.all([checkout(2, 6000, nextIntentId), checkout(2, 6000, nextIntentId)]))
    .map((response) => response.status), [201, 201])
  assert.equal(purchases.size, 7)
  assert.deepEqual(sentKeys.slice(-2), [nextIntentId, nextIntentId])
  const testHttpIntent = '0868f274-451f-4d70-9474-a55f7e0e2198'
  assert.equal((await checkout(1, 6000, testHttpIntent, 'http://localhost:3000')).status, 201)
  assert.equal(sentReturnUrl, `http://localhost:3000/user/credit/success/${testHttpIntent}`)
  process.env.PITI_API_KEY = 'lbp_live_fake'
  const liveHttpIntent = 'c27cff10-80bc-4058-9d16-1085f7b1509d'
  assert.equal((await checkout(1, 6000, liveHttpIntent, 'http://localhost:3000')).status, 201)
  assert.equal(sentReturnUrl, undefined)
  const historyPage = (await (await paymentHistory(token, 1, 2)).json()).data
  assert.equal(historyPage.rows.length, 2)
  assert.equal(historyPage.total_data, 6)
  assert.equal(historyPage.total_page, 3)
  assert.equal((await (await paymentHistory(signAccessToken({ id: 'user_2', level: 'user' }))).json()).data.total_data, 0)
  assert.equal((await paymentHistory(token, Infinity)).status, 400)
  console.log('Piti checkout, expiration, payment history, and signed webhook receipts ok')
}

main().catch((error) => { console.error(error); process.exit(1) })
