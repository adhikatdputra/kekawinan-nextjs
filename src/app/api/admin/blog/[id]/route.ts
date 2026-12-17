import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAdminLevel } from '@/lib/jwt'
import { ok, badRequest, conflict, forbidden, notFound, serverError } from '@/lib/api-response'
import { parseBlogPost, publishFields } from '@/lib/blog'
import { revalidateBlog } from '@/lib/queries/blog-public'

type Params = { params: Promise<{ id: string }> }

// GET /api/admin/blog/:id
export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const post = await prisma.blogPost.findUnique({ where: { id } })
    if (!post) return notFound('Artikel tidak ditemukan')

    return ok(post, 'Get blog post success')
  } catch {
    return serverError()
  }
}

// PUT /api/admin/blog/:id — replaces every editable field
export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const parsed = parseBlogPost(await request.json())
    if ('error' in parsed) return badRequest(parsed.error)

    const current = await prisma.blogPost.findUnique({ where: { id }, select: { publishedAt: true } })
    if (!current) return notFound('Artikel tidak ditemukan')

    const { status, publishedAt, ...fields } = parsed.data
    await prisma.blogPost.update({
      where: { id },
      data: { ...fields, ...publishFields({ status, publishedAt }, current.publishedAt) },
      select: { id: true },
    })
    revalidateBlog()

    return ok({ id }, 'Artikel berhasil disimpan')
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return conflict('Slug sudah dipakai artikel lain')
    }
    return serverError()
  }
}

// DELETE /api/admin/blog/:id
export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const { count } = await prisma.blogPost.deleteMany({ where: { id } })
    if (count === 0) return notFound('Artikel tidak ditemukan')
    revalidateBlog()

    return ok(null, 'Artikel berhasil dihapus')
  } catch {
    return serverError()
  }
}
