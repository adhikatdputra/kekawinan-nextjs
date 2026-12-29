import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth, isAdminLevel } from '@/lib/jwt'
import { ok, badRequest, forbidden, notFound, conflict, serverError } from '@/lib/api-response'
import { isValidPermalink, resolveMediaUrl } from '@/lib/helpers'
import { isActiveCollaborator } from '@/lib/undangan-access'
import { revalidateUndanganByPermalink } from '@/lib/queries/revalidate-undangan'
import { claimPermalink } from '@/lib/claim-permalink'

type Params = { params: Promise<{ id: string }> }

async function getOwnedUndangan(id: string, userId: string, level: string) {
  const undangan = await prisma.undangan.findUnique({ where: { id } })
  if (!undangan) return { undangan: null, error: notFound('Undangan not found') }
  if (!isAdminLevel(level) && undangan.userId !== userId) {
    return { undangan: null, error: forbidden('Access denied') }
  }
  return { undangan, error: null }
}

async function getAccessibleUndangan(id: string, userId: string, level: string) {
  const undangan = await prisma.undangan.findUnique({ where: { id } })
  if (!undangan) return { undangan: null, error: notFound('Undangan not found') }
  if (!isAdminLevel(level) && undangan.userId !== userId && !(await isActiveCollaborator(userId, id))) {
    return { undangan: null, error: forbidden('Access denied') }
  }
  return { undangan, error: null }
}

// GET /api/undangan/:id — full detail with all relations
export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const { id } = await params
    const { error } = await getAccessibleUndangan(id, auth.id, auth.level)
    if (error) return error

    const data = await prisma.undangan.findUnique({
      where: { id },
      include: {
        content: true,
        gifts: {
          include: { bank: true },
          orderBy: { createdAt: 'asc' },
        },
        gallery: { orderBy: { rank: 'asc' } },
        ucapan: { orderBy: { createdAt: 'desc' } },
        tamu: { orderBy: { createdAt: 'desc' } },
        theme: true,
        // Credit yang sudah terpotong untuk undangan ini — dipakai dialog
        // pemilihan tema supaya user tidak ditagih dua kali.
        _count: { select: { userCredits: true } },
      },
    })

    // Resolve Cloudinary URLs for image/video fields
    if (data?.content) {
      const c = data.content as Record<string, unknown>
      c.imgBg = resolveMediaUrl(c.imgBg as string)
      c.imgMale = resolveMediaUrl(c.imgMale as string)
      c.imgFemale = resolveMediaUrl(c.imgFemale as string)
      c.imgThumbnail = resolveMediaUrl(c.imgThumbnail as string)
      c.music = resolveMediaUrl(c.music as string, 'video')
    }
    if (data?.theme) {
      const t = data.theme as Record<string, unknown>
      t.thumbnail = resolveMediaUrl(t.thumbnail as string)
    }
    for (const gift of data?.gifts ?? []) {
      if (gift.bank) {
        const bank = gift.bank as Record<string, unknown>
        bank.icon = resolveMediaUrl(bank.icon as string)
      }
    }

    return ok(data, 'Get undangan success')
  } catch {
    return serverError()
  }
}

// PUT /api/undangan/:id
export async function PUT(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const { id } = await params
    // Nama, permalink, status, dan tema adalah identitas undangan — hanya pemilik
    // (atau admin) yang boleh mengubahnya, bukan kolaborator MEMBER/CREW.
    const { error, undangan } = await getOwnedUndangan(id, auth.id, auth.level)
    if (error || !undangan) return error!

    const body = await request.json()
    const { permalink, name, status, expired, themeId } = body

    if (!permalink || !name) {
      return badRequest('Permalink and name are required')
    }
    if (!isValidPermalink(permalink)) {
      return badRequest('Permalink may only contain letters, numbers, hyphens, and underscores')
    }

    const isAdmin = isAdminLevel(auth.level)

    // Check permalink availability only if it changed
    if (permalink !== undangan.permalink) {
      const claim = await claimPermalink(permalink, { isAdmin })
      if (!claim.ok) return conflict('Permalink is already taken')
    }

    // Tema hanya berubah kalau memang dikirim. Body tanpa themeId (mis. dialog
    // edit nama/permalink) TIDAK boleh mengosongkan tema — undangan publik jadi
    // stuck loading kalau componentName-nya hilang.
    let nextThemeId = undangan.themeId
    if (themeId && themeId !== undangan.themeId) {
      // Ganti tema = beda biaya credit, dan credit tema lama sudah terpakai.
      // Jalur resmi untuk pindah tema adalah duplicate (yang memotong credit).
      if (!isAdminLevel(auth.level)) {
        return forbidden(
          'Tema tidak bisa diganti setelah undangan dibuat. Gunakan fitur duplikat undangan untuk memakai tema lain.',
        )
      }
      const theme = await prisma.theme.findUnique({ where: { id: themeId }, select: { id: true } })
      if (!theme) return badRequest('Tema tidak ditemukan')
      nextThemeId = themeId
    }

    const updated = await prisma.undangan.update({
      where: { id },
      data: {
        permalink,
        name,
        status: status ?? undangan.status,
        // Masa aktif hanya bisa diubah admin, supaya batas 3 bulan tetap berlaku
        expired: isAdmin && expired ? new Date(expired) : undangan.expired,
        themeId: nextThemeId,
      },
    })

    // Refresh the public cache — covers publish (status → ACTIVE) and permalink
    // renames (old slug must be invalidated too).
    revalidateUndanganByPermalink(updated.permalink)
    if (undangan.permalink !== updated.permalink) {
      revalidateUndanganByPermalink(undangan.permalink)
    }

    return ok(updated, 'Undangan updated')
  } catch {
    return serverError()
  }
}

// PATCH /api/undangan/:id — owner/admin turns the private mode on or off
export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const { id } = await params
    const { error } = await getOwnedUndangan(id, auth.id, auth.level)
    if (error) return error

    const { isPrivate } = await request.json()
    if (typeof isPrivate !== 'boolean') return badRequest('isPrivate must be true or false')

    const updated = await prisma.undangan.update({
      where: { id },
      data: { isPrivate },
      select: { permalink: true, isPrivate: true },
    })
    revalidateUndanganByPermalink(updated.permalink)

    return ok(updated, 'Undangan updated')
  } catch {
    return serverError()
  }
}

// DELETE /api/undangan/:id
// Cascade delete handles content, gift, gallery, ucapan, tamu (via DB constraints)
export async function DELETE(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    const { id } = await params
    const { error, undangan } = await getOwnedUndangan(id, auth.id, auth.level)
    if (error) return error

    await prisma.undangan.delete({ where: { id } })

    if (undangan) revalidateUndanganByPermalink(undangan.permalink)

    return ok(null, 'Undangan deleted')
  } catch {
    return serverError()
  }
}
