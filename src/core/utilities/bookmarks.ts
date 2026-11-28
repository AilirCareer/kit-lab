'use client'

export type BookmarkedArticle = {
  slug: string
  title: string
  url: string
  savedAt: string
}

const STORAGE_KEY = 'ailir_bookmarked_articles'

/**
 * Get all bookmarked articles from localStorage.
 */
export function getStoredBookmarks(): BookmarkedArticle[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.warn('Failed to load bookmarks from localStorage:', err)
    return []
  }
}

/**
 * Check if a specific slug is bookmarked.
 */
export function isArticleBookmarked(slug: string): boolean {
  if (!slug || typeof window === 'undefined') return false
  const bookmarks = getStoredBookmarks()
  return bookmarks.some((item) => item.slug === slug)
}

/**
 * Toggle bookmark for an article and return new status (true if added, false if removed).
 */
export function toggleArticleBookmark(article: {
  slug: string
  title: string
  url?: string
}): boolean {
  if (!article.slug || typeof window === 'undefined') return false

  try {
    const current = getStoredBookmarks()
    const index = current.findIndex((item) => item.slug === article.slug)

    let updated: BookmarkedArticle[]
    let isNowBookmarked = false

    if (index >= 0) {
      // Remove
      updated = current.filter((item) => item.slug !== article.slug)
      isNowBookmarked = false
    } else {
      // Add
      const newItem: BookmarkedArticle = {
        slug: article.slug,
        title: article.title,
        url: article.url || `/posts/${article.slug}`,
        savedAt: new Date().toISOString(),
      }
      updated = [newItem, ...current]
      isNowBookmarked = true
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))

    // Notify other components or tabs
    window.dispatchEvent(
      new CustomEvent('bookmarks-changed', {
        detail: { slug: article.slug, isBookmarked: isNowBookmarked, bookmarks: updated },
      }),
    )

    return isNowBookmarked
  } catch (err) {
    console.warn('Failed to toggle bookmark:', err)
    return false
  }
}
