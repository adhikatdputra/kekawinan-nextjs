import type { Metadata, ResolvingMetadata } from "next";
import { fetchUndanganBySlug } from "@/lib/fetch-undangan";
import { isUndanganPrivate } from "@/lib/undangan-private";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchUndanganBySlug(slug);
  // A layout can't read ?id=, so it can't tell guests from strangers: keep names and photo out
  if (data && isUndanganPrivate(data.data)) {
    return { title: "Kado Pernikahan", robots: { index: false, follow: false } };
  }
  // Ambil metadata sebelumnya dari parent
  const previousImages = (await parent).openGraph?.images || [];
  const title = `Kado Pernikahan ${data?.data?.content?.title ?? ""}`.trim();
  return {
    title,
    description: `Kado Pernikahan untuk ${data?.data?.content?.title ?? ""}`,
    openGraph: {
      title,
      description: `Kado Pernikahan untuk ${data?.data?.content?.title ?? ""}`,
      images: [
        ...(data?.data?.content?.imgThumbnail ? [data.data.content.imgThumbnail] : []),
        ...previousImages,
      ],
    },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
