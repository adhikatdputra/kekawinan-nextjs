import { NextRequest, NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAdminLevel } from '@/lib/jwt'
import { ok, created, badRequest, conflict, forbidden, serverError } from '@/lib/api-response'
import { paginate, parsePagination } from '@/lib/helpers'
import { parseBlogPost, publishFields } from '@/lib/blog'
import { revalidateBlog } from '@/lib/queries/blog-public'

// GET /api/admin/blog — paginated list, drafts included, without the content
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { page, limit, search, sortBy, order } = parsePagination(
      request.nextUrl.searchParams,
      ['title', 'createdAt', 'updatedAt'],
    )
    const where = {
      ...(search && { title: { contains: search, mode: 'insensitive' as const } }),
    }

    const [rows, count] = await prisma.$transaction([
      prisma.blogPost.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ [sortBy]: order }, { id: 'asc' }],
        select: { id: true, slug: true, title: true, cover: true, isPublished: true, publishedAt: true, updatedAt: true },
      }),
      prisma.blogPost.count({ where }),
    ])

    return ok(paginate(rows, count, page, limit), 'Get blog posts success')
  } catch {
    return serverError()
  }
}

// POST /api/admin/blog
// Upload the cover first via /api/upload, then pass the returned URL here.
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const parsed = parseBlogPost(await request.json())
    if ('error' in parsed) return badRequest(parsed.error)

    const { status, publishedAt, ...fields } = parsed.data
    const publish = publishFields({ status, publishedAt }, null)
    const post = await prisma.blogPost.create({
      data: { ...fields, ...publish, id: nanoid() },
      select: { id: true },
    })
    if (publish.isPublished) revalidateBlog()

    return created(post, 'Artikel berhasil dibuat')
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return conflict('Slug sudah dipakai artikel lain')
    }
    return serverError()
  }
}
