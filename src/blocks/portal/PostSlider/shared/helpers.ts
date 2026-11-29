import type { Post } from '@/payload-types'
import { tLabel } from '@/core/i18n'
import type { DateStyle, ExcerptLines } from './types'

export const getPostImage = (post: Post) => {
  if (post.heroImage && typeof post.heroImage === 'object') return post.heroImage
  if (post.meta?.image && typeof post.meta.image === 'object') return post.meta.image
  return null
}

export const formatDate = (dateStr?: string | null, style: DateStyle = 'long') => {
  if (!dateStr) return null
  const locale = tLabel('en-US', 'ar')
  if (style === 'short') {
    return new Date(dateStr).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })
  }
  return new Date(dateStr).toLocaleDateString(locale, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export const getCategoryTitles = (post: Post) => {
  if (!post.categories || !Array.isArray(post.categories)) return []
  return post.categories
    .map((cat) => (typeof cat === 'object' ? cat.title : null))
    .filter(Boolean) as string[]
}

export const getAuthorName = (post: Post, fallback?: string) => {
  const defaultFallback = fallback || tLabel('Editorial Team', 'فريق التحرير')
  if (post.populatedAuthors && post.populatedAuthors.length > 0) {
    return post.populatedAuthors[0]?.name || defaultFallback
  }
  return defaultFallback
}

export const formatIndex = (n: number) =>
  n.toLocaleString(tLabel('en-US', 'ar-EG'), { minimumIntegerDigits: 2 })

export const excerptClampClass = (lines?: ExcerptLines | null) => {
  if (lines === '1') return 'line-clamp-1'
  if (lines === '3') return 'line-clamp-3'
  return 'line-clamp-2'
}

export const titleSizeClass = (size?: string | null) => {
  if (size === 'sm') return 'text-2xl sm:text-3xl'
  if (size === 'md') return 'text-3xl sm:text-3xl'
  return 'text-3xl sm:text-4xl'
}
