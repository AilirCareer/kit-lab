import type { Category, Post } from '@/payload-types'
import type { CardPostData } from '@/components/Card'

/**
 * Checks if a given text is predominantly in English (Latin alphabet) vs Arabic.
 */
export function isEnglishText(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false
  const trimmed = text.trim()
  if (!trimmed) return false

  const arabicChars = (trimmed.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length
  const latinChars = (trimmed.match(/[a-zA-Z]/g) || []).length

  if (latinChars >= 3 && latinChars > arabicChars) return true
  if (arabicChars === 0 && latinChars > 0) return true

  return false
}

/**
 * Checks if a category is the English category or an English subcategory.
 */
export function isEnglishCategory(
  category?: Category | { slug?: string | null; title?: string | null; breadcrumbs?: any[]; parent?: any } | null | string,
): boolean {
  if (!category) return false

  if (typeof category === 'string') {
    const s = category.toLowerCase().trim()
    return s === 'english' || s === 'en' || s.startsWith('en-')
  }

  const slug = (category.slug || '').toLowerCase().trim()
  if (slug === 'english' || slug === 'en' || slug.startsWith('en-')) return true

  const title = (category.title || '').toLowerCase().trim()
  if (title === 'english' || title === 'en') return true

  if (category.breadcrumbs && Array.isArray(category.breadcrumbs)) {
    const inBreadcrumbs = category.breadcrumbs.some((b) => {
      const bUrl = (b?.url || '').toLowerCase()
      const bLabel = (b?.label || '').toLowerCase()
      return bUrl.includes('/english') || bUrl.includes('/en') || bLabel === 'english'
    })
    if (inBreadcrumbs) return true
  }

  if (category.parent) {
    if (typeof category.parent === 'object') {
      if (isEnglishCategory(category.parent as Category)) return true
    }
  }

  return isEnglishText(category.title)
}

/**
 * Checks if a post is an English post by evaluating its categories, title, and slug.
 */
export function isEnglishPost(
  post?: Post | CardPostData | { title?: string | null; slug?: string | null; categories?: any[] } | null,
): boolean {
  if (!post) return false

  // 1. Check categories
  if (post.categories && Array.isArray(post.categories) && post.categories.length > 0) {
    for (const cat of post.categories) {
      if (typeof cat === 'object' && cat !== null) {
        if (isEnglishCategory(cat)) return true
      } else if (typeof cat === 'string' || typeof cat === 'number') {
        if (String(cat).toLowerCase() === 'english') return true
      }
    }
  }

  // 2. Check title
  if (post.title && isEnglishText(post.title)) {
    return true
  }

  // 3. Check slug prefix
  if (post.slug && (post.slug.startsWith('en-') || post.slug.includes('english'))) {
    return true
  }

  return false
}
