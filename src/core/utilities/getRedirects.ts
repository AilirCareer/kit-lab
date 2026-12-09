import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { unstable_cache } from 'next/cache'
import type { Redirect } from '@/payload-types'
import { findInBatches } from '@/core/search/d1SafeQuery'

export async function getRedirects(depth = 1): Promise<Redirect[]> {
  const payload = await getPayload({ config: configPromise })

  return findInBatches<Redirect>(payload, {
    collection: 'redirects',
    depth,
    maxDocs: 2000,
  })
}

/**
 * Returns a unstable_cache function mapped with the cache tag for 'redirects'.
 *
 * Cache all redirects together to avoid multiple fetches.
 */
export const getCachedRedirects = () =>
  unstable_cache(async () => getRedirects(), ['redirects'], {
    tags: ['redirects'],
  })
