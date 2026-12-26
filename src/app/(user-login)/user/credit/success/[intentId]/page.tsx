"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { IconCircleCheck, IconClock } from "@tabler/icons-react";
import { useAuth } from "@/frontend/composable/useAuth";
import useSession from "@/frontend/hook/useSession";
import creditsApi from "@/frontend/api/credits";

export default function CreditPaymentSuccessPage() {
  useSession();
  const { intentId } = useParams<{ intentId: string }>();
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const authenticated = mounted && isAuthenticated();
  const { data, isLoading, isFetching, isError, isFetchedAfterMount, refetch } = useQuery({
    queryKey: ["credit-purchase-status", intentId],
    queryFn: () => creditsApi.getPurchaseStatus(intentId),
    enabled: authenticated && !!intentId,
    refetchOnMount: "always",
    retry: false,
  });
  const purchase = data?.data?.data;
  const checking = !authenticated || isLoading || isFetching;
  const paid = !checking && !isError && isFetchedAfterMount && purchase?.paid === true;
  const expired = !checking && !isError && isFetchedAfterMount && purchase?.expired === true;

  return (
    <main className="min-h-[80vh] bg-brand-cream px-4 pb-20 pt-32 text-brand-ink sm:pt-40">
      <section className="mx-auto max-w-xl rounded-3xl border border-brand-line bg-white px-6 py-10 text-center shadow-sm sm:px-10" aria-live="polite">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-brand-mint text-brand-green">
          {paid ? <IconCircleCheck size={36} aria-hidden="true" /> : <IconClock size={34} aria-hidden="true" />}
        </span>
        <h1 className="mt-6 font-recoleta-alt text-3xl font-bold sm:text-4xl">
          {paid ? "Pembayaran berhasil!" : expired ? "Pembayaran kedaluwarsa" : isError ? "Pembayaran belum bisa diperiksa" : "Menunggu konfirmasi pembayaran"}
        </h1>
        <p className="mt-4 leading-relaxed text-brand-muted">
          {paid
            ? `${purchase.quantity} credit senilai Rp${purchase.amount.toLocaleString("id-ID")} sudah masuk ke akunmu.`
            : expired
              ? "Masa berlaku pembayaran ini sudah habis. Jika kamu sempat membayar sebelum batas waktu, periksa lagi untuk menunggu konfirmasi bank."
            : isError
              ? "Status pesanan belum bisa dimuat. Coba periksa lagi sebentar lagi."
              : checking
                ? "Kami sedang memeriksa status pembayaranmu."
                : "Piti sudah mengarahkanmu kembali, tetapi konfirmasi pembayaran masih diproses. Coba periksa lagi sebentar lagi."}
        </p>
        {!paid && !checking && (
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-7 min-h-12 rounded-xl bg-brand-green px-6 font-bold text-white hover:bg-brand-green-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus"
          >
            Cek lagi
          </button>
        )}
        <Link
          href="/user/credit"
          className="mx-auto mt-5 block w-fit rounded-lg px-2 py-2 font-bold text-brand-green underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus"
        >
          Lihat saldo dan riwayat credit
        </Link>
      </section>
    </main>
  );
}
