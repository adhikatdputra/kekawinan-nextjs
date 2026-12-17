import Image from "next/image";
import Link from "next/link";
import { formatPostDate } from "@/lib/blog";
import type { PublicPostCard } from "@/lib/queries/blog-public";

/** `featured` puts the image beside the text, for the newest post on /blog */
export default function PostCard({ post, featured = false }: { post: PublicPostCard; featured?: boolean }) {
  const Heading = featured ? "h2" : "h3";

  return (
    // The title link is stretched over the card, so the card is one tap target with one link
    <article
      className={`group relative rounded-2xl focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-brand-focus ${
        featured ? "grid items-center gap-6 md:grid-cols-[1.35fr_1fr] md:gap-12" : ""
      }`}
    >
      <Image
        src={post.cover}
        alt={post.coverAlt}
        width={1200}
        height={800}
        priority={featured}
        sizes={featured ? "(max-width: 768px) 92vw, 720px" : "(max-width: 640px) 92vw, 600px"}
        className="aspect-3/2 w-full rounded-2xl object-cover"
      />
      <div className={featured ? "" : "mt-5"}>
        <time dateTime={post.publishedAt} className="text-sm text-brand-muted">
          {formatPostDate(post.publishedAt)}
        </time>
        <Heading
          className={`mt-2 font-recoleta-alt leading-tight font-bold text-balance ${
            featured ? "text-[28px] sm:text-4xl" : "text-2xl"
          }`}
        >
          <Link
            href={`/blog/${post.slug}`}
            className="font-recoleta-alt underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0"
          >
            {post.title}
          </Link>
        </Heading>
        <p className="mt-3 leading-relaxed text-brand-muted">{post.description}</p>
      </div>
    </article>
  );
}
