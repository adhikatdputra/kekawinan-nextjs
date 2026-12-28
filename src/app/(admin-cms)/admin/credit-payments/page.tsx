"use client";

import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, ReceiptText, Wallet } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Status = "paid" | "expired" | "pending";
type Payment = { id: string; paymentId: string; userId: string; user: { fullname: string | null; email: string } | null; quantity: number; amount: number; createdAt: string; paidAt: string | null; status: Status };
type Point = { date: string; transactions: number; amount: number; credits: number };
type Report = { from: string; to: string; unit: "day" | "week" | "month"; counts: Record<Status, number>; total: number; revenue: number; successfulPayments: number; creditsSold: number; series: Point[] };

const labels: Record<Status, string> = { paid: "Berhasil", expired: "Kedaluwarsa", pending: "Menunggu pembayaran" };
const colors: Record<Status, string> = {
  paid: "bg-brand-mint text-brand-green-dark ring-brand-green/20",
  expired: "bg-brand-pink text-brand-rose ring-brand-rose/20",
  pending: "bg-brand-sky text-brand-ink ring-brand-ink/15",
};
const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;
const axisRupiah = (value: number) => `Rp${new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value)}`;
const shortDate = (date: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const formatDate = (date: string) => new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(date));
const todayJakarta = () => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
};

