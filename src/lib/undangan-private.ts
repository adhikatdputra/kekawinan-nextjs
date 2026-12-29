import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdminLevel, readToken, requireAuth } from '@/lib/jwt'
import { isActiveCollaborator } from '@/lib/undangan-access'
import { isThemeDemo } from '@/lib/undangan-expiry'

type PrivacyFields = Parameters<typeof isThemeDemo>[0] & { isPrivate?: boolean }

/** Theme demos are always open: the /tema pages and the sitemap link to them. */
export function isUndanganPrivate(undangan: PrivacyFields) {
  // Cache entries saved before this column existed have no value: treat them as private
  return undangan.isPrivate !== false && !isThemeDemo(undangan)
}

/**
 * May this visitor see the invitation? A private one opens only for its own
 * guests (`tamuId` from their personal link) and for the signed-in owner, active
 * collaborators, and admins. Takes the request headers so that pages
 * (`await headers()`) and API routes share the same rule.
 */
export async function canViewUndangan(
  undangan: PrivacyFields & { id: string; userId: string },
  tamuId: string | null | undefined,
  requestHeaders: Headers,
): Promise<boolean> {
  if (!isUndanganPrivate(undangan)) return true

  if (tamuId && tamuId !== 'demo') {
    const tamu = await prisma.tamu.findFirst({
      where: { id: tamuId, undanganId: undangan.id },
      select: { id: true },
    })
    if (tamu) return true
  }

  const request = new NextRequest('http://localhost', { headers: requestHeaders })
  if (!readToken(request)) return false
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return false
  return (
    isAdminLevel(auth.level) ||
    auth.id === undangan.userId ||
    isActiveCollaborator(auth.id, undangan.id)
  )
}
