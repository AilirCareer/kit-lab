import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import type { Category } from '../../../payload-types'
import { getCategoryPath } from '../../../core/utilities/getCategoryPath'

export const revalidateCategory: CollectionAfterChangeHook<Category> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (context.disableRevalidate) return doc

  try {
    const path = getCategoryPath(doc)
    payload.logger.info(`Revalidating category at path: ${path}`)
    revalidatePath(path)
    revalidateTag('categories', 'max')
    revalidateTag('global_header', 'max')

    if (previousDoc) {
      const previousPath = getCategoryPath(previousDoc)
      if (previousPath !== path) {
        payload.logger.info(`Revalidating previous category path: ${previousPath}`)
        revalidatePath(previousPath)
      }
    }
  } catch {
    // Ignore when running outside Next.js request context
  }

  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Category> = ({
  doc,
  req: { context },
}) => {
  if (!context.disableRevalidate && doc) {
    const path = getCategoryPath(doc)
    revalidatePath(path)
    revalidateTag('categories', 'max')
    revalidateTag('global_header', 'max')
  }

  return doc
}
