import type { CollectionAfterReadHook, CollectionBeforeChangeHook } from 'payload'

import { sanitizeText } from '@/core/search/sanitizeText'

export const sanitizeMetaDescriptionBeforeChange: CollectionBeforeChangeHook = ({ data }) => {
  if (data?.meta && typeof data.meta.description === 'string') {
    data.meta.description = sanitizeText(data.meta.description)
  }
  return data
}

export const sanitizeMetaDescriptionAfterRead: CollectionAfterReadHook = ({ doc }) => {
  if (doc?.meta && typeof doc.meta.description === 'string') {
    doc.meta.description = sanitizeText(doc.meta.description)
  }
  return doc
}
