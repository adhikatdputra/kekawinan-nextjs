import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogContent from "@/components/pages/blog/blog-content";
import { BrandCharacter } from "@/components/pages/home/brand-visual";
import PostCard from "@/components/pages/blog/post-card";
import { TRAKTEER_URL } from "@/frontend/constants/contact";
import { formatPostDate, splitSections } from "@/lib/blog";
import { getPublicPost, getPublicPosts } from "@/lib/queries/blog-public";

const baseUrl = "https://www.kekawinan.com";
const focusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-focus";

type Props = { params: Promise<{ slug: string }> };

// Scheduled posts go live within 5 minutes; the data itself stays cached (see blog-public.ts)
export const revalidate = 300;

// Prerenders the published posts; ones added later render on their first visit
export async function generateStaticParams() {
  return (await getPublicPosts()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) return {};

  const url = `${baseUrl}/blog/${post.slug}`;
  const image = new URL(post.cover, baseUrl).href;
  return {
    title: `${post.title} | Kekawinan`,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      siteName: "Kekawinan",
      locale: "id_ID",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [{ url: image, alt: post.coverAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [image],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) notFound();

  const url = `${baseUrl}/blog/${post.slug}`;
  const others = (await getPublicPosts()).filter((p) => p.slug !== post.slug).slice(0, 2);
  const { sections } = splitSections(post.content);
  const publishedDate = formatPostDate(post.publishedAt);
  const updatedDate = formatPostDate(post.updatedAt);
  const organization = { "@type": "Organization", name: "Kekawinan", url: baseUrl };

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      image: new URL(post.cover, baseUrl).href,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      inLanguage: "id-ID",
      mainEntityOfPage: url,
      author: organization,
      publisher: { ...organization, logo: `${baseUrl}/images/kekawinan-logo.png` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: `${baseUrl}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${baseUrl}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <main className="bg-brand-cream pt-[76px] pb-28 text-brand-ink sm:pb-36">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <article className="container pt-6 sm:pt-10">
        <header className="max-w-4xl">
          <nav aria-label="Breadcrumb" className="text-sm text-brand-muted">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className={`inline-flex min-h-11 items-center underline-offset-4 hover:underline ${focusRing}`}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/blog" className={`inline-flex min-h-11 items-center underline-offset-4 hover:underline ${focusRing}`}>
                  Blog
                </Link>
              </li>
            </ol>
          </nav>
          <h1 className="mt-3 font-recoleta-alt text-[34px] leading-[1.12] font-bold text-balance sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-5 text-sm text-brand-muted">
            Tim Kekawinan, <time dateTime={post.publishedAt}>{publishedDate}</time>
            {updatedDate !== publishedDate && (
              <>
                {" "}
                (diperbarui <time dateTime={post.updatedAt}>{updatedDate}</time>)
              </>
            )}
          </p>
        </header>

        <Image
          src={post.cover}
          alt={post.coverAlt}
          width={1200}
          height={800}
          priority
          sizes="(max-width: 1280px) 92vw, 1200px"
          className="mt-8 aspect-3/2 w-full rounded-2xl object-cover sm:aspect-2/1"
        />

        <div className={`mt-10 lg:mt-14 ${sections.length > 0 ? "lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16" : ""}`}>
          {sections.length > 0 && (
            <nav aria-labelledby="daftar-isi" className="mb-10 rounded-2xl bg-brand-mint p-5 lg:sticky lg:top-28 lg:mb-0 lg:self-start">
              <h2 id="daftar-isi" className="font-bold">
                Daftar isi
              </h2>
              <ol className="mt-2">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className={`flex min-h-11 items-center py-1.5 text-sm leading-snug text-brand-green underline-offset-4 hover:underline lg:min-h-9 ${focusRing}`}
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="min-w-0">
            <BlogContent content={post.content} />
            {/* After the text, so it asks only readers who got something out of the article */}
            <aside
              aria-labelledby="dukung-kami"
              className="mt-14 flex max-w-[68ch] items-center gap-5 rounded-2xl border border-brand-line bg-white p-5 sm:gap-7 sm:p-7"
            >
              <BrandCharacter character="gift" className="w-20 shrink-0 sm:w-28" />
              <div>
                <h2 id="dukung-kami" className="font-recoleta-alt text-2xl leading-tight font-bold">
                  Artikel ini membantu?
                </h2>
                <p className="mt-2 leading-relaxed text-brand-muted">
                  Kekawinan gratis untuk semua pasangan. Kalau berkenan, traktir kami supaya bisa terus menambah tema dan
                  panduan baru.
                </p>
                <a
                  href={TRAKTEER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-4 inline-flex min-h-11 items-center rounded-xl border border-brand-green px-5 font-bold text-brand-green transition-colors hover:bg-brand-mint ${focusRing}`}
                >
                  Traktir kami di Trakteer<span className="sr-only"> (buka di tab baru)</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </article>

      <div className="container">
        <aside className="mt-16 rounded-2xl bg-brand-yellow p-7 sm:mt-20 sm:flex sm:items-center sm:justify-between sm:gap-10 sm:p-10">
          <div>
            <h2 className="font-recoleta-alt text-[28px] leading-tight font-bold sm:text-[32px]">Siap membuat undangan kalian?</h2>
            <p className="mt-2 leading-relaxed">Buka demo temanya dulu, lalu isi dengan cerita kalian. Gratis.</p>
          </div>
          <Link
            href="/tema"
            className={`mt-6 inline-flex min-h-12 shrink-0 items-center rounded-xl bg-brand-green px-6 font-bold text-white transition-colors hover:bg-brand-green-dark sm:mt-0 ${focusRing}`}
          >
            Lihat tema undangan
          </Link>
        </aside>

        {others.length > 0 && (
          <section aria-labelledby="baca-juga" className="mt-16 sm:mt-20">
            <h2 id="baca-juga" className="font-recoleta-alt text-[28px] font-bold">
              Baca juga
            </h2>
            <ul className="mt-7 grid gap-x-8 gap-y-12 sm:grid-cols-2">
              {others.map((other) => (
                <li key={other.slug}>
                  <PostCard post={other} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
