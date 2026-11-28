import type { Category } from '@/payload-types'
import type { Payload } from 'payload'

import { getCategoryPath, pathToSlugSegments } from '../core/utilities/getCategoryPath'

/**
 * Resolve a category from nested URL slug segments (e.g. ['sport', 'football']).
 * Verifies the breadcrumb path matches so sibling slugs cannot collide incorrectly.
 */
export async function getCategoryByPath(
  payload: Payload,
  slugs: string[],
): Promise<Category | null> {
  const segments = slugs.map((s) => decodeURIComponent(s)).filter(Boolean)
  if (segments.length === 0) return null

  const leafSlug = segments[segments.length - 1]

  const result = await payload.find({
    collection: 'categories',
    depth: 1,
    limit: 10,
    pagination: false,
    where: {
      slug: {
        equals: leafSlug,
      },
    },
  })

  if (!result.docs.length) return null

  const expectedPath = `/categories/${segments.join('/')}`

  const matched =
    result.docs.find((doc) => getCategoryPath(doc) === expectedPath) ||
    (result.docs.length === 1 && segments.length === 1 ? result.docs[0] : null)

  return matched ?? null
}

export async function getCategoryChildren(
  payload: Payload,
  categoryId: number,
): Promise<Category[]> {
  const result = await payload.find({
    collection: 'categories',
    depth: 1,
    limit: 200,
    pagination: false,
    where: {
      parent: {
        equals: categoryId,
      },
    },
  })

  const preferredSlugOrder = ['pdros', 'pmo', 'des', 'pfp', 'mo', 'dros']

  const docs = [...result.docs]
  docs.sort((a, b) => {
    const idxA = preferredSlugOrder.indexOf(a.slug || '')
    const idxB = preferredSlugOrder.indexOf(b.slug || '')
    if (idxA !== -1 && idxB !== -1) return idxA - idxB
    if (idxA !== -1) return -1
    if (idxB !== -1) return 1
    return (a.title || '').localeCompare(b.title || '', 'ar')
  })

  return docs
}

export { getCategoryPath, pathToSlugSegments }
