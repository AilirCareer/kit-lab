import type { Category } from '@/payload-types'
import { siteConfig } from '@/config/site.config'

type CategoryPathSource = Pick<Category, 'slug' | 'breadcrumbs'> & {
  id?: number
  title?: string | null
}

const GALLERY_CATEGORY_SLUGS = new Set(['pic', 'pics', 'photo', 'photos', 'gallery', 'galleries'])
const GALLERY_CATEGORY_TITLES = new Set(['صور', 'الصور', 'تغطيات مصورة', 'التغطيات المصورة'])
const AUDIO_CATEGORY_SLUGS = new Set(['sound', 'audio'])
const AUDIO_CATEGORY_TITLES = new Set(['صوتيات', 'الصوتيات'])
const VIDEO_CATEGORY_SLUGS = new Set([
  'video',
  'videos',
  'studio-video',
  'video-library',
  'visuals',
])
const VIDEO_CATEGORY_TITLES = new Set([
  'فيديو',
  'الفيديو',
  'مرئيات',
  'المرئيات',
  'المكتبة المرئية',
  'قسم الفيديو',
])
const BOOK_CATEGORY_SLUGS = new Set([
  'book',
  'books',
  'publications',
  'books-publications',
  'books-and-publications',
  'library',
])
const BOOK_CATEGORY_TITLES = new Set([
  'كتب',
  'الكتب',
  'كتب ومطبوعات',
  'كتب و مطبوعات',
  'الكتب والمطبوعات',
  'إصدارات',
  'الإصدارات',
  'الإصدارات والكتب',
  'المكتبة',
  'المكتبة الرقمية',
  'دار نشر ومطبوعات',
])

function matchesCategory(
  category: CategoryPathSource,
  slugs: Set<string>,
  titles: Set<string>,
): boolean {
  const slug = category.slug?.trim().toLowerCase()
  if (slug && slugs.has(slug)) return true
  const title = category.title?.trim()
  return Boolean(title && titles.has(title))
}

/**
 * Build the canonical frontend path for a category using nested-docs breadcrumbs.
 * Example: breadcrumbs url `/sport/football` → `/categories/sport/football`
 */
export function getCategoryPath(category: CategoryPathSource | null | undefined): string {
  if (!category) return '/'

  if (
    siteConfig.features.modules.microPosts &&
    (category.slug === 'tweets' || category.slug === 'tweet')
  ) {
    return '/tweets'
  }

  if (
    siteConfig.features.modules.galleries &&
    matchesCategory(category, GALLERY_CATEGORY_SLUGS, GALLERY_CATEGORY_TITLES)
  ) {
    return '/galleries'
  }

  if (
    siteConfig.features.modules.audio &&
    matchesCategory(category, AUDIO_CATEGORY_SLUGS, AUDIO_CATEGORY_TITLES)
  ) {
    return '/audio'
  }

  if (
    siteConfig.features.modules.videos &&
    matchesCategory(category, VIDEO_CATEGORY_SLUGS, VIDEO_CATEGORY_TITLES)
  ) {
    return '/videos'
  }

  if (
    siteConfig.features.modules.books &&
    matchesCategory(category, BOOK_CATEGORY_SLUGS, BOOK_CATEGORY_TITLES)
  ) {
    return '/books'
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
