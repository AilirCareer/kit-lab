import type { Category } from '@/payload-types'

import type { CategoryPosts } from '../queryCategoryPageData'

export type CategoryLayoutProps = {
  category: Category
  children: Category[]
  isEnglish?: boolean
  posts: CategoryPosts
  path: string
  limit: number
}
