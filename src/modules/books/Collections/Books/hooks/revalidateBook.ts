import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Book } from '@/payload-types'

export function revalidateBookSurfaces(slug?: string | null): void {
  try {
    revalidatePath('/')
    revalidatePath('/books')
    revalidatePath('/', 'layout')
    revalidateTag('books-sitemap', 'max')
    if (slug) revalidatePath(`/books/${slug}`)
  } catch {
    // Ignored outside Next.js request context
  }
}

export const revalidateBook: CollectionAfterChangeHook<Book> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating book at path: /books/${doc.slug}`)
    revalidateBookSurfaces(doc.slug)

    if (previousDoc?.slug && previousDoc.slug !== doc.slug) {
      const oldPath = `/books/${previousDoc.slug}`
      payload.logger.info(`Revalidating old book at path: ${oldPath}`)
      try {
        revalidatePath(oldPath)
      } catch {
        // Ignored outside Next.js request context
      }
    }
  }

  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Book> = ({
  doc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating book on delete at path: /books/${doc?.slug}`)

    revalidateBookSurfaces(doc?.slug)
  }

  return doc
}
