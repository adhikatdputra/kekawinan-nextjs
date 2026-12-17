import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/jwt'
import { ok, badRequest, forbidden, notFound, serverError } from '@/lib/api-response'

type Params = { params: Promise<{ id: string }> }

// POST /api/undangan/[id]/attendance — Crew / Owner only (id = permalink/slug)
export async function POST(request: NextRequest, { params }: Params) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  const { id: slug } = await params

  try {
    const body = await request.json()
    const { tamuId, attendCount } = body

    if (!tamuId) return badRequest('tamuId wajib diisi')

    // attendCount optional — jika dikirim harus integer positif
    let parsedAttendCount: number | undefined
    if (attendCount !== undefined && attendCount !== null) {
      parsedAttendCount = parseInt(String(attendCount), 10)
      if (isNaN(parsedAttendCount) || parsedAttendCount < 1) {
        return badRequest('attendCount harus angka positif')
      }
    }

    // Cari undangan berdasarkan permalink (slug)
    const undangan = await prisma.undangan.findUnique({
      where: { permalink: slug },
      select: { id: true, userId: true },
    })
    if (!undangan) return notFound('Undangan tidak ditemukan')

    // Validasi caller adalah Owner, Member, atau Crew ACTIVE di undangan ini
    const isOwner = undangan.userId === auth.id
    if (!isOwner) {
      const collab = await prisma.undanganCollaborator.findFirst({
        where: {
          undanganId: undangan.id,
          userId: auth.id,
          status: 'ACTIVE',
        },
      })
      if (!collab) return forbidden('Hanya Owner, Member, atau Crew yang dapat mengkonfirmasi kehadiran')
    }

    // Cari tamu dan pastikan milik undangan ini
    const tamu = await prisma.tamu.findUnique({
      where: { id: tamuId },
      select: { id: true, undanganId: true, name: true, maxInvite: true, isAttend: true, attendedAt: true },
    })
    if (!tamu) return notFound('Tamu tidak ditemukan')
    if (tamu.undanganId !== undangan.id) {
      return badRequest('QR tidak dikenali. Pastikan kamu scan QR dari undangan yang benar.')
    }

    // Cek double scan — hanya blok jika sudah benar-benar hadir fisik (attendedAt ter-set)
    if (tamu.attendedAt !== null) {
      return ok(
        { alreadyConfirmed: true, attendedAt: tamu.attendedAt, tamu },
        'Tamu ini sudah tercatat hadir.'
      )
    }

    // Konfirmasi kehadiran (absensi fisik oleh crew)
    const updated = await prisma.tamu.update({
      where: { id: tamuId },
      data: {
        isAttend: 1,
        attendedAt: new Date(),
        confirmedBy: auth.id,
        ...(parsedAttendCount !== undefined && { attendCount: parsedAttendCount }),
      },
      select: { id: true, name: true, maxInvite: true, attendCount: true, isAttend: true, attendedAt: true },
    })

    return ok({ alreadyConfirmed: false, tamu: updated }, 'Kehadiran berhasil dikonfirmasi')
  } catch {
    return serverError()
  }
}
