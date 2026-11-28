import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export function revalidateGallerySurfaces(slug?: string | null): void {
  try {
    revalidatePath('/')
    revalidatePath('/galleries')
    revalidatePath('/', 'layout')
    revalidateTag('galleries-sitemap', 'max')
    if (slug) revalidatePath(`/galleries/${slug}`)
  } catch {
    // Ignored outside Next.js request context
  }
}

export const revalidateGallery: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    const isPublished = doc?._status === 'published'
    const wasPublished = previousDoc?._status === 'published'

    if (isPublished || wasPublished) {
      payload.logger.info(`Revalidating gallery at path: /galleries/${doc?.slug}`)
      revalidateGallerySurfaces(doc?.slug)

      if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
        const oldPath = `/galleries/${previousDoc.slug}`
        payload.logger.info(`Revalidating old gallery at path: ${oldPath}`)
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

export const revalidateGalleryDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    if (doc?._status === 'published') {
      payload.logger.info(`Revalidating gallery on delete at path: /galleries/${doc?.slug}`)
      revalidateGallerySurfaces(doc?.slug)
    }
  }
}
