import type { CollectionBeforeChangeHook } from 'payload'
import { toVideoSeriesSlug } from '../../../lib/videoSlug'

export const ensureSeriesSlug: CollectionBeforeChangeHook = async ({ data, operation }) => {
  if (!data) return data

  if (!data.slug || operation === 'create') {
    if (data.title) {
      data.slug = toVideoSeriesSlug(data.title)
    }
  }

  return data
}

