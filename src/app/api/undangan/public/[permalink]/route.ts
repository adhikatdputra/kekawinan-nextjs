import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ok, forbidden, notFound, serverError } from '@/lib/api-response'
import { resolveMediaUrl } from '@/lib/helpers'
import { PUBLIC_THEME_SELECT } from '@/lib/queries/undangan-public'
import { isUndanganVisible } from '@/lib/undangan-expiry'
import { canViewUndangan } from '@/lib/undangan-private'

type Params = { params: Promise<{ permalink: string }> }

// GET /api/undangan/public/:permalink — public invitation page data
// Private invitations need ?tamu=<guest id> or the session of an owner/collaborator/admin
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { permalink } = await params

    const data = await prisma.undangan.findUnique({
      where: { permalink },
      include: {
        content: true,
        gifts: {
          include: { bank: true },
          orderBy: { createdAt: 'asc' },
        },
        gallery: { orderBy: { rank: 'asc' } },
        loveStories: { orderBy: { rank: 'asc' } },
        ucapan: {
          where: { isShow: 1 },
          orderBy: { createdAt: 'desc' },
        },
        kado: { orderBy: { createdAt: 'asc' } },
        theme: { select: PUBLIC_THEME_SELECT },
      },
    })

    if (!data || !isUndanganVisible(data)) return notFound('Undangan not found')
    if (!(await canViewUndangan(data, request.nextUrl.searchParams.get('tamu'), request.headers))) {
      return forbidden('Undangan ini privat')
    }

    // Resolve Cloudinary URLs
    if (data.content) {
      const c = data.content as Record<string, unknown>
      c.imgBg = resolveMediaUrl(c.imgBg as string)
      c.imgMale = resolveMediaUrl(c.imgMale as string)
      c.imgFemale = resolveMediaUrl(c.imgFemale as string)
      c.imgThumbnail = resolveMediaUrl(c.imgThumbnail as string)
      c.music = resolveMediaUrl(c.music as string, 'video')
    }
    if (data.theme) {
      const t = data.theme as Record<string, unknown>
      t.thumbnail = resolveMediaUrl(t.thumbnail as string)
    }
    for (const g of data.gallery) {
      (g as Record<string, unknown>).image = resolveMediaUrl(g.image)
    }
    for (const gift of data.gifts) {
      if (gift.bank) {
        const bank = gift.bank as Record<string, unknown>
        bank.icon = resolveMediaUrl(bank.icon as string)
      }
    }
    for (const ls of data.loveStories) {
      if (ls.image) (ls as Record<string, unknown>).image = resolveMediaUrl(ls.image)
    }
    for (const k of data.kado) {
      if (k.thumbnail) (k as Record<string, unknown>).thumbnail = resolveMediaUrl(k.thumbnail)
    }

    return ok(data, 'Get undangan success')
  } catch {
    return serverError()
  }
}
