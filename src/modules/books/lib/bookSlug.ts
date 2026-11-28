import { toArabicSlug } from '../../../core/utilities/postPath'

/** Readable book path segment from the Arabic title. */
export function toBookTitleSlug(title: string): string {
  const slug = toArabicSlug(title)
  return slug === 'مقال' ? 'كتاب' : slug
}

/**
 * Slugs left by the WordPress import: numeric ids (`14006-2-14006`)
 * and hex hashes (`book-abc123-14006`).
 */
export function isMachineBookSlug(slug: string | null | undefined): boolean {
  if (!slug) return true
  const value = slug.trim()
  if (!value) return true
  if (/^book-[0-9a-f]+(?:-\d+)*$/i.test(value)) return true
  return /^\d+(?:-\d+)*$/.test(value)
}

/** Category and page slugs that are only a WordPress id. */
export function isNumericSlug(slug: string | null | undefined): boolean {
  return Boolean(slug && /^\d+(?:-\d+)*$/.test(slug.trim()))
}
