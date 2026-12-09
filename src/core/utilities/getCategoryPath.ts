import type { Category } from '@/payload-types'
import { siteConfig } from '@/config/site.config'

type CategoryPathSource = Pick<Category, 'slug' | 'breadcrumbs'> & {
  id?: number
  title?: string | null
}

const GALLERY_CATEGORY_SLUGS = new Set(['pic', 'pics', 'photo', 'photos', 'gallery', 'galleries'])
const GALLERY_CATEGORY_TITLES = new Set(['صور', 'الصور', 'تغطيات مصورة', 'التغطيات المصورة'])

/**
 * Build the canonical frontend path for a category using nested-docs breadcrumbs.
 * Example: breadcrumbs url `/sport/football` → `/categories/sport/football`
 */
export function getCategoryPath(category: CategoryPathSource | null | undefined): string {
  if (!category) return '/'

  if (siteConfig.features.modules.microPosts && (category.slug === 'tweets' || category.slug === 'tweet')) {
    return '/tweets'
  }

  if (siteConfig.features.modules.galleries) {
    const slug = category.slug?.trim().toLowerCase()
    const title = category.title?.trim()
    if ((slug && GALLERY_CATEGORY_SLUGS.has(slug)) || (title && GALLERY_CATEGORY_TITLES.has(title))) {
      return '/galleries'
    }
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
