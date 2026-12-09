import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, FieldHook, Where } from 'payload'

import type { Post } from '@/payload-types'
import { buildPostPathSlug, postDateSegments } from '../utilities/postPath'

function nextUniqueSlug(base: string, attempt: number): string {
  if (attempt <= 1) return base
  return `${base}-${attempt}`
}

async function reserveUniquePostSlug({
  originalDoc,
  req,
  slug,
}: {
  originalDoc?: { id?: number | string | null } | null
  req: Parameters<FieldHook>[0]['req']
  slug: string
}): Promise<string> {
  let attempt = 1
  let candidate = slug

  while (attempt < 50) {
    const and: Where[] = [{ slug: { equals: candidate } }]
    if (originalDoc?.id != null) and.push({ id: { not_equals: originalDoc.id } })
    const where: Where = { and }
    const existing = await req.payload.find({
      collection: 'posts',
      depth: 0,
      limit: 1,
      pagination: false,
      overrideAccess: true,
      where,
    })

    if (!existing.docs.length) break
    attempt += 1
    candidate = nextUniqueSlug(slug, attempt)
  }

  return candidate
}

export const uniquifyPostSlugField: FieldHook = async ({ data, originalDoc, req, value }) => {
  const id = originalDoc?.id ?? (data as { id?: number | string } | undefined)?.id
  const publishedAt =
    (data as { publishedAt?: string | Date | null } | undefined)?.publishedAt ??
    (originalDoc as { publishedAt?: string | Date | null } | undefined)?.publishedAt

  if (id != null) {
    const next = buildPostPathSlug(id, publishedAt)
    if (data) (data as { slug?: string }).slug = next
    return next
  }

  const current =
    data && typeof (data as { slug?: string }).slug === 'string' && (data as { slug?: string }).slug
      ? (data as { slug: string }).slug
      : typeof value === 'string'
        ? value
        : ''
  if (!current || !data) return value

  const unique = await reserveUniquePostSlug({ originalDoc, req, slug: current })
  ;(data as { slug?: string }).slug = unique
  return unique
}

function rememberLegacySlug(
  record: Partial<Post> & { legacySlug?: string | null },
  previousSlug: string | null | undefined,
  nextSlug: string,
) {
  if (!previousSlug || previousSlug === nextSlug || record.legacySlug) return
  record.legacySlug = previousSlug
}

export const ensurePostPathSlug: CollectionBeforeChangeHook<Post> = async ({
  data,
  originalDoc,
  req,
  operation,
}) => {
  if (!data) return data
  if (req.context?.skipPostPathNormalize) return data

  const record = data as Partial<Post> & { legacySlug?: string | null }
  const id = originalDoc?.id ?? (data as { id?: number | string }).id
  const publishedAt =
    (data.publishedAt as string | Date | null | undefined) ??
    originalDoc?.publishedAt ??
    originalDoc?.createdAt

  // On create the DB id is not available yet — afterChange sets the final slug.
  if (id == null) {
    if (operation === 'create') {
      const [year, month, day] = postDateSegments(publishedAt)
      data.slug = `${year}/${month}/${day}/pending-${crypto.randomUUID().slice(0, 8)}`
    }
    return data
  }

  const next = buildPostPathSlug(id, publishedAt)
  const previousSlug = originalDoc?.slug || (typeof data.slug === 'string' ? data.slug : undefined)
  rememberLegacySlug(record, previousSlug, next)
  data.slug = next

  return data
}

/**
 * After create (and whenever slug is still non-canonical), force YYYY/MM/DD/{id}.
 * Old slug is kept in legacySlug so previous URLs keep resolving.
 */
export const ensurePostNumericPathAfterChange: CollectionAfterChangeHook<Post> = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (req.context?.skipPostPathNormalize) return doc

  const date = doc.publishedAt || doc.createdAt
  const next = buildPostPathSlug(doc.id, date)
  if (doc.slug === next) return doc

  const docWithLegacy = doc as Post & { legacySlug?: string | null }
  const previousSlug = previousDoc?.slug || doc.slug
  const legacySlug =
    !docWithLegacy.legacySlug && previousSlug && previousSlug !== next
      ? previousSlug
      : docWithLegacy.legacySlug

  try {
    const updated = await req.payload.update({
      collection: 'posts',
      id: doc.id,
      data: {
        slug: next,
        ...(legacySlug && legacySlug !== docWithLegacy.legacySlug ? { legacySlug } : {}),
      } as any,
      depth: 0,
      overrideAccess: true,
      context: {
        ...req.context,
        skipPostPathNormalize: true,
        disableRevalidate: true,
      },
      req,
    })

    // If legacySlug was already taken, register a redirect for the previous path.
    if (
      previousSlug &&
      previousSlug !== next &&
      docWithLegacy.legacySlug &&
      docWithLegacy.legacySlug !== previousSlug
    ) {
      const from = `/posts/${previousSlug}`
      const existing = await req.payload.find({
        collection: 'redirects',
        depth: 0,
        limit: 1,
        pagination: false,
        overrideAccess: true,
        where: { from: { equals: from } },
      })
      if (!existing.docs.length) {
        await req.payload.create({
          collection: 'redirects',
          data: {
            from,
            to: {
              type: 'custom',
              url: `/posts/${next}`,
            },
          },
          overrideAccess: true,
          req,
          context: { ...req.context, disableRevalidate: true },
        })
      }
    }

    return updated
  } catch (err) {
    req.payload.logger.error(
      `Failed to normalize post path slug for #${doc.id}: ${err instanceof Error ? err.message : err}`,
    )
    return doc
  }
}
