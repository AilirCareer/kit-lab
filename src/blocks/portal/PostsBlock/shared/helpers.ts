import type { Category, Media, Post } from '@/payload-types'
import { tLabel } from '@/core/i18n'
import type { DateStyle, ExcerptLines, GridColumns } from './types'

export const getPostImage = (post: Post): Media | null => {
  if (post.heroImage && typeof post.heroImage === 'object') return post.heroImage as Media
  if (post.meta?.image && typeof post.meta.image === 'object') return post.meta.image as Media
  return null
}

export const getPostCategories = (post: Post): Category[] => {
  if (!post.categories || !Array.isArray(post.categories)) return []
  return post.categories.filter((cat): cat is Category => typeof cat === 'object')
}

export const getCategoryTitles = (post: Post): string[] => {
  const cats = getPostCategories(post)
  return cats.map((cat) => cat.title).filter(Boolean) as string[]
}

export const getAuthorName = (
  post: Post,
  fallback = tLabel('Editorial Team', 'فريق التحرير'),
): string => {
  if (post.populatedAuthors && post.populatedAuthors.length > 0) {
    return post.populatedAuthors[0]?.name || fallback
  }
  return fallback
}

export const getAuthorInitial = (name: string): string => {
  if (!name) return tLabel('E', 'ف')
  const trimmed = name.trim()
  return trimmed.charAt(0).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-muted text-foreground border-border',
  'bg-secondary text-secondary-foreground border-border',
  'bg-accent text-accent-foreground border-border',
  'bg-primary/10 text-primary border-border',
]

export const getAvatarColorClass = (name: string): string => {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length
  return AVATAR_COLORS[index]
}

export const formatDate = (dateStr?: string | null, style: DateStyle = 'long'): string | null => {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return null
    const locale = tLabel('en-US', 'ar-EG')
    if (style === 'short') {
      return d.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      })
    }
    return d.toLocaleDateString(locale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return null
  }
}

export const estimateReadTime = (post: Post): string => {
  let textLength = 0
  if (post.meta?.description) {
    textLength += post.meta.description.length
  }
  if (post.title) {
    textLength += post.title.length
  }
  // If Lexical content exists, approximate extra length
  if (post.content && typeof post.content === 'object' && 'root' in post.content) {
    textLength += JSON.stringify(post.content).length / 5
  }

  const estimatedWords = Math.max(120, Math.round(textLength * 1.5))
  const minutes = Math.max(1, Math.ceil(estimatedWords / 180))
  return tLabel(`${minutes} min read`, `${minutes} دقيقة قراءة`)
}

export const excerptClampClass = (lines?: ExcerptLines | null): string => {
  if (lines === '1') return 'line-clamp-1'
  if (lines === '3') return 'line-clamp-3'
  return 'line-clamp-2'
}

export const gridColumnsClass = (columns?: GridColumns | null): string => {
  if (columns === '2') return 'grid-cols-1 md:grid-cols-2'
  if (columns === '4') return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
  return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
}

export const formatArabicIndex = (n: number): string =>
  n.toLocaleString(tLabel('en-US', 'ar-EG'), { minimumIntegerDigits: 2 })
