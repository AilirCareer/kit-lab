import type { GalleryBlock as GalleryBlockProps, Post } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { normalizePostToGalleryItem } from './shared/helpers'
import type { NormalizedGalleryItem } from './shared/types'
import { mockFallbackGallery } from '@/blocks/portal/shared/mockFallbacks'
import { GalleryView } from './GalleryView'

export type GalleryBlockServerProps = GalleryBlockProps & {
  id?: string
  categoryContextId?: string | number
}

export const GalleryBlock: React.FC<GalleryBlockServerProps> = async (props) => {
  const {
    id,
    style = 'masonry',
    showHeader,
    eyebrow,
    title,
    subtitle,
    columns = '3',
    orientation = 'landscape',
    populateBy = 'categories',
    categories,
    selectedDocs,
    limit: limitFromProps,
    sort,
    enablePagination = true,
    categoryContextId,
  } = (props as GalleryBlockServerProps & { sort?: string })

  const limit = limitFromProps || 12
  let posts: Post[] = []
  let page = 1
  let totalPages = 1
  let totalDocs = 0
  let hasNextPage = false
  let hasPrevPage = false

  if (populateBy === 'selection' && selectedDocs?.length) {
    posts = selectedDocs
      .map((doc) => (typeof doc === 'object' ? doc : null))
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

      if (targetCategoryIds.length > 0) {
        const fetched = await payload.find({
          collection: 'posts',
          depth: 2,
          limit,
          page: 1,
          sort: sort || '-publishedAt',
          where: {
            categories: {
              in: targetCategoryIds,
            },
          },
        })

        posts = fetched.docs
        page = fetched.page || 1
        totalPages = fetched.totalPages || 1
        totalDocs = fetched.totalDocs || posts.length
        hasNextPage = fetched.hasNextPage || false
        hasPrevPage = fetched.hasPrevPage || false
      }
    } catch (err) {
      console.error('Error fetching posts in GalleryBlock:', err)
      posts = []
    }
  }

  let items: NormalizedGalleryItem[] = posts
    .map(normalizePostToGalleryItem)
    .filter(Boolean) as NormalizedGalleryItem[]

  if (!items.length) {
    items = mockFallbackGallery
  }

  const canPaginate = populateBy !== 'selection' && enablePagination !== false
  const displayTotalDocs = hasNextPage ? totalDocs : items.length
  const displayTotalPages = hasNextPage ? totalPages : 1

  return (
    <div className="my-12 container" id={id ? `block-${id}` : undefined}>
      <GalleryView
        style={style}
        showHeader={showHeader}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        columns={columns}
        orientation={orientation}
        items={items}
        enablePagination={canPaginate}
        page={page}
        totalPages={displayTotalPages}
        totalDocs={displayTotalDocs}
        hasNextPage={hasNextPage}
        hasPrevPage={hasPrevPage}
        limit={limit}
        populateBy={populateBy}
        categories={categories}
        categoryContextId={categoryContextId}
      />
    </div>
  )
}
