import type { Post } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import React from 'react'
import { withSanitizedPostDescription } from '@/core/search/sanitizeText'
import { mockFallbackPosts } from '@/blocks/portal/shared/mockFallbacks'
import { clampPagination } from '@/core/utilities/clampPagination'

import type { PostsBlockProps } from './shared/types'
import { PortalNewsGridStyle } from './styles/PortalNewsGrid'
import { ModernGridStyle } from './styles/ModernGrid'
import { MagazineBentoStyle } from './styles/MagazineBento'
import { HorizontalStreamStyle } from './styles/HorizontalStream'
import { HeroMatrixStyle } from './styles/HeroMatrix'
import { FilterableMasonryStyle } from './styles/FilterableMasonry'
import { TimelineStreamStyle } from './styles/TimelineStream'
import { DarkGlassGridStyle } from './styles/DarkGlassGrid'

export type PostsBlockServerProps = PostsBlockProps & {
  id?: string
  populateBy?: 'all' | 'currentCategory' | 'categories' | 'selection'
  categories?: (string | number | { id: string | number })[]
  selectedDocs?: Array<{ value: string | number | Post }>
  limit?: number
  categoryContextId?: string | number
  searchParams?: Promise<{ page?: string }> | { page?: string }
}

export const PostsBlock: React.FC<PostsBlockServerProps> = async (props) => {
  const {
    id,
    style = 'modernGrid',
    populateBy = 'all',
    categories,
    selectedDocs,
    limit: limitFromProps,
    sort,
    categoryContextId,
    searchParams: rawSearchParams,
  } = props

  let posts: Post[] = []
  let page = 1
  let totalPages = 1
  let totalDocs = 0
  let hasNextPage = false
  let hasPrevPage = false

  // Resolve searchParams if it is a Promise
  const searchParams = rawSearchParams ? await Promise.resolve(rawSearchParams) : {}
  const { page: safePage, limit } = clampPagination(
    parseInt(searchParams?.page || '1', 10),
    limitFromProps || 9,
    { defaultLimit: 9, maxLimit: 50 },
  )
  page = safePage

  if (populateBy === 'selection' && selectedDocs?.length) {
    posts = selectedDocs
      .map((doc) => (typeof doc.value === 'object' ? doc.value : null))
      .filter(Boolean) as Post[]
    totalDocs = posts.length
    totalPages = 1
  } else {
    try {
      const payload = await getPayload({ config: configPromise })

      let targetCategoryIds: (string | number)[] = []

      if (populateBy === 'currentCategory' && categoryContextId) {
        targetCategoryIds = [categoryContextId]
      } else if (populateBy === 'categories' && categories?.length) {
        targetCategoryIds = categories.map((cat) => (typeof cat === 'object' ? cat.id : cat))
      }

      const whereConditions: Where[] = [{ _status: { equals: 'published' } }]
      if (targetCategoryIds.length > 0) {
        whereConditions.push({
          categories: {
            in: targetCategoryIds,
          },
        })
      }

      const fetched = await payload.find({
        collection: 'posts',
        depth: 2,
        limit,
        page,
        sort: sort || '-publishedAt',
        overrideAccess: false,
        where: {
          and: whereConditions,
        },
      })

      posts = fetched.docs
      page = fetched.page || 1
      totalPages = fetched.totalPages || 1
      totalDocs = fetched.totalDocs || posts.length
      hasNextPage = fetched.hasNextPage || false
      hasPrevPage = fetched.hasPrevPage || false
    } catch (err) {
      console.error('Error fetching posts in PostsBlock:', err)
      posts = []
    }
  }

  if (!posts || posts.length === 0) {
    posts = mockFallbackPosts.slice(0, limit)
    totalDocs = posts.length
    totalPages = 1
  }

  const styleProps: PostsBlockProps = {
    ...props,
    // Authors are not used on this site; never render the byline on cards
    showAuthor: false,
    posts: posts.map(withSanitizedPostDescription),
    page,
    totalPages,
    totalDocs,
    hasNextPage,
    hasPrevPage,
    limit,
    categoryContextId,
  }

  return (
    <div id={id ? `block-${id}` : undefined} className="my-8 container">
      {style === 'portalNewsGrid' && <PortalNewsGridStyle {...styleProps} />}
      {style === 'magazineBento' && <MagazineBentoStyle {...styleProps} />}
      {style === 'horizontalStream' && <HorizontalStreamStyle {...styleProps} />}
      {style === 'heroMatrix' && <HeroMatrixStyle {...styleProps} />}
      {style === 'filterableMasonry' && <FilterableMasonryStyle {...styleProps} />}
      {style === 'timelineStream' && <TimelineStreamStyle {...styleProps} />}
      {style === 'darkGlassGrid' && <DarkGlassGridStyle {...styleProps} />}
      {(!style || style === 'modernGrid') && <ModernGridStyle {...styleProps} />}
    </div>
  )
}
