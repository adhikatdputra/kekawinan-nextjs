import { cache } from 'react'
import { headers } from 'next/headers'
import { getPublicUndanganBySlug } from '@/lib/queries/undangan-public'
import { canViewUndangan } from '@/lib/undangan-private'

// Server-only. Called in Server Components (prefetchQuery + generateMetadata).
// Wrapped in React.cache so generateMetadata and the page component share a
// single call within the same request instead of resolving the data twice.
// Returns the same { success, data, message } shape as the API route so
// TanStack Query hydration is compatible with the client-side axios fetcher
// that uses select: (data) => data.data
export const fetchUndanganBySlug = cache(async (slug: string) => {
  try {
    return await getPublicUndanganBySlug(slug)
  } catch {
    return null
  }
})

// False when the invitation is private and this visitor may not open it. Check
// it before sending any invitation data to the browser. Cached for the same
// reason as above: generateMetadata and the page both ask.
export const canViewSlug = cache(async (slug: string, tamuId?: string) => {
  const result = await fetchUndanganBySlug(slug)
  return !result || canViewUndangan(result.data, tamuId, await headers())
})
