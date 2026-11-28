import type { Category, Post } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { withSanitizedPostDescription } from '@/core/search/sanitizeText'
import { mockFallbackPosts } from './mockFallbacks'

type FetchBlockPostsArgs = {
  populateBy?: ('collection' | 'selection') | null
  categories?: (number | Category)[] | null
  selectedDocs?: (number | Post)[] | null
  limit?: number | null
  sort?: string | null
}

export async function fetchBlockPosts({
  populateBy,
  categories,
  selectedDocs,
  limit: limitFromProps,
  sort,
}: FetchBlockPostsArgs): Promise<Post[]> {
  const limit = limitFromProps || 6
  let posts: Post[] = []

  try {
    if (populateBy === 'collection' || !populateBy) {
      const payload = await getPayload({ config: configPromise })

      const flattenedCategories = categories?.map((category) => {
        if (typeof category === 'object') return category.id
        return category
      })

      const whereClause: any = {
        _status: {
          equals: 'published',
        },
      }

      if (flattenedCategories && flattenedCategories.length > 0) {
        whereClause.categories = {
          in: flattenedCategories,
        }
      }

      const fetchedPosts = await payload.find({
        collection: 'posts',
        depth: 2,
        limit,
        sort: sort || '-publishedAt',
        where: whereClause,
      })

      posts = fetchedPosts.docs
    } else if (populateBy === 'selection' && selectedDocs?.length) {
      posts = selectedDocs
        .map((post) => {
          if (typeof post === 'object') return post
          return null
        })
        .filter(Boolean) as Post[]
    }
  } catch (err) {
    console.error('Error fetching block posts:', err)
  }

  if (!posts || posts.length === 0) {
    posts = mockFallbackPosts.slice(0, limit)
  }

  return posts.map(withSanitizedPostDescription)
}

