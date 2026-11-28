import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Payload } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Category, Post } from '../../../payload-types'
import { getCategoryPath } from '../../../core/utilities/getCategoryPath'

async function revalidateRelatedCategories(
  payload: Payload,
  categories: Post['categories'] | undefined,
) {
  if (!categories?.length) return

  const ids: number[] = []

  for (const category of categories) {
    if (typeof category === 'object' && category) {
      revalidatePath(getCategoryPath(category as Category))
    } else if (typeof category === 'number') {
      ids.push(category)
    }
  }

  if (!ids.length) return

  const result = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: ids.length,
    pagination: false,
    where: {
      id: {
        in: ids,
      },
    },
    select: {
      slug: true,
      breadcrumbs: true,
    },
  })

  for (const doc of result.docs) {
    revalidatePath(getCategoryPath(doc))
  }
}

export const revalidatePost: CollectionAfterChangeHook<Post> = async ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    try {
      if (doc._status === 'published') {
        const path = `/posts/${doc.slug}`

        payload.logger.info(`Revalidating post at path: ${path}`)

        revalidatePath(path)
        revalidateTag('posts-sitemap', 'max')
        revalidateTag('categories', 'max')
        await revalidateRelatedCategories(payload, doc.categories)
      }

      // If the post was previously published, we need to revalidate the old path
      if (previousDoc._status === 'published' && doc._status !== 'published') {
        const oldPath = `/posts/${previousDoc.slug}`

        payload.logger.info(`Revalidating old post at path: ${oldPath}`)

        revalidatePath(oldPath)
        revalidateTag('posts-sitemap', 'max')
        revalidateTag('categories', 'max')
        await revalidateRelatedCategories(payload, previousDoc.categories)
      }

      // Category membership may have changed while remaining published
      if (doc._status === 'published' && previousDoc._status === 'published') {
        await revalidateRelatedCategories(payload, previousDoc.categories)
      }
    } catch {
      // Ignored outside Next.js request context
    }
  }
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Post> = async ({
  doc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    try {
      const path = `/posts/${doc?.slug}`

      revalidatePath(path)
      revalidateTag('posts-sitemap', 'max')
      revalidateTag('categories', 'max')
      await revalidateRelatedCategories(payload, doc?.categories)
    } catch {
      // Ignored outside Next.js request context
    }
  }

  return doc
}

