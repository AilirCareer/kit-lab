import type { CollectionBeforeChangeHook } from 'payload'
import { toArabicSlug } from '../../../../core/utilities/postPath'

function toGallerySlug(title: string): string {
  const slug = toArabicSlug(title)
  return !slug || slug === 'مقال' ? 'تغطية' : slug
}

export const ensureGallerySlug: CollectionBeforeChangeHook = async ({ data, operation }) => {
  if (!data) return data

  if (!data.slug || operation === 'create') {
    if (data.title) {
      data.slug = toGallerySlug(data.title)
    }
  }

  return data
}

export const syncGalleryPhotoCount: CollectionBeforeChangeHook = async ({ data }) => {
  if (!data) return data

  if (Array.isArray(data.photos)) {
    data.photoCount = data.photos.length
  }

  return data
}
