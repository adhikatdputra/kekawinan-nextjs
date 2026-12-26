import { createHmac, timingSafeEqual } from 'node:crypto'

export function verifyPitiSignature(body: Buffer, header: string | null, secret: string, now = Date.now()) {
  const fields = Object.fromEntries((header ?? '').split(',').map((part) => part.trim().split('=', 2)))
  const timestamp = Number(fields.t)
  if (!Number.isInteger(timestamp) || !fields.v1 || !/^[a-f0-9]{64}$/.test(fields.v1) || Math.abs(now / 1000 - timestamp) > 300) return false

  const expected = createHmac('sha256', secret).update(`${fields.t}.`).update(body).digest()
  return timingSafeEqual(expected, Buffer.from(fields.v1, 'hex'))
}
