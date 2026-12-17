import type { Metadata } from "next";
import NotFound from "@/components/card/not-found";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan | Kekawinan",
  robots: { index: false },
};

// Unmatched URLs and notFound() outside [slug], e.g. a blog post that doesn't exist
export default function RootNotFound() {
  return <NotFound />;
}
