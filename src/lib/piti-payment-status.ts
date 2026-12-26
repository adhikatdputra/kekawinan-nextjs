type Purchase = { id: string; paymentId: string | null; amount: number; createdAt: Date }

export async function getOldPitiPaymentStatus(purchase: Purchase, apiKey?: string) {
  // shortcut: old receipts lack purchaseId, store Piti's expires_at if QRIS duration changes.
  if (!apiKey || !purchase.paymentId || Date.now() - purchase.createdAt.getTime() < 60 * 60 * 1000) return null

  const response = await fetch(`https://pay.piti.id/v1/payments/${encodeURIComponent(purchase.paymentId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Gagal memeriksa status pembayaran')
  const payment: { id?: string; reference?: string; amount?: number; status?: string } = await response.json()
  if (payment.id !== purchase.paymentId || payment.reference !== purchase.id || payment.amount !== purchase.amount ||
      !['pending', 'paid', 'expired', 'failed', 'refunded'].includes(payment.status ?? '')) {
    throw new Error('Status pembayaran tidak cocok')
  }
  return payment.status
}
