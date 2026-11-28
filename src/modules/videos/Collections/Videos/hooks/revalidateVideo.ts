import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export function revalidateVideoSurfaces(slug?: string | null): void {
  try {
    revalidatePath('/')
    revalidatePath('/videos')
    revalidatePath('/', 'layout')
    revalidateTag('videos-sitemap', 'max')
    if (slug) revalidatePath(`/videos/${slug}`)
  } catch {
    // Ignored outside Next.js request context
  }
}

export const revalidateVideo: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    const isPublished = doc?._status === 'published'
    const wasPublished = previousDoc?._status === 'published'

    // Only revalidate public cache if currently published or unpublishing
    if (isPublished || wasPublished) {
      payload.logger.info(`Revalidating video at path: /videos/${doc?.slug}`)
      revalidateVideoSurfaces(doc?.slug)

      if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
        const oldPath = `/videos/${previousDoc.slug}`
        payload.logger.info(`Revalidating old video at path: ${oldPath}`)
        try {
          revalidatePath(oldPath)
        } catch {
          // Ignored outside Next.js request context
        }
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
    if (doc?._status === 'published') {
      payload.logger.info(`Revalidating video on delete at path: /videos/${doc?.slug}`)
      revalidateVideoSurfaces(doc?.slug)
    }
  }
}

