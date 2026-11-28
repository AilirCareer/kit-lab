import type { Category } from '@/payload-types'
import { galleryArchiveHref, isGalleryCategory } from '../../modules/galleries/lib/isGalleryCategory'

type CategoryPathSource = Pick<Category, 'slug' | 'breadcrumbs'> & {
  id?: number
  title?: string | null
}

/**
 * Build the canonical frontend path for a category using nested-docs breadcrumbs.
 * Example: breadcrumbs url `/sport/football` → `/categories/sport/football`
 */
export function getCategoryPath(category: CategoryPathSource | null | undefined): string {
  if (!category) return '/'

  if (category.slug === 'tweets' || category.slug === 'tweet') {
    return '/tweets'
  }

  if (isGalleryCategory(category)) {
    return galleryArchiveHref()
  }

  const breadcrumbUrl = category.breadcrumbs?.length
    ? category.breadcrumbs[category.breadcrumbs.length - 1]?.url
    : null

  if (breadcrumbUrl) {
    const normalized = breadcrumbUrl.startsWith('/') ? breadcrumbUrl : `/${breadcrumbUrl}`
    return `/categories${normalized}`
  }

  if (category.slug) {
    return `/categories/${category.slug}`
  }

  if (category.id != null) {
    return `/categories/${category.id}`
  }

  return '/'
}

/**
 * Convert a category path like `/categories/sport/football` or breadcrumb `/sport/football`
 * into slug segments.
 */
export function pathToSlugSegments(path: string): string[] {
  return path
    .replace(/^\/categories/, '')
    .split('/')
    .map((segment) => decodeURIComponent(segment))
    .filter(Boolean)
}
