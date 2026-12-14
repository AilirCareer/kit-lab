import type { Category, Post } from '@/payload-types'
import type { PaginatedDocs, Payload } from 'payload'
import { unstable_cache } from 'next/cache'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { getCategoryByPath, getCategoryChildren } from './queries'
import { getCategoryPath } from '../core/utilities/getCategoryPath'

export const CATEGORY_POSTS_LIMIT = 12
export const CATEGORY_HUB_POSTS_LIMIT = 6
export const CATEGORY_LIMIT_OPTIONS = [12, 24, 48] as const
export const CATEGORY_HUB_LIMIT_OPTIONS = [6, 12, 24] as const

export type CategorySortOption = 'newest' | 'oldest'

export type CategoryQueryOptions = {
  limit?: number
  sort?: CategorySortOption
}

const ALLOWED_LIMITS = new Set<number>([6, 12, 24, 48])

export function parseCategoryQueryOptions(raw?: {
  limit?: string
  sort?: string
}): CategoryQueryOptions {
  const parsedLimit = raw?.limit ? Number.parseInt(raw.limit, 10) : NaN
  const limit = Number.isInteger(parsedLimit) && ALLOWED_LIMITS.has(parsedLimit) ? parsedLimit : undefined
  const sort: CategorySortOption = raw?.sort === 'oldest' ? 'oldest' : 'newest'
  return { limit, sort }
}

/**
 * Parse optional `/page/N` suffix from a catch-all category slug.
 * Next.js forbids nesting segments after `[...slug]`, so pagination lives in the catch-all.
 */
export function parseCategorySlugWithPage(slug: string[]): { segments: string[]; page: number } {
  const decoded = (slug || []).map((s) => decodeURIComponent(s)).filter(Boolean)

  if (decoded.length >= 2) {
    const maybePage = decoded[decoded.length - 1]
    const maybePageMarker = decoded[decoded.length - 2]
    if (maybePageMarker === 'page') {
      const page = Number(maybePage)
      if (Number.isInteger(page) && page >= 1) {
        return { segments: decoded.slice(0, -2), page }
      }
    }
  }

  return { segments: decoded, page: 1 }
}

export type CategoryPosts = PaginatedDocs<
  Pick<Post, 'id' | 'title' | 'slug' | 'categories' | 'meta' | 'heroImage' | 'publishedAt' | 'createdAt'>
>

export type CategoryPageData = {
  category: Category
  children: Category[]
  posts: CategoryPosts
  path: string
  limit: number
  sort: CategorySortOption
}

export async function getCategoryPosts(
  payload: Payload,
  categoryId: number,
  page = 1,
  limit = CATEGORY_POSTS_LIMIT,
  sort: CategorySortOption = 'newest',
): Promise<CategoryPosts> {
  return payload.find({
    collection: 'posts',
    depth: 1,
    limit,
    page,
    overrideAccess: false,
    where: {
      categories: {
        in: [categoryId],
      },
    },
    sort: sort === 'oldest' ? 'publishedAt' : '-publishedAt',
    select: {
      title: true,
      slug: true,
      categories: true,
      meta: true,
      heroImage: true,
      publishedAt: true,
      createdAt: true,
    },
  })
}

function postsLimitForCategory(category: Category, requestedLimit?: number): number {
  const isHub = !category.customPage && category.layout === 'hub'
  if (requestedLimit) {
    const allowed = isHub ? CATEGORY_HUB_LIMIT_OPTIONS : CATEGORY_LIMIT_OPTIONS
    if ((allowed as readonly number[]).includes(requestedLimit)) {
      return requestedLimit
    }
  }
  return isHub ? CATEGORY_HUB_POSTS_LIMIT : CATEGORY_POSTS_LIMIT
}

async function loadCategoryPageData(
  slugs: string[],
  page: number,
  options: CategoryQueryOptions = {},
): Promise<CategoryPageData | null> {
  const payload = await getPayload({ config: configPromise })
  const category = await getCategoryByPath(payload, slugs)

  if (!category) return null

  const path = getCategoryPath(category)
  const postsLimit = postsLimitForCategory(category, options.limit)
  const sort: CategorySortOption = options.sort === 'oldest' ? 'oldest' : 'newest'

  const [children, posts] = await Promise.all([
    getCategoryChildren(payload, category.id),
    getCategoryPosts(payload, category.id, page, postsLimit, sort),
  ])

  return {
    category,
    children,
    posts,
    path,
    limit: postsLimit,
    sort,
  }
}

export function getCachedCategoryPageData(
  slugs: string[],
  page = 1,
  options: CategoryQueryOptions = {},
) {
  const limitKey = options.limit ? String(options.limit) : 'default'
  const sortKey = options.sort === 'oldest' ? 'oldest' : 'newest'
  const cacheKey = ['category-page', slugs.join('/'), String(page), limitKey, sortKey]

  return unstable_cache(async () => loadCategoryPageData(slugs, page, options), cacheKey, {
    tags: ['categories', `category_${slugs.join('_')}`],
  })()
}

export async function getAllCategoryStaticParams(): Promise<{ slug: string[] }[]> {
  const payload = await getPayload({ config: configPromise })
  const categories = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 1000,
    pagination: false,
    select: {
      slug: true,
      breadcrumbs: true,
    },
  })

  return categories.docs
    .map((doc) => {
      const path = getCategoryPath(doc)
      const segments = path.replace(/^\/categories\//, '').split('/').filter(Boolean)
      if (!segments.length) return null
      return { slug: segments }
    })
    .filter(Boolean) as { slug: string[] }[]
}

/**
 * Resolve a legacy `?category=slug` value to the canonical nested category path.
 */
export async function resolveCategoryRedirectPath(categorySlug: string): Promise<string | null> {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 1,
    where: {
      slug: {
        equals: categorySlug,
      },
    },
  })

  const doc = result.docs?.[0]
  if (!doc) return null
  return getCategoryPath(doc)
}
