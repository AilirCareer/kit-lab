import { toArabicSlug } from '../../../core/utilities/postPath'

/**
 * Generates a clean Arabic slug for video documents.
 */
export function toVideoSlug(title: string): string {
  const slug = toArabicSlug(title)
  return slug === 'مقال' ? 'فيديو' : slug
}

/**
 * Generates a clean Arabic slug for video series.
 */
export function toVideoSeriesSlug(title: string): string {
  const slug = toArabicSlug(title)
  return slug === 'مقال' ? 'سلسلة' : slug
}

