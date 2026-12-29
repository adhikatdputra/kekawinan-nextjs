import Image from "next/image";
import Link from "next/link";

/** Shown instead of a private invitation. Must not reveal whose invitation it is. */
export default function PrivateUndangan() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-brand-cream px-5 py-12 text-brand-ink">
      <div className="w-full max-w-md rounded-3xl border border-brand-line bg-white px-6 py-10 text-center sm:px-10">
        <Image src="/images/brand/security.webp" alt="" width={128} height={128} className="mx-auto" />
        <h1 className="mt-4 font-recoleta-alt text-[32px] leading-tight font-bold text-balance">
          Eits, pintunya khusus tamu
        </h1>
        <p className="mt-4 leading-relaxed text-brand-muted">
          Setiap tamu punya link sendiri untuk masuk ke undangan ini. Coba buka lagi link yang kamu
          terima di WhatsApp. Kalau sudah tidak ketemu, kabari pasangan yang mengundangmu, ya.
        </p>
        <p className="mt-8 border-t border-brand-line pt-5 text-sm leading-relaxed text-brand-muted">
          Ini undangan kalian?{" "}
          <Link
            href="/auth/login"
            className="font-bold text-brand-green underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus"
          >
            Masuk
          </Link>{" "}
          untuk melihatnya.
        </p>
      </div>
    </main>
  );
}
