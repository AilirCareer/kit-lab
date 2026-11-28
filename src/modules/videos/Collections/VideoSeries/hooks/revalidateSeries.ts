import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export function revalidateSeriesSurfaces(slug?: string | null): void {
  try {
    revalidatePath('/')
    revalidatePath('/videos')
    revalidatePath('/video-series')
    revalidatePath('/', 'layout')
    revalidateTag('video-series-sitemap', 'max')
    if (slug) revalidatePath(`/video-series/${slug}`)
  } catch {
    // Ignored outside Next.js request context
  }
}

export const revalidateSeries: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    payload.logger.info(`Revalidating series at path: /video-series/${doc?.slug}`)
    revalidateSeriesSurfaces(doc?.slug)

    if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
      const oldPath = `/video-series/${previousDoc.slug}`
      payload.logger.info(`Revalidating old series at path: ${oldPath}`)
      try {
        revalidatePath(oldPath)
      } catch {
        // Ignored outside Next.js request context
      }
    }
  }

  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    payload.logger.info(`Revalidating series on delete at path: /video-series/${doc?.slug}`)
    revalidateSeriesSurfaces(doc?.slug)
  }
}

