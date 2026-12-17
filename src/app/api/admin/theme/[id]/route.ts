import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAdminLevel } from '@/lib/jwt'
import { ok, badRequest, forbidden, notFound, serverError } from '@/lib/api-response'
import { resolveMediaUrl } from '@/lib/helpers'
import { parseThemeSeoFields, revalidateTheme } from '@/lib/queries/revalidate-theme'
import { enforceFeaturedLimit } from '@/lib/featured-themes'

type Params = { params: Promise<{ id: string }> }

// GET /api/admin/theme/:id
export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const theme = await prisma.theme.findUnique({ where: { id } })
    if (!theme) return notFound('Theme not found')

    return ok({ ...theme, thumbnail: resolveMediaUrl(theme.thumbnail) }, 'Get theme success')
  } catch {
    return serverError()
  }
}

// PUT /api/admin/theme/:id — partial update
// To update thumbnail, pass a Cloudinary URL string. To clear it, pass null.
export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const theme = await prisma.theme.findUnique({ where: { id } })
    if (!theme) return notFound('Theme not found')

    const body = await request.json()
    const data: Record<string, unknown> = {}

    if ('name' in body) data.name = body.name?.trim() ?? null
    if ('componentName' in body) data.componentName = body.componentName?.trim() ?? null
    if ('linkUrl' in body) data.linkUrl = body.linkUrl?.trim() ?? null
    if ('thumbnail' in body) data.thumbnail = body.thumbnail || null
    if ('credit' in body && body.credit !== undefined && body.credit !== null) data.credit = Number(body.credit)
    if ('promo' in body) data.promo = (body.promo !== undefined && body.promo !== null) ? Number(body.promo) : null
    if ('isActive' in body) {
      if (typeof body.isActive !== 'boolean') return badRequest('isActive must be a boolean')
      data.isActive = body.isActive
    }
    if ('isShowAdmin' in body) data.isShowAdmin = body.isShowAdmin === true

    const seo = parseThemeSeoFields(body)
    if ('error' in seo) return badRequest(seo.error)
    Object.assign(data, seo.data)

    // Showing a starred theme again (active / public) can push it past the limit
    const visibilityChanged = 'isActive' in data || 'isShowAdmin' in data
    const { updated, unfeatured } = await prisma.$transaction(async (tx) => {
      const updated = await tx.theme.update({ where: { id }, data })
      const unfeatured =
        visibilityChanged && updated.isFeatured ? await enforceFeaturedLimit(tx) : []
      return { updated, unfeatured }
    })

    // Old name too, in case componentName changed and the old demo page is cached
    revalidateTheme(theme.componentName)
    if (updated.componentName !== theme.componentName) revalidateTheme(updated.componentName)

    return ok(
      { ...updated, thumbnail: resolveMediaUrl(updated.thumbnail), unfeatured },
      'Theme updated successfully',
    )
  } catch (err) {
    console.error('[PUT /admin/theme]', err)
    return serverError()
  }
}

// DELETE /api/admin/theme/:id
export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth
  if (!isAdminLevel(auth.level)) return forbidden('Admin access required')

  try {
    const { id } = await params
    const theme = await prisma.theme.findUnique({ where: { id } })
    if (!theme) return notFound('Theme not found')

    await prisma.theme.delete({ where: { id } })
    revalidateTheme(theme.componentName)

    return ok(null, 'Theme deleted successfully')
  } catch {
    return serverError()
  }
}
