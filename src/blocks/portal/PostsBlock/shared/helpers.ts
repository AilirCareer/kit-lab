import type { Category, Media, Post } from '@/payload-types'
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

export const getAuthorName = (post: Post, fallback = 'فريق التحرير'): string => {
  if (post.populatedAuthors && post.populatedAuthors.length > 0) {
    return post.populatedAuthors[0]?.name || fallback
  }
  return fallback
}

export const getAuthorInitial = (name: string): string => {
  if (!name) return 'ف'
  const trimmed = name.trim()
  return trimmed.charAt(0).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-indigo-500/15 text-indigo-600 border-indigo-500/30 dark:text-indigo-400',
  'bg-emerald-500/15 text-emerald-600 border-emerald-500/30 dark:text-emerald-400',
  'bg-amber-500/15 text-amber-600 border-amber-500/30 dark:text-amber-400',
  'bg-purple-500/15 text-purple-600 border-purple-500/30 dark:text-purple-400',
  'bg-rose-500/15 text-rose-600 border-rose-500/30 dark:text-rose-400',
  'bg-sky-500/15 text-sky-600 border-sky-500/30 dark:text-sky-400',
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
    if (style === 'short') {
      return d.toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      })
    }
    return d.toLocaleDateString('ar-EG', {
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
  return `${minutes} دقيقة قراءة`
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
  n.toLocaleString('ar-EG', { minimumIntegerDigits: 2 })
