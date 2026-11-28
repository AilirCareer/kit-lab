import type { CollectionBeforeChangeHook } from 'payload'

import type { Book } from '@/payload-types'
import { isMachineBookSlug, toBookTitleSlug } from '../../../lib/bookSlug'

function withSuffix(base: string, attempt: number): string {
  if (attempt <= 1) return base
  return `${base}-${attempt}`
}

export const ensureBookSlug: CollectionBeforeChangeHook<Book> = async ({
  data,
  originalDoc,
  req,
}) => {
  if (!data) return data

  const title = (typeof data.title === 'string' && data.title.trim()) || originalDoc?.title
  if (!title) return data

  const generateSlug =
    data.generateSlug !== undefined ? data.generateSlug !== false : originalDoc?.generateSlug !== false

  const incoming = typeof data.slug === 'string' ? data.slug.trim() : ''
  const previous = originalDoc?.slug?.trim() || ''
  const current = incoming || previous

  const base =
    !generateSlug && current && !isMachineBookSlug(current) ? current : toBookTitleSlug(title)

  let attempt = 1
  let candidate = base

  while (attempt < 50) {
    const existing = await req.payload.find({
      collection: 'books',
      depth: 0,
      limit: 1,
      pagination: false,
      overrideAccess: true,
      where: {
        and: [
          { slug: { equals: candidate } },
          ...(originalDoc?.id != null ? [{ id: { not_equals: originalDoc.id } }] : []),
        ],
      },
    })

    if (!existing.docs.length) break
    attempt += 1
    candidate = withSuffix(base, attempt)
  }

  data.slug = candidate
  return data
}
