import { NextRequest, NextResponse } from 'next/server'
import { SESSION_COOKIE, isAdminLevel, verifyAccessToken, type JwtPayload } from '@/lib/token'

function readToken(token: string): JwtPayload | null {
  try {
    return verifyAccessToken(token)
  } catch {
    return null
  }
}

// Private pages must stay out of search results
function privatePage() {
  return NextResponse.next({ headers: { 'X-Robots-Tag': 'noindex, nofollow' } })
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const payload = token ? readToken(token) : null

  // Protect /user/* routes — any authenticated user
  if (pathname.startsWith('/user/')) {
    if (!payload) {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    return privatePage()
  }

  // Protect /admin/* routes — admin or superadmin only
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!payload) {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    if (!isAdminLevel(payload.level)) {
      return NextResponse.redirect(new URL('/', request.url))
    }
    return privatePage()
  }

  // Signed-in users skip login and register. Password reset stays open: its link must always work.
  if (pathname === '/auth/login' || pathname === '/auth/register') {
    if (payload) {
      const destination = isAdminLevel(payload.level) ? '/admin/undangan' : '/user/undangan-list'
      return NextResponse.redirect(new URL(destination, request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/user/:path*',
    '/admin/:path*',
    '/auth/:path*',
  ],
}
