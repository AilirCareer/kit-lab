import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export function revalidateAudioSurfaces(slug?: string | null): void {
  try {
    revalidatePath('/')
    revalidatePath('/audio')
    revalidatePath('/', 'layout')
    revalidateTag('audio-sitemap', 'max')
    if (slug) revalidatePath(`/audio/${slug}`)
  } catch {
    // Ignored outside Next.js request context
  }
}

export const revalidateAudio: CollectionAfterChangeHook = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    const isPublished = doc?._status === 'published'
    const wasPublished = previousDoc?._status === 'published'

    // Only revalidate public cache if currently published or unpublishing
    if (isPublished || wasPublished) {
      payload.logger.info(`Revalidating audio at path: /audio/${doc?.slug}`)
      revalidateAudioSurfaces(doc?.slug)

      if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
        const oldPath = `/audio/${previousDoc.slug}`
        payload.logger.info(`Revalidating old audio at path: ${oldPath}`)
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

export const revalidateAudioDelete: CollectionAfterDeleteHook = ({
  doc,
  req: { payload, context },
}) => {
  if (!context?.disableRevalidate) {
    if (doc?._status === 'published') {
      payload.logger.info(`Revalidating audio on delete at path: /audio/${doc?.slug}`)
      revalidateAudioSurfaces(doc?.slug)
    }
  }
}
