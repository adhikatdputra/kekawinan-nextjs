import { revalidateTag, unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

const BLOG_CACHE_TAG = 'blog-public'

const cardSelect = {
  slug: true,
  title: true,
  description: true,
  cover: true,
  coverAlt: true,
  publishedAt: true,
  updatedAt: true,
} as const

// unstable_cache stores JSON, so dates leave the query as ISO strings.
// Published posts always have a cover and publishedAt (see parseBlogPost and the admin API).
// A scheduled post goes live after its last edit, so it counts as updated at that moment.
function serialize<T extends { cover: string | null; publishedAt: Date | null; updatedAt: Date }>(row: T) {
  const publishedAt = row.publishedAt ?? row.updatedAt
  return {
    ...row,
    cover: row.cover ?? '/images/og-image.png',
    publishedAt: publishedAt.toISOString(),
    updatedAt: (row.updatedAt > publishedAt ? row.updatedAt : publishedAt).toISOString(),
  }
}

// The cached rows include scheduled posts; this runs outside the cache so a post
// goes live on time without another DB query. The pages re-render every 5 minutes.
const isLive = (post: { publishedAt: string }) => new Date(post.publishedAt).getTime() <= Date.now()

async function queryPosts() {
  const rows = await prisma.blogPost.findMany({
    where: { isPublished: true },
    orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
    // shortcut: /blog and the sitemap show the newest 100, paginate /blog before passing that
    take: 100,
    select: cardSelect,
  })
  return rows.map(serialize)
}

export type PublicPostCard = Awaited<ReturnType<typeof queryPosts>>[number]

const getCachedPosts = unstable_cache(queryPosts, ['blog-public-list'], {
  tags: [BLOG_CACHE_TAG],
  revalidate: 3600,
})

/** Live posts without their content, newest first: /blog, "Baca juga", and the sitemap. */
export async function getPublicPosts() {
  return (await getCachedPosts()).filter(isLive)
}

async function queryPost(slug: string) {
  const row = await prisma.blogPost.findFirst({
    where: { slug, isPublished: true },
    select: { ...cardSelect, content: true },
  })
  return row && serialize(row)
}

const getCachedPost = unstable_cache(queryPost, ['blog-public-post'], {
  tags: [BLOG_CACHE_TAG],
  revalidate: 3600,
})

/** One live post with its content, or null. */
export async function getPublicPost(slug: string) {
  const post = await getCachedPost(slug)
  return post && isLive(post) ? post : null
}

/** Call after every admin change. expire: 0 so the admin sees the edit on the next load. */
export function revalidateBlog() {
  try {
    revalidateTag(BLOG_CACHE_TAG, { expire: 0 })
  } catch {
    // Best-effort: never fail the mutation because of it.
  }
}