export default function AdminCreditPaymentsPage() {
  const [today] = useState(todayJakarta);
  const [period, setPeriod] = useState<"week" | "month" | "custom">("month");
  const [range, setRange] = useState({ from: `${today.slice(0, 7)}-01`, to: today });
  const [draft, setDraft] = useState(range);
  const [rangeError, setRangeError] = useState("");
  const [status, setStatus] = useState<"all" | Status>("all");
  const [page, setPage] = useState(1);
  const [selectedDate, setSelectedDate] = useState("");
  const reportQuery = useQuery({ queryKey: ["admin-credit-report", range.from, range.to], queryFn: () => axios.get(`/admin/credit-payments/report?from=${range.from}&to=${range.to}`) });
  const paymentsQuery = useQuery({ queryKey: ["admin-credit-payments", status, page], queryFn: () => axios.get(`/admin/credit-payments?page=${page}&status=${status}`) });
  const report: Report | undefined = reportQuery.data?.data?.data;
  const result: { rows: Payment[]; current_page: number; total_page: number; total_data: number } | undefined = paymentsQuery.data?.data?.data;
  const chartPoint = report?.series.find((point) => point.date === selectedDate) ?? report?.series.at(-1);
  const maxAmount = Math.max(0, ...(report?.series.map((point) => point.amount) ?? [0]));

  const choosePeriod = (choice: "week" | "month") => {
    const start = new Date(`${today}T00:00:00Z`);
    if (choice === "week") start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    else start.setUTCDate(1);
    const next = { from: start.toISOString().slice(0, 10), to: today };
    setPeriod(choice); setDraft(next); setRange(next); setRangeError(""); setSelectedDate("");
  };
  const applyRange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const days = (new Date(`${draft.to}T00:00:00Z`).getTime() - new Date(`${draft.from}T00:00:00Z`).getTime()) / 86_400_000 + 1;
    if (!draft.from || !draft.to || days < 1 || days > 366) return setRangeError("Pilih rentang 1 sampai 366 hari dengan tanggal awal sebelum tanggal akhir.");
    setRangeError(""); setPeriod("custom"); setRange(draft); setSelectedDate("");
  };

  return <div className="space-y-7 text-brand-ink">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-leaf">Laporan credit</p><h1 className="mt-1 font-recoleta-alt text-3xl font-bold">Pembayaran QRIS</h1><p className="mt-2 text-sm text-brand-muted">Pantau omzet yang sudah dibayar dan seluruh transaksi pembelian credit.</p></div>
      <Button variant="outline" onClick={() => { reportQuery.refetch(); paymentsQuery.refetch(); }} disabled={reportQuery.isFetching || paymentsQuery.isFetching}>Muat ulang</Button>
    </div>
    <section className="rounded-2xl border border-brand-line bg-brand-cream p-4 sm:p-5" aria-label="Periode laporan">
      <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-sm font-bold">Periode laporan</span><Button size="sm" variant={period === "week" ? "default" : "outline"} onClick={() => choosePeriod("week")}>Minggu ini</Button><Button size="sm" variant={period === "month" ? "default" : "outline"} onClick={() => choosePeriod("month")}>Bulan ini</Button><span className="text-xs text-brand-muted">WIB</span></div>
      <form onSubmit={applyRange} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-xs font-bold text-brand-muted">Dari<Input type="date" value={draft.from} onChange={(event) => setDraft((value) => ({ ...value, from: event.target.value }))} required className="w-44 bg-white" /></label>
        <label className="grid gap-1 text-xs font-bold text-brand-muted">Sampai<Input type="date" value={draft.to} onChange={(event) => setDraft((value) => ({ ...value, to: event.target.value }))} required className="w-44 bg-white" /></label>
        <Button type="submit">Terapkan rentang</Button>
      </form>
      {rangeError && <p className="mt-2 text-sm text-brand-rose" role="alert">{rangeError}</p>}
      <p className="mt-3 text-xs text-brand-muted">Ringkasan status berdasarkan tanggal transaksi dibuat. Omzet dan grafik berdasarkan tanggal pembayaran berhasil.</p>
    </section>

    {reportQuery.isPending ? <p aria-live="polite">Memuat laporan…</p> : reportQuery.isError ? <p role="alert">Laporan belum bisa dimuat. <button type="button" onClick={() => reportQuery.refetch()} className="font-bold underline">Coba lagi</button></p> : report && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "Omzet berhasil", value: rupiah(report.revenue), icon: Wallet, detail: `${report.successfulPayments} pembayaran lunas`, tone: "bg-brand-green-dark text-white" },
          { title: "Credit terjual", value: report.creditsSold.toLocaleString("id-ID"), icon: CreditCard, detail: "Dari pembayaran berhasil", tone: "bg-brand-mint text-brand-green-dark" },
          { title: "Transaksi dibuat", value: report.total.toLocaleString("id-ID"), icon: ReceiptText, detail: `${report.counts.paid} lunas · ${report.counts.pending} menunggu`, tone: "bg-brand-sky text-brand-ink" },
          { title: "Kedaluwarsa", value: report.counts.expired.toLocaleString("id-ID"), icon: ReceiptText, detail: "Dari transaksi periode ini", tone: "bg-brand-pink text-brand-rose" },
        ].map((item) => <div key={item.title} className={`rounded-2xl p-5 ${item.tone}`}><div className="flex items-center justify-between gap-3 text-sm font-bold"><span>{item.title}</span><item.icon size={19} aria-hidden="true" /></div><p className="mt-5 text-2xl font-bold tabular-nums sm:text-3xl">{item.value}</p><p className="mt-2 text-xs opacity-80">{item.detail}</p></div>)}
      </div>
      <section className="rounded-2xl border border-brand-line bg-white p-5 sm:p-6" aria-label="Grafik omzet">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-recoleta-alt text-xl font-bold">Tren omzet QRIS</h2><p className="mt-1 text-sm text-brand-muted">Pembayaran berhasil, {shortDate(report.from)} – {shortDate(report.to)} · per {report.unit === "day" ? "hari" : report.unit === "week" ? "minggu" : "bulan"}</p></div><div className="rounded-xl bg-brand-cream px-4 py-2 text-right"><p className="text-xs text-brand-muted">{chartPoint ? shortDate(chartPoint.date) : "Periode"}</p><p className="font-bold tabular-nums">{rupiah(chartPoint?.amount ?? 0)}</p><p className="text-xs text-brand-muted">{chartPoint?.transactions ?? 0} transaksi · {chartPoint?.credits ?? 0} credit</p></div></div>
        <div className="mt-6 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div className="flex h-56 flex-col justify-between text-[11px] tabular-nums text-brand-muted sm:h-64"><span>{maxAmount ? axisRupiah(maxAmount) : ""}</span><span>{maxAmount ? axisRupiah(Math.round(maxAmount / 2)) : ""}</span><span>Rp0</span></div>
          <div className="relative flex h-56 min-w-0 items-end gap-px border-b border-brand-line sm:h-64 sm:gap-1">
            <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-brand-line" />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-brand-line" />
            {!maxAmount && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-brand-muted">Belum ada omzet pada periode ini</span>}
            {report.series.map((point) => <button key={point.date} type="button" onClick={() => setSelectedDate(point.date)} title={`${shortDate(point.date)}: ${rupiah(point.amount)} · ${point.transactions} transaksi`} aria-label={`${shortDate(point.date)}, omzet ${rupiah(point.amount)}, ${point.transactions} transaksi`} className="group relative flex h-full min-w-0 flex-1 items-end focus-visible:outline-2 focus-visible:outline-brand-focus"><span className={`w-full rounded-t-sm transition-[height,background-color] motion-reduce:transition-none ${selectedDate === point.date ? "bg-brand-rose" : "bg-brand-green group-hover:bg-brand-leaf"}`} style={{ height: point.amount ? `${Math.max(3, point.amount / maxAmount * 100)}%` : "2px" }} /></button>)}
          </div>
          <span aria-hidden="true" />
          <div className="mt-2 flex min-w-0 gap-px sm:gap-1" aria-hidden="true">
            {report.series.map((point, index) => <span key={point.date} className="relative h-4 min-w-0 flex-1 text-[10px] text-brand-muted">{(report.series.length <= 7 || index % Math.ceil(report.series.length / 6) === 0) && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{report.unit === "day" ? point.date.slice(8) : point.date.slice(5)}</span>}</span>)}
          </div>
        </div>
        <p className="mt-4 text-xs text-brand-muted">Pilih batang untuk melihat nominal, jumlah transaksi, dan credit pada periode itu.</p>
      </section>
    </>}

    <section className="space-y-4" aria-label="Daftar transaksi QRIS"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-recoleta-alt text-xl font-bold">Semua transaksi</h2><p className="mt-1 text-sm text-brand-muted">{result ? `${result.total_data} transaksi · seluruh waktu` : "Memuat transaksi…"}</p></div><label className="grid gap-1 text-xs font-bold text-brand-muted">Status pembayaran<select value={status} onChange={(event) => { setStatus(event.target.value as "all" | Status); setPage(1); }} className="min-h-10 rounded-lg border border-brand-line bg-white px-3 text-sm text-brand-ink"><option value="all">Semua status</option><option value="paid">Berhasil</option><option value="pending">Menunggu</option><option value="expired">Kedaluwarsa</option></select></label></div>
      {paymentsQuery.isPending ? <p aria-live="polite">Memuat transaksi…</p> : paymentsQuery.isError ? <p role="alert">Riwayat pembayaran belum bisa dimuat. <button type="button" onClick={() => paymentsQuery.refetch()} className="font-bold underline">Coba lagi</button></p> : !result?.rows.length ? <p className="rounded-xl border border-brand-line bg-brand-cream p-5">Belum ada transaksi untuk status ini.</p> : <div className="overflow-x-auto rounded-xl border border-brand-line"><Table><TableHeader><TableRow><TableHead>Waktu</TableHead><TableHead>User</TableHead><TableHead>Transaksi</TableHead><TableHead>Credit</TableHead><TableHead>Nominal</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{result.rows.map((payment) => <TableRow key={payment.id}><TableCell className="whitespace-nowrap">{formatDate(payment.createdAt)}</TableCell><TableCell><div className="font-medium">{payment.user?.fullname || payment.user?.email || "User dihapus"}</div><div className="text-xs text-brand-muted">{payment.user?.email || payment.userId}</div></TableCell><TableCell className="max-w-48 break-all text-xs"><div>{payment.id}</div><div className="text-brand-muted"><a href={`https://pay.piti.id/dashboard/payments/${encodeURIComponent(payment.paymentId)}`} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-green underline underline-offset-2 hover:text-brand-green-dark focus-visible:outline-2 focus-visible:outline-brand-focus" aria-label={`Buka transaksi Piti ${payment.paymentId} di dashboard Piti (tab baru)`}>Piti: {payment.paymentId}</a></div></TableCell><TableCell>{payment.quantity}</TableCell><TableCell className="whitespace-nowrap tabular-nums">{rupiah(payment.amount)}</TableCell><TableCell className="whitespace-nowrap"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${colors[payment.status]}`}>{labels[payment.status]}</span>{payment.paidAt && <div className="mt-1 text-xs text-brand-muted">Lunas {formatDate(payment.paidAt)}</div>}</TableCell></TableRow>)}</TableBody></Table></div>}
      {result && result.total_page > 1 && <div className="flex items-center justify-end gap-3"><Button variant="outline" onClick={() => setPage((value) => value - 1)} disabled={page <= 1 || paymentsQuery.isFetching}>Sebelumnya</Button><span className="text-sm">Halaman {result.current_page} dari {result.total_page}</span><Button variant="outline" onClick={() => setPage((value) => value + 1)} disabled={page >= result.total_page || paymentsQuery.isFetching}>Berikutnya</Button></div>}
    </section>
  </div>;
}
