import Link from "next/link";
import { BrandCharacter } from "@/components/pages/home/brand-visual";

const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus";

export default function NotFound({
  title = "Halaman ini nggak ketemu",
  description = "Mungkin alamatnya salah ketik, atau halamannya sudah dipindahkan.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center overflow-hidden bg-brand-cream px-6 py-12 text-center text-brand-ink">
      {/* The courier with an undelivered envelope stands in for the zero of 404 */}
      <div
        aria-hidden="true"
        className="flex items-center justify-center font-recoleta-alt text-[36vw] leading-none font-bold text-brand-green sm:text-[220px]"
      >
        <span className="font-recoleta-alt">4</span>
        <BrandCharacter character="courier" className="w-[34vw] sm:w-52" />
        <span className="font-recoleta-alt">4</span>
      </div>
      <h1 className="mt-6 max-w-xl font-recoleta-alt text-[32px] leading-tight font-bold text-balance sm:text-[42px]">
        {title}
      </h1>
      <p className="mt-3 max-w-md leading-relaxed text-brand-muted">{description}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link
          href="/"
          className={`inline-flex min-h-12 items-center rounded-xl bg-brand-green px-6 font-bold text-white transition-colors hover:bg-brand-green-dark ${focusRing}`}
        >
          Ke beranda Kekawinan
        </Link>
        <Link
          href="/tema"
          className={`inline-flex min-h-12 items-center font-bold text-brand-green underline underline-offset-[6px] ${focusRing}`}
        >
          Lihat tema undangan
        </Link>
      </div>
    </main>
  );
}
