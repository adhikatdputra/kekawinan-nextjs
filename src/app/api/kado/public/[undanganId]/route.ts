import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ok, forbidden, notFound, serverError } from '@/lib/api-response'
import { resolveMediaUrl } from '@/lib/helpers'
import { canViewUndangan } from '@/lib/undangan-private'

type Params = { params: Promise<{ undanganId: string }> }

function resolveKado(kado: Record<string, unknown>) {
  return { ...kado, thumbnail: resolveMediaUrl(kado.thumbnail as string) }
}

// GET /api/kado/public/:undanganId — public kado list for the invitation page
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { undanganId } = await params

    const undangan = await prisma.undangan.findUnique({
      where: { id: undanganId },
      select: {
        id: true,
        userId: true,
        permalink: true,
        isPrivate: true,
        theme: { select: { componentName: true } },
      },
    })
    if (!undangan) return notFound('Undangan not found')
    if (!(await canViewUndangan(undangan, request.nextUrl.searchParams.get('tamu'), request.headers))) {
      return forbidden('Undangan ini privat')
    }

    const items = await prisma.kado.findMany({
      where: { undanganId },
      orderBy: { createdAt: 'asc' },
    })

    return ok(
      items.map((k) => resolveKado(k as unknown as Record<string, unknown>)),
      'Get kado success',
    )
  } catch {
    return serverError()
  }
}
