import { createHmac } from 'crypto'
import jwt from 'jsonwebtoken'

const ACCESS_SECRET = process.env.SECRET_KEY_JWT!
const ISSUER = 'CTRL Spark'

/** HttpOnly cookie holding the session token; browser scripts cannot read it. */
export const SESSION_COOKIE = 'token'
export const SESSION_SECONDS = 7 * 24 * 60 * 60

export interface JwtPayload {
  id: string
  level: string
  fullname?: string
  /** passwordStamp at login. Missing on tokens issued before it existed. */
  stamp?: string
}

/** Changes whenever the password does, which ends the sessions opened with the old one. */
export function passwordStamp(passwordHash: string | null): string {
  return createHmac('sha256', ACCESS_SECRET).update(passwordHash ?? '').digest('hex').slice(0, 16)
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { issuer: ISSUER, expiresIn: SESSION_SECONDS })
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, ACCESS_SECRET, { issuer: ISSUER }) as JwtPayload
}

/** Returns true if the level is admin or superadmin. */
export function isAdminLevel(level: string): boolean {
  return level === 'admin' || level === 'superadmin'
}
