import { NextRequest, NextResponse } from 'next/server'
import { forbidden, ok, unauthorized } from './api-response'
import { prisma } from './prisma'
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  isAdminLevel,
  passwordStamp,
  signAccessToken,
  verifyAccessToken,
  type JwtPayload,
} from './token'

export * from './token'

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const

type SessionUser = { id: string; email: string; fullname: string | null; level: string; password: string | null }

/** Success response that also signs the user in. The token only travels in the HttpOnly cookie. */
export function sessionResponse(user: SessionUser, message: string): NextResponse {
  const token = signAccessToken({
    id: user.id,
    level: user.level,
    fullname: user.fullname ?? '',
    stamp: passwordStamp(user.password),
  })
  const response = ok({
    id: user.id,
    email: user.email,
    fullname: user.fullname,
    level: user.level,
    exp_token: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  }, message)
  response.cookies.set(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS })
  return response
}

export function clearSession(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, '', { ...cookieOptions, maxAge: 0 })
  return response
}

// Clearing the cookie with every rejection keeps the proxy from sending the
// visitor back to a dashboard whose API keeps refusing them.
const reject = (message: string) => clearSession(unauthorized(message))

/** Token from the session cookie, or a Bearer header (tabs opened before the cookie was HttpOnly). */
export function readToken(request: NextRequest): string | undefined {
  const header = request.headers.get('authorization')
  return header?.startsWith('Bearer ') ? header.slice(7) : request.cookies.get(SESSION_COOKIE)?.value
}

// shortcut: per server instance, so a regular user's old sessions can outlive a
// password change by up to 5 minutes. Use a shared cache if that is ever too long.
const CHECK_TTL_MS = 5 * 60 * 1000
const recentlyChecked = new Map<string, number>()

/**
 * Verify the session of a request.
 * Returns the decoded payload or a NextResponse to return immediately.
 * The account is compared with the database on every request for admins, and at
 * most once per 5 minutes per token for everyone else (see docs/EGRESS-GUIDELINES.md).
 */
export async function requireAuth(request: NextRequest): Promise<JwtPayload | NextResponse> {
  const token = readToken(request)
  if (!token) return reject('No token provided')

  // The browser attaches the cookie by itself, so another site must not be able to trigger writes
  if (request.method !== 'GET' && request.headers.get('sec-fetch-site') === 'cross-site') {
    return forbidden('Cross-site request refused')
  }

  let payload: JwtPayload
  try {
    payload = verifyAccessToken(token)
  } catch {
    return reject('Session is invalid or expired')
  }

  const now = Date.now()
  if (!isAdminLevel(payload.level) && (recentlyChecked.get(token) ?? 0) > now) return payload

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { level: true, status: true, password: true },
  })
  if (user?.status !== 'ACTIVE') return reject('Account is not active')
  // A new level needs a new login, so the menus and the API always agree
  if (user.level !== payload.level) return reject('Account level has changed')
  if (payload.stamp && payload.stamp !== passwordStamp(user.password)) return reject('Password has changed')

  if (recentlyChecked.size > 5000) recentlyChecked.clear()
  recentlyChecked.set(token, now + CHECK_TTL_MS)
  return payload
}
