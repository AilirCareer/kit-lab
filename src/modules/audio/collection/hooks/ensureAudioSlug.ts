import type { CollectionBeforeChangeHook } from 'payload'
import { toVideoSlug } from '../../../videos/lib/videoSlug'

export const ensureAudioSlug: CollectionBeforeChangeHook = async ({ data, operation }) => {
  if (!data) return data

  if (!data.slug || operation === 'create') {
    if (data.title) {
      data.slug = toVideoSlug(data.title)
    }
  }

  return data
}
