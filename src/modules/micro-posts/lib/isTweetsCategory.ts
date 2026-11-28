import type { Category } from '@/payload-types'

/** تدوينات category — the archive UI lives at `/tweets`, not the generic category layout. */
export function isTweetsCategory(
  category: Pick<Category, 'slug' | 'title'> | null | undefined,
): boolean {
  if (!category) return false
  const slug = category.slug?.trim().toLowerCase()
  if (slug === 'tweets' || slug === 'tweet') return true
  const title = category.title?.trim()
  return title === 'تدوينات' || title === 'التدوينات' || title === 'تغريدات'
}

export function tweetsArchiveHref(): string {
  return '/tweets'
}
