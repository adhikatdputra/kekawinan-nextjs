import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/jwt'
import { signMusicUpload } from '@/lib/cloudinary'
import { ok, serverError } from '@/lib/api-response'

// POST /api/upload/music-signature — lets the browser send one music file straight
// to Cloudinary. Vercel refuses request bodies over 4.5 MB, so songs can't pass
// through /api/upload.
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)
  if (auth instanceof NextResponse) return auth

  try {
    return ok(signMusicUpload(), 'Signature created')
  } catch {
    return serverError()
  }
}
