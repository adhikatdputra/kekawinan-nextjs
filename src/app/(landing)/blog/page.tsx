import type { Metadata } from "next";
import { BrandCharacter } from "@/components/pages/home/brand-visual";
import PostCard from "@/components/pages/blog/post-card";
import { DEFAULT_OG_IMAGE } from "@/frontend/constants/meta";
import { getPublicPosts } from "@/lib/queries/blog-public";

const title = "Blog: Panduan Undangan Pernikahan Digital | Kekawinan";
const description =
  "Panduan membuat undangan pernikahan digital, contoh kata-kata undangan, dan cara menyebarkannya ke tamu dengan sopan.";
const url = "https://www.kekawinan.com/blog";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, siteName: "Kekawinan", locale: "id_ID", images: [DEFAULT_OG_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [DEFAULT_OG_IMAGE.url] },
};

// Scheduled posts show up within 5 minutes; the data itself stays cached (see blog-public.ts)
export const revalidate = 300;

export default async function BlogPage() {
  const [newest, ...rest] = await getPublicPosts();

  return (
    <main className="bg-brand-cream pt-[76px] pb-28 text-brand-ink sm:pb-36">
      <header className="bg-brand-mint">
        <div className="container flex items-end justify-between gap-6 pt-10 sm:pt-14">
          <div className="max-w-2xl pb-10 sm:pb-14">
            <h1 className="font-recoleta-alt text-4xl leading-[1.1] font-bold text-balance sm:text-5xl">
              Bekal menyiapkan undangan pernikahan
            </h1>
            <p className="mt-4 max-w-xl leading-relaxed text-brand-muted sm:text-lg">
              Panduan, contoh teks, dan catatan kecil supaya urusan mengundang terasa lebih ringan.
            </p>
          </div>
          <BrandCharacter character="courier" className="hidden w-44 shrink-0 pb-6 sm:block lg:w-52" />
        </div>
      </header>

      <div className="container pt-10 sm:pt-16">
        {newest ? (
          <PostCard post={newest} featured />
        ) : (
          <p className="text-lg text-brand-muted">Belum ada artikel. Silakan cek kembali nanti.</p>
        )}

        {rest.length > 0 && (
          <section aria-labelledby="artikel-lain" className="mt-14 border-t border-brand-line pt-10 sm:mt-20 sm:pt-14">
            <h2 id="artikel-lain" className="font-recoleta-alt text-[28px] font-bold">
              Artikel lainnya
            </h2>
            <ul className="mt-7 grid gap-x-8 gap-y-12 sm:grid-cols-2">
              {rest.map((post) => (
                <li key={post.slug}>
                  <PostCard post={post} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
