"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/frontend/composable/useAuth";
import useSession from "@/frontend/hook/useSession";
import creditsApi from "@/frontend/api/credits";

type Payment = {
  id: string;
  paymentId: string;
  quantity: number;
  amount: number;
  createdAt: string;
  status: "paid" | "expired" | "pending" | "processing" | "unknown";
  checkoutUrl: string | null;
};

const labels: Record<Payment["status"], string> = {
  paid: "Berhasil",
  expired: "Kedaluwarsa",
  pending: "Menunggu pembayaran",
  processing: "Menunggu credit masuk",
  unknown: "Status belum tersedia",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
  }).format(new Date(date));
}

export default function PaymentHistoryPage() {
  useSession();
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [page, setPage] = useState(1);
  useEffect(() => setMounted(true), []);

  const authenticated = mounted && isAuthenticated();
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["credit-payment-history", page],
    queryFn: () => creditsApi.getPaymentHistory(page),
    enabled: authenticated,
    refetchOnMount: "always",
    retry: false,
  });
  const result: { rows: Payment[]; current_page: number; total_page: number; total_data: number } | undefined = data?.data?.data;
  const checking = !authenticated || isLoading || isFetching;
  const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus";

  return (
    <main className="min-h-[80vh] bg-brand-cream px-4 pb-20 pt-32 text-brand-ink sm:pt-40">
      <div className="mx-auto max-w-3xl">
        <Link href="/user/credit" className={`text-sm font-bold text-brand-green underline underline-offset-4 ${focusRing}`}>
          Kembali ke halaman credit
        </Link>
        <h1 className="mt-5 font-recoleta-alt text-3xl font-bold sm:text-4xl">Riwayat pembayaran QRIS</h1>
        <p className="mt-3 text-brand-muted">Daftar pesanan pembayaran credit. Pemakaian credit tercatat terpisah di riwayat credit.</p>

        <div className="mt-8 flex items-center justify-between gap-4">
          <p className="text-sm text-brand-muted">{result ? `${result.total_data} pembayaran` : "Pembayaran kamu"}</p>
          <button type="button" onClick={() => refetch()} disabled={checking} className={`min-h-11 text-sm font-bold text-brand-green underline underline-offset-4 disabled:opacity-50 ${focusRing}`}>
            Muat ulang
          </button>
        </div>

        {checking ? (
          <p className="mt-4 rounded-2xl border border-brand-line bg-white p-6" aria-live="polite">Memuat riwayat pembayaran…</p>
        ) : isError ? (
          <div className="mt-4 rounded-2xl border border-brand-line bg-white p-6" role="alert">
            <p>Riwayat pembayaran belum bisa dimuat.</p>
            <button type="button" onClick={() => refetch()} className={`mt-3 font-bold text-brand-green underline underline-offset-4 ${focusRing}`}>Coba lagi</button>
          </div>
        ) : !result?.rows.length ? (
          <p className="mt-4 rounded-2xl border border-brand-line bg-white p-6">Belum ada pembayaran QRIS.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {result.rows.map((payment) => (
              <li key={payment.id} className="rounded-2xl border border-brand-line bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{payment.quantity} credit</p>
                    <p className="mt-1 text-brand-muted">Rp{payment.amount.toLocaleString("id-ID")}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-bold ${
                    payment.status === "paid" ? "bg-brand-mint text-brand-green"
                      : payment.status === "expired" ? "bg-brand-pink text-brand-rose"
                        : payment.status === "pending" ? "bg-brand-sky text-brand-ink"
                          : "bg-brand-cream text-brand-muted"
                  }`}>{labels[payment.status]}</span>
                </div>
                <p className="mt-4 text-sm text-brand-muted">Dibuat {formatDate(payment.createdAt)}</p>
                <p className="mt-2 break-all text-xs text-brand-muted">ID transaksi: {payment.id}</p>
                <p className="mt-1 break-all text-xs text-brand-muted">ID Piti: {payment.paymentId}</p>
                {payment.status === "pending" && payment.checkoutUrl && (
                  <a href={payment.checkoutUrl} className={`mt-4 inline-block font-bold text-brand-green underline underline-offset-4 ${focusRing}`}>
                    Lanjutkan pembayaran
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

        {result && result.total_page > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page <= 1 || checking} className={`min-h-11 rounded-xl border border-brand-line bg-white px-4 font-bold disabled:opacity-50 ${focusRing}`}>Sebelumnya</button>
            <span className="text-sm">Halaman {result.current_page} dari {result.total_page}</span>
            <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page >= result.total_page || checking} className={`min-h-11 rounded-xl border border-brand-line bg-white px-4 font-bold disabled:opacity-50 ${focusRing}`}>Berikutnya</button>
          </div>
        )}
      </div>
    </main>
  );
}
