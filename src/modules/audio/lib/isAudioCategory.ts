import type { Category } from '@/payload-types'

/** صوتيات category — the archive UI lives at `/audio`, not the generic category layout. */
export function isAudioCategory(
  category: Pick<Category, 'slug' | 'title'> | null | undefined,
): boolean {
  if (!category) return false
  const slug = category.slug?.trim().toLowerCase()
  if (slug === 'sound' || slug === 'audio') return true
  const title = category.title?.trim()
  return title === 'صوتيات' || title === 'الصوتيات'
}

export function audioArchiveHref(page = 1): string {
  return page > 1 ? `/audio/page/${page}` : '/audio'
}
