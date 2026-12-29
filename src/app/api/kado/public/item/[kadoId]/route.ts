import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ok, forbidden, notFound, serverError } from '@/lib/api-response'
import { resolveMediaUrl } from '@/lib/helpers'
import { canViewUndangan } from '@/lib/undangan-private'

type Params = { params: Promise<{ kadoId: string }> }

// GET /api/kado/public/item/:kadoId — public kado detail for guest confirmation page
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { kadoId } = await params

    const kado = await prisma.kado.findUnique({
      where: { id: kadoId },
      include: {
        undangan: {
          select: {
            id: true,
            userId: true,
            permalink: true,
            isPrivate: true,
            theme: { select: { componentName: true } },
            status: true,
            gifts: {
              where: {
                OR: [
                  { nameAddress: { not: null } },
                  { phone: { not: null } },
                  { address: { not: null } },
                ],
              },
              select: {
                nameAddress: true,
                phone: true,
                address: true,
              },
              orderBy: { createdAt: 'asc' },
              take: 1,
            },
          },
        },
      },
    })
    if (!kado) return notFound('Kado not found')
    if (kado.undangan.status !== 'ACTIVE') return notFound('Kado not found')
    if (!(await canViewUndangan(kado.undangan, request.nextUrl.searchParams.get('tamu'), request.headers))) {
      return forbidden('Undangan ini privat')
    }

    const { undangan, ...kadoData } = kado
    const recipientAddress = undangan.gifts[0] ?? null

    return ok(
      {
        ...kadoData,
        thumbnail: resolveMediaUrl(kado.thumbnail),
        recipientAddress,
      },
      'Get kado success',
    )
  } catch {
    return serverError()
  }
}
