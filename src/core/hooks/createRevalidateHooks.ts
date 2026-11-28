import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, TypeWithID } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export interface RevalidateHooksOptions {
  /** Collection route prefix without trailing slash, e.g. '/videos', '/audio', '/books'. */
  pathPrefix: string
  /** Optional archive index route, e.g. '/videos' (defaults to pathPrefix). */
  listPath?: string
  /** Optional Next.js cache tag to revalidate, e.g. 'videos-sitemap'. */
  sitemapTag?: string
  /** Optional doc field used as URL segment (defaults to 'slug'). */
  slugField?: string
  /** If true, always revalidate regardless of `_status` (for non-draft collections like Books). */
  alwaysPublished?: boolean
}

export function createRevalidateHooks<T extends TypeWithID = any>(
  options: RevalidateHooksOptions,
): {
  afterChange: CollectionAfterChangeHook<T>[]
  afterDelete: CollectionAfterDeleteHook<T>[]
} {
  const { pathPrefix, listPath = pathPrefix, sitemapTag, slugField = 'slug', alwaysPublished = false } =
    options

  const revalidateDocPath = (doc: any, payload: any) => {
    try {
      const slug = doc?.[slugField]
      if (slug && typeof slug === 'string') {
        const targetPath = `${pathPrefix}/${slug}`.replace(/\/{2,}/g, '/')
        payload.logger.info(`Revalidating path: ${targetPath}`)
        revalidatePath(targetPath)
      }
      if (listPath) revalidatePath(listPath)
      if (sitemapTag) revalidateTag(sitemapTag, 'max')
    } catch {
      // Ignored outside Next.js request context (e.g. CLI seeds, tests)
    }
  }

  const afterChange: CollectionAfterChangeHook<T> = ({
    doc,
    previousDoc,
    req: { payload, context },
  }) => {
    if (context?.disableRevalidate) return doc

    const d = doc as any
    const prev = previousDoc as any

    if (alwaysPublished || d?._status === 'published') {
      revalidateDocPath(d, payload)
    }

    if (!alwaysPublished && prev?._status === 'published' && d?._status !== 'published') {
      revalidateDocPath(prev, payload)
    }

    return doc
  }

  const afterDelete: CollectionAfterDeleteHook<T> = ({ doc, req: { context } }) => {
    if (context?.disableRevalidate) return doc

    try {
      const d = doc as any
      const slug = d?.[slugField]
      if (slug && typeof slug === 'string') {
        revalidatePath(`${pathPrefix}/${slug}`.replace(/\/{2,}/g, '/'))
      }
      if (listPath) revalidatePath(listPath)
      if (sitemapTag) revalidateTag(sitemapTag, 'max')
    } catch {
      // Ignored outside Next.js request context
    }

    return doc
  }

  return {
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  }
}
