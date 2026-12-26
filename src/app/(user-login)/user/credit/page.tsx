"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/frontend/composable/useAuth";
import useSession from "@/frontend/hook/useSession";
import creditsApi from "@/frontend/api/credits";
import redeemApi from "@/frontend/api/redeem";
import { BrandCharacter } from "@/components/pages/home/brand-visual";
import {
  IconLoader2,
  IconArrowDown,
  IconArrowUp,
  IconRefresh,
} from "@tabler/icons-react";
import toast from "react-hot-toast";

type CreditHistoryItem = {
  id: string;
  type: "IN" | "OUT";
  amount: number;
  packageType: string;
  description: string;
  date: string;
};

const PURCHASE_INTENT_KEY = "credit-purchase-intent";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function CreditPage() {
  useSession();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [redeemCode, setRedeemCode] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [activeIntentId, setActiveIntentId] = useState<string | null>(null);
  const [hasRestoredIntent, setHasRestoredIntent] = useState(false);
  const [ignorePendingPurchase, setIgnorePendingPurchase] = useState(false);
  const purchaseIntent = useRef<{ id: string; quantity: number; unitPrice: number } | null>(null);

  const { data: creditData, isLoading: isLoadingBalance } = useQuery({
    queryKey: ["credits"],
    queryFn: creditsApi.getMyCredits,
    enabled: hasRestoredIntent && isAuthenticated(),
  });
  const balance: number = creditData?.data?.data?.balance ?? 0;

  const { data: historyData, isLoading: isLoadingHistory, refetch: refetchHistory } = useQuery({
    queryKey: ["credit-history"],
    queryFn: creditsApi.getHistory,
    enabled: hasRestoredIntent && isAuthenticated(),
  });
  const history: CreditHistoryItem[] = historyData?.data?.data ?? [];
  const { data: purchasePrice, isLoading: isLoadingPrice } = useQuery({
    queryKey: ["credit-purchase-price"],
    queryFn: creditsApi.getPurchasePrice,
    enabled: hasRestoredIntent && isAuthenticated(),
    retry: false,
  });
  const pricePerCredit: number | undefined = purchasePrice?.data?.data?.pricePerCredit;
  const maxCredits: number = purchasePrice?.data?.data?.maxCredits ?? 2000;
  const pendingPurchaseId: string | undefined = purchasePrice?.data?.data?.pendingPurchase?.id;
  const { data: purchaseStatus, isFetching: isCheckingPurchase, refetch: refetchPurchaseStatus } = useQuery({
    queryKey: ["credit-purchase-status", activeIntentId],
    queryFn: () => creditsApi.getPurchaseStatus(activeIntentId!),
    enabled: hasRestoredIntent && isAuthenticated() && !!activeIntentId,
    retry: false,
  });
  const activePurchase = purchaseStatus?.data?.data;

  useEffect(() => {
    const restore = () => {
      setIsRedirecting(false);
      let intent = purchaseIntent.current;
      if (!intent) {
        try { intent = JSON.parse(sessionStorage.getItem(PURCHASE_INTENT_KEY) ?? "null"); } catch { /* Storage may be unavailable. */ }
      }
      if (intent && typeof intent.id === "string" && Number.isSafeInteger(intent.quantity) && intent.quantity > 0) {
        purchaseIntent.current = intent;
        setActiveIntentId(intent.id);
        setQuantity(intent.quantity);
        queryClient.invalidateQueries({ queryKey: ["credit-purchase-status", intent.id] });
      }
      setHasRestoredIntent(true);
    };
    restore();
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) restore(); };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [queryClient]);

  useEffect(() => {
    if (hasRestoredIntent && !activeIntentId && !ignorePendingPurchase && pendingPurchaseId) setActiveIntentId(pendingPurchaseId);
  }, [hasRestoredIntent, activeIntentId, ignorePendingPurchase, pendingPurchaseId]);

  useEffect(() => {
    if (!activePurchase?.paid && !activePurchase?.expired) return;
    purchaseIntent.current = null;
    try { sessionStorage.removeItem(PURCHASE_INTENT_KEY); } catch { /* Storage may be unavailable. */ }
    setActiveIntentId(null);
    setIgnorePendingPurchase(true);
    if (activePurchase.paid) {
      queryClient.invalidateQueries({ queryKey: ["credits"] });
      queryClient.invalidateQueries({ queryKey: ["credit-history"] });
    }
  }, [activePurchase?.paid, activePurchase?.expired, queryClient]);

  const purchase = useMutation({
    mutationFn: () => {
      let intent = purchaseIntent.current;
      if (!intent) {
        try { intent = JSON.parse(sessionStorage.getItem(PURCHASE_INTENT_KEY) ?? "null"); } catch { /* Storage may be unavailable. */ }
      }
      if (!intent || intent.quantity !== quantity || intent.unitPrice !== pricePerCredit) {
        intent = { id: crypto.randomUUID(), quantity, unitPrice: pricePerCredit! };
      }
      purchaseIntent.current = intent;
      try { sessionStorage.setItem(PURCHASE_INTENT_KEY, JSON.stringify(intent)); } catch { /* The in-memory ID still covers this page. */ }
      return creditsApi.purchase(quantity, pricePerCredit!, intent.id);
    },
    onSuccess: (res) => {
      setIsRedirecting(true);
      window.location.assign(res.data.data.checkoutUrl);
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { status?: number; data?: { message?: string } } };
      const status = axiosError?.response?.status;
      if (status && status >= 400 && status < 500) {
        purchaseIntent.current = null;
        try { sessionStorage.removeItem(PURCHASE_INTENT_KEY); } catch { /* Storage may be unavailable. */ }
        setActiveIntentId(null);
      }
      toast.error(axiosError?.response?.data?.message ?? "Gagal membuat pembayaran QRIS");
      queryClient.invalidateQueries({ queryKey: ["credit-purchase-price"] });
    },
  });

  const redeem = useMutation({
    mutationFn: () => redeemApi.redeemCode(redeemCode),
    onSuccess: (res) => {
      toast.success(res.data.message || "Kode berhasil ditukar!");
      setRedeemCode("");
      queryClient.invalidateQueries({ queryKey: ["credits"] });
      queryClient.invalidateQueries({ queryKey: ["credit-history"] });
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError?.response?.data?.message ?? "Gagal menukar kode");
    },
  });

  const handleRedeem = () => {
    const code = redeemCode.trim().toUpperCase();
    if (!code) {
      toast.error("Masukkan kode redeem terlebih dahulu");
      return;
    }
    redeem.mutate();
  };

  const focusRing =
    "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus";

  return (
    <main className="min-h-[80vh] bg-brand-cream pt-[88px] text-brand-ink">
      {/* Pink matches the homepage gift section, since this page is about vouchers */}
      <header className="bg-brand-pink py-9 sm:py-12">
        <div className="container grid items-center gap-6 sm:grid-cols-[1.4fr_1fr] sm:gap-14">
          <div>
            <p className="mb-3.5 text-sm font-bold">Credit & voucher</p>
            <h1 className="font-recoleta-alt text-[clamp(2rem,3.5vw,3rem)] font-bold leading-[1.2] tracking-[-0.025em]">
              Butuh credit?
              <br />
              <span className="text-brand-rose">Beli lewat QRIS.</span>
            </h1>
            <p className="mt-4 max-w-[480px] leading-[1.8] text-brand-muted">
              Beli credit lewat QRIS atau tukar kode voucher. Credit yang masuk tercatat di riwayat di bawah.
            </p>

            <p className="mt-5 inline-flex items-baseline gap-2 rounded-xl bg-brand-cream px-4 py-2.5">
              <strong className="text-[28px] text-brand-green">
                {!hasRestoredIntent || isLoadingBalance ? "…" : balance}
              </strong>
              <span className="text-sm text-brand-muted">credit tersedia</span>
            </p>

            {!hasRestoredIntent || isLoadingPrice || (activeIntentId && isCheckingPurchase) || (!ignorePendingPurchase && !activeIntentId && pendingPurchaseId) ? (
              <p className="mt-7 max-w-[520px] rounded-2xl border border-brand-line bg-white p-5" aria-live="polite">
                Mengecek pembayaran sebelumnya…
              </p>
            ) : activePurchase?.checkoutUrl && !activePurchase.paid && !activePurchase.expired ? (
              <div className="mt-7 max-w-[520px] rounded-2xl border border-brand-line bg-white p-5">
                <h2 className="text-lg font-bold">Pembayaran QRIS masih menunggu</h2>
                <p className="mt-2 text-sm text-brand-muted">
                  {activePurchase.quantity} credit · Rp{activePurchase.amount.toLocaleString("id-ID")}
                </p>
                <a
                  href={activePurchase.checkoutUrl}
                  className={`mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-brand-green px-5 font-bold text-white hover:bg-brand-green-dark ${focusRing}`}
                >
                  Lanjutkan pembayaran
                </a>
                <button
                  type="button"
                  onClick={() => {
                    purchaseIntent.current = null;
                    try { sessionStorage.removeItem(PURCHASE_INTENT_KEY); } catch { /* Storage may be unavailable. */ }
                    setActiveIntentId(null);
                    setIgnorePendingPurchase(true);
                  }}
                  className={`mt-4 text-sm underline underline-offset-4 ${focusRing}`}
                >
                  Pembayaran sudah kedaluwarsa? Mulai baru
                </button>
                <p className="mt-2 text-[13px] text-brand-muted">
                  Kalau sudah membayar, tunggu konfirmasi atau muat ulang saldo. Pembayaran sebelum kedaluwarsa masih bisa terkonfirmasi belakangan.
                </p>
              </div>
            ) : (
              <form
                className="mt-7 max-w-[520px] rounded-2xl border border-brand-line bg-white p-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!purchase.isPending && !isRedirecting && pricePerCredit && Number.isInteger(quantity) && quantity >= 1 && quantity <= maxCredits) purchase.mutate();
                }}
              >
                <h2 className="text-lg font-bold">Beli credit lewat QRIS</h2>
                <p className="mt-1 text-sm text-brand-muted">
                  {pricePerCredit ? `Rp${pricePerCredit.toLocaleString("id-ID")} per credit` : isLoadingPrice ? "Memuat harga…" : "Pembayaran QRIS belum tersedia"}
                </p>
                <label htmlFor="credit-quantity" className="mt-4 block text-sm font-bold">Jumlah credit</label>
                <input
                  id="credit-quantity"
                  type="number"
                  min={1}
                  max={maxCredits}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  disabled={purchase.isPending || isRedirecting}
                  className={`mt-2 min-h-[52px] w-full rounded-xl border border-brand-muted bg-white px-4 text-base ${focusRing}`}
                />
                <p className="mt-3 font-bold">Total: Rp{((pricePerCredit ?? 0) * (Number.isInteger(quantity) && quantity > 0 ? quantity : 0)).toLocaleString("id-ID")}</p>
                <button
                  type="submit"
                  disabled={purchase.isPending || isRedirecting || !!activePurchase?.paid || !pricePerCredit || !Number.isInteger(quantity) || quantity < 1 || quantity > maxCredits}
                  className={`mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-brand-green px-5 font-bold text-white hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-55 ${focusRing}`}
                >
                  {purchase.isPending || isRedirecting ? <IconLoader2 size={18} className="animate-spin" aria-label="Membuka pembayaran" /> : "Bayar dengan QRIS"}
                </button>
                <p className="mt-2 text-[13px] text-brand-muted">Credit masuk setelah pembayaran dikonfirmasi. Jika baru selesai membayar, muat ulang saldo dan riwayat.</p>
              </form>
            )}

            <form
              className="mt-7 max-w-[520px]"
              onSubmit={(e) => {
                e.preventDefault();
                if (!redeem.isPending) handleRedeem();
              }}
            >
              <label htmlFor="voucher-code" className="mb-2.5 block text-sm font-bold">
                Kode voucher
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="voucher-code"
                  placeholder="Contoh: KKW-GRAND-XXXXX"
                  value={redeemCode}
                  onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="voucher-hint"
                  className={`min-h-[52px] min-w-0 flex-1 rounded-xl border border-brand-muted bg-white px-4 text-base uppercase tracking-[0.06em] placeholder:normal-case placeholder:tracking-normal placeholder:text-brand-muted/60 ${focusRing}`}
                />
                <button
                  type="submit"
                  disabled={redeem.isPending || !redeemCode.trim()}
                  className={`inline-flex min-h-[52px] min-w-24 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-brand-green px-[22px] font-bold text-white transition-colors duration-150 hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:bg-brand-green ${focusRing}`}
                >
                  {redeem.isPending ? (
                    <IconLoader2 size={18} className="animate-spin" aria-label="Menukar kode" />
                  ) : (
                    "Tukar"
                  )}
                </button>
              </div>
              <p id="voucher-hint" className="mt-2.5 text-[13px] leading-[1.7] text-brand-muted">
                Pakai kode voucher yang kamu dapatkan dari Kekawinan.
              </p>
            </form>
          </div>

          <div
            className="relative isolate order-first mx-auto min-h-40 w-[180px] sm:order-none sm:min-h-[260px] sm:w-full sm:max-w-[300px]"
            aria-hidden="true"
          >
            <div className="absolute inset-x-[4%] top-[10%] bottom-0 -z-10 rounded-[48%_48%_20px_20px] bg-brand-pink-deep" />
            <BrandCharacter character="gift" className="absolute -bottom-1.5 left-[9%] w-[82%]" />
          </div>
        </div>
      </header>

      <section
        className="container pt-8 pb-20 sm:pt-12"
        aria-labelledby="credit-history-heading"
      >
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-5">
          <div>
            <h2 id="credit-history-heading" className="text-[26px] font-bold">
              Riwayat credit
            </h2>
            <p className="mt-2 text-sm leading-[1.7] text-brand-muted">
              Credit yang dibeli, ditukar dari voucher, dan terpakai untuk undangan.
            </p>
            <Link href="/user/credit/payments" className={`mt-3 inline-block text-sm font-bold text-brand-green underline underline-offset-4 ${focusRing}`}>
              Lihat riwayat pembayaran QRIS
            </Link>
          </div>
          <button
            type="button"
            onClick={() => {
              refetchHistory();
              queryClient.invalidateQueries({ queryKey: ["credits"] });
              queryClient.invalidateQueries({ queryKey: ["credit-purchase-price"] });
              if (activeIntentId) refetchPurchaseStatus();
            }}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 self-start text-sm underline underline-offset-4 ${focusRing}`}
          >
            <IconRefresh size={16} aria-hidden="true" />
            Muat ulang
          </button>
        </div>

        {!hasRestoredIntent || isLoadingHistory ? (
          <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Memuat riwayat">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[76px] rounded-2xl bg-[#eef2ee] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-[20px] bg-brand-sky px-6 py-10 text-center">
            <BrandCharacter character="courier" className="mx-auto mb-5 w-[130px]" />
            <h3 className="text-[22px] font-bold">Belum ada riwayat.</h3>
            <p className="mx-auto mt-3 max-w-[400px] leading-[1.8] text-brand-muted">
              Setelah kamu membeli credit atau menukar voucher, credit yang masuk akan tercatat di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#e6ece6] rounded-2xl border border-brand-line bg-white">
            {history.map((item) => {
              const isIn = item.type === "IN";
              return (
                <li key={item.id} className="flex items-center gap-3.5 p-4 sm:px-6 sm:py-[18px]">
                  <span
                    className={`grid size-10 shrink-0 place-items-center rounded-full ${
                      isIn ? "bg-brand-mint text-brand-green" : "bg-brand-pink text-brand-rose"
                    }`}
                    aria-hidden="true"
                  >
                    {isIn ? <IconArrowDown size={18} /> : <IconArrowUp size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-bold wrap-anywhere">
                      {item.description.startsWith("Redeem kode PITI-") ? "Pembelian credit lewat QRIS" : item.description}
                    </p>
                    <p className="mt-0.5 text-[13px] text-brand-muted">{formatDate(item.date)}</p>
                  </div>
                  <span
                    className={`shrink-0 text-[17px] font-bold ${isIn ? "text-brand-green" : "text-brand-rose"}`}
                  >
                    <span className="sr-only">{isIn ? "Masuk" : "Keluar"} </span>
                    {isIn ? "+" : "-"}
                    {item.amount}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
