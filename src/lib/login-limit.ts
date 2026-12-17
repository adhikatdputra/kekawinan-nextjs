import { createHash } from 'crypto'
import type { NextRequest } from 'next/server'
import { prisma } from './prisma'

const WINDOW_MINUTES = 15
const MAX_PER_ACCOUNT = 10
// Mobile carriers put many people behind one address, so this one is generous
const MAX_PER_ADDRESS = 100

const hash = (value: string) => createHash('sha256').update(value).digest('hex')

/**
 * Counts a password attempt. `retryMinutes` is set when the caller must wait.
 * Attempts are counted per email + address, never per email alone: otherwise
 * anyone could lock somebody else out by typing wrong passwords for them.
 */
export async function countLoginAttempt(request: NextRequest, email: string) {
  // Vercel sets x-forwarded-for itself, clients cannot fake it there
  const address = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const account = hash(`${email.trim().toLowerCase()}|${address}`)
  const shared = hash(address)

  try {
    // One statement, so parallel attempts cannot slip past the count
    const rows = await prisma.$queryRaw<{ key: string; count: number; minutes: number }[]>`
      INSERT INTO "tbl_login_attempt" AS a ("key", "count", "resetAt")
      VALUES (${account}, 1, NOW() + ${WINDOW_MINUTES} * INTERVAL '1 minute'),
             (${shared}, 1, NOW() + ${WINDOW_MINUTES} * INTERVAL '1 minute')
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN a."resetAt" < NOW() THEN 1 ELSE a."count" + 1 END,
        "resetAt" = CASE WHEN a."resetAt" < NOW() THEN EXCLUDED."resetAt" ELSE a."resetAt" END
      RETURNING a."key", a."count", CEIL(EXTRACT(EPOCH FROM a."resetAt" - NOW()) / 60)::int AS minutes`
    const blocked = rows.filter((r) => r.count > (r.key === account ? MAX_PER_ACCOUNT : MAX_PER_ADDRESS))
    return {
      retryMinutes: blocked.length ? Math.max(1, ...blocked.map((r) => r.minutes)) : 0,
      /** A correct password forgets this account's failures and drops expired rows. */
      succeed: () =>
        prisma.$executeRaw`DELETE FROM "tbl_login_attempt" WHERE "key" = ${account} OR "resetAt" < NOW()`.catch(console.error),
    }
  } catch (e) {
    // Nobody may be locked out of their account because the counter is unavailable
    console.error('[login-limit]', e)
    return { retryMinutes: 0, succeed: async () => 0 }
  }
}
