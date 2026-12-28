import { Prisma } from '@prisma/client'

export const paymentStatusSql = Prisma.sql`CASE
  WHEN p."paidAt" IS NOT NULL THEN 'paid'
  WHEN EXISTS (SELECT 1 FROM "tbl_piti_webhook_receipts" r WHERE r."purchaseId" = p.id AND r.type = 'payment.expired') THEN 'expired'
  ELSE 'pending'
END`

export function parseReportRange(params: URLSearchParams) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date())
  const part = (name: string) => today.find((item) => item.type === name)?.value
  const defaultTo = `${part('year')}-${part('month')}-${part('day')}`
  const from = params.get('from') ?? `${defaultTo.slice(0, 7)}-01`
  const to = params.get('to') ?? defaultTo
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  if (!valid(from) || !valid(to)) return null
  const start = new Date(`${from}T00:00:00+07:00`)
  const end = new Date(new Date(`${to}T00:00:00+07:00`).getTime() + 86_400_000)
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000)
  if (days < 1 || days > 366) return null
  return { from, to, start, end, days }
}
