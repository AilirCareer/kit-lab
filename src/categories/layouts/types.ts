import type { Category } from '@/payload-types'

import type { CategoryPosts, CategorySortOption } from '../queryCategoryPageData'

export type CategoryLayoutProps = {
  category: Category
  children: Category[]
  isEnglish?: boolean
  posts: CategoryPosts
  path: string
  limit: number
  sort: CategorySortOption
}
