/**
 * Helpers for post path formatting.
 * Supports both 'title-slug' (standard) and 'date-id' (/posts/YYYY/MM/DD/{id}).
 */
import { siteConfig } from '@/config/site.config'

export type PostPathSource = {
  id?: number | string | null
  slug?: string | null
  title?: string | null
  publishedAt?: string | Date | null
  createdAt?: string | Date | null
}

/** Canonical date-ID format: YYYY/MM/DD/{numericId} */
export function isPostPathSlug(slug: string | null | undefined): boolean {
  return Boolean(slug && /^\d{4}\/\d{2}\/\d{2}\/\d+$/.test(slug))
}

/** Legacy date+title paths */
export function isLegacyTitlePathSlug(slug: string | null | undefined): boolean {
  return Boolean(slug && /^\d{4}\/\d{2}\/\d{2}\//.test(slug) && !isPostPathSlug(slug))
}

export function postDateSegments(date?: string | Date | null): [string, string, string] {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) {
    return postDateSegments(new Date())
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: siteConfig.locale.timezone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value)

  const year = parts.find((part) => part.type === 'year')?.value || String(value.getFullYear())
  const month = parts.find((part) => part.type === 'month')?.value || '01'
  const day = parts.find((part) => part.type === 'day')?.value || '01'
  return [year, month, day]
}

export function toArabicSlug(title: string, fallback = 'post'): string {
  const MAX_SLUG_CHARS = 72
  const cleaned = (title || '')
    .normalize('NFC')
    .replace(/[ـ]/g, '')
    .replace(/[:：«»""''.,!?()[\]{}|/\\]/g, ' ')
    .replace(/[^\u0600-\u06FF\u0750-\u077Fa-zA-Z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  if (!cleaned) return fallback
  if (cleaned.length <= MAX_SLUG_CHARS) return cleaned

  const truncated = cleaned.slice(0, MAX_SLUG_CHARS)
  const lastDash = truncated.lastIndexOf('-')
  return (lastDash > 40 ? truncated.slice(0, lastDash) : truncated).replace(/-+$/g, '')
}

/**
 * Generates a clean, lowercase-ASCII or Arabic page slug without bare dashes.
 */
export function toPageSlug(input: string, fallback = 'page'): string {
  const raw = toArabicSlug(input, fallback)
  return raw.replace(/[A-Z]+/g, (m) => m.toLowerCase())
}

/** Validates that a page slug is non-empty, single-segment, and not just dashes. */
export function isValidPageSlug(slug: string | null | undefined): boolean {
  if (!slug) return false
  const trimmed = slug.trim()
  if (!trimmed || trimmed.includes('/')) return false
  if (/^-+$/.test(trimmed)) return false
  return /^[\u0600-\u06FF\u0750-\u077Fa-zA-Z0-9_-]+$/.test(trimmed)
}

export function buildPostPathSlug(
  postId: string | number,
  publishedAt?: string | Date | null,
): string {
  const [year, month, day] = postDateSegments(publishedAt)
  return `${year}/${month}/${day}/${postId}`
}

export function parsePostIdFromPathSlug(slug: string | null | undefined): number | null {
  if (!slug || !isPostPathSlug(slug)) return null
  const id = Number(slug.split('/').pop())
  return Number.isFinite(id) ? id : null
}

export function getPostHref(post: PostPathSource | null | undefined): string {
  if (!post) return '/posts'

  if (siteConfig.features.postSlugStrategy === 'date-id') {
    const date = post.publishedAt || post.createdAt
    if (post.id != null && date) {
      return `/posts/${buildPostPathSlug(post.id, date)}`
    }
    if (post.slug && isPostPathSlug(post.slug)) {
      return `/posts/${post.slug}`
    }
    if (post.slug && date) {
      const [year, month, day] = postDateSegments(date)
      return `/posts/${year}/${month}/${day}/${post.slug}`
    }
  }

  if (post.slug) return `/posts/${post.slug}`
  if (post.id != null) return `/posts/${post.id}`
  return '/posts'
}

export function encodePostPath(slug: string): string {
  return slug
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}
