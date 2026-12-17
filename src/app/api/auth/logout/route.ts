import { ok } from '@/lib/api-response'
import { clearSession } from '@/lib/jwt'

// POST /api/auth/logout — browser scripts cannot remove the HttpOnly session cookie themselves
export async function POST() {
  return clearSession(ok(null, 'Signed out'))
}
