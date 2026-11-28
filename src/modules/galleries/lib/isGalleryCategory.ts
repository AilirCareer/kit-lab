import type { Category } from '@/payload-types'

type GalleryCategoryInput =
  | {
      id?: number | null
      slug?: string | null
      title?: string | null
    }
  | null
  | undefined

const GALLERY_SLUGS = new Set(['pic', 'pics', 'photo', 'photos', 'gallery', 'galleries'])
const GALLERY_TITLES = new Set(['صور', 'الصور', 'تغطيات مصورة', 'التغطيات المصورة'])

/** صور / التغطيات المصورة category — the archive UI lives at `/galleries`, not the generic category layout. */
export function isGalleryCategory(category: GalleryCategoryInput): boolean {
  if (!category) return false
  const slug = category.slug?.trim().toLowerCase()
  if (slug && GALLERY_SLUGS.has(slug)) return true
  const title = category.title?.trim()
  return Boolean(title && GALLERY_TITLES.has(title))
}

export function galleryArchiveHref(page = 1): string {
  return page > 1 ? `/galleries/page/${page}` : '/galleries'
}
