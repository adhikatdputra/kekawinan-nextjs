import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { sessionResponse } from '@/lib/jwt'
import { countLoginAttempt } from '@/lib/login-limit'
import { badRequest, unauthorized, forbidden, serverError, tooManyRequests } from '@/lib/api-response'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    // Validate input
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return badRequest('Email and password are required')
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return badRequest('Invalid email format')
    }

    const attempt = await countLoginAttempt(request, email)
    if (attempt.retryMinutes) {
      return tooManyRequests(`Terlalu banyak percobaan login. Coba lagi dalam ${attempt.retryMinutes} menit.`)
    }

    // Find user — return generic error to avoid email enumeration
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return unauthorized('Email or password is wrong')
    }

    // Check account status before verifying password
    if (user.status !== 'ACTIVE') {
      return forbidden('Account is not active')
    }

    // Accounts created via Google have no password yet
    if (!user.password) {
      return unauthorized('Email or password is wrong')
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return unauthorized('Email or password is wrong')
    }

    await Promise.all([
      prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } }),
      attempt.succeed(),
    ])

    return sessionResponse(user, 'Sign in success')
  } catch {
    return serverError()
  }
}
