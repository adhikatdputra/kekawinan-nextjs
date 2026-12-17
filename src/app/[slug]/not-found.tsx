import type { Metadata } from "next";
import NotFound from "@/components/card/not-found";

export const metadata: Metadata = {
  title: "Undangan tidak ditemukan | Kekawinan",
  robots: { index: false },
};

// Rendered with a real 404 status when the invitation slug doesn't exist
// (see notFound() in page.tsx), instead of a 200 "not found" page.
export default function UndanganNotFound() {
  return (
    <NotFound
      title="Waduh, undanganmu nggak ada!"
      description="Mungkin kamu salah klik link ini, atau undangannya sudah tidak aktif. Cek lagi link dari pengirim undangan."
    />
  );
}
