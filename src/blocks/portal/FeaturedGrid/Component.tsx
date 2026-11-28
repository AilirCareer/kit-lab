import type { FeaturedGridBlock as FeaturedGridBlockProps, Post } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { withSanitizedPostDescription } from '@/core/search/sanitizeText'
import { mockFallbackPosts } from '@/blocks/portal/shared/mockFallbacks'
import { GridClient } from './GridClient'

export const FeaturedGridBlock: React.FC<
  FeaturedGridBlockProps & {
    id?: string
  }
> = async (props) => {
  const {
    id,
    style = 'leadAside',
    title,
    subtitle,
    limit: limitFromProps,
    sort,
    populateBy,
    categories,
    selectedDocs,
    showCategories,
    showAuthor: _showAuthorProp,
  } = (props as FeaturedGridBlockProps & { sort?: string })

  const limit = limitFromProps || 5
  let posts: Post[] = []

  try {
    if (populateBy === 'collection' || !populateBy) {
      const payload = await getPayload({ config: configPromise })

      const flattenedCategories = categories?.map((category) => {
        if (typeof category === 'object') return category.id
        return category
      })

      const fetchedPosts = await payload.find({
        collection: 'posts',
        depth: 2,
        limit,
        sort: sort || '-publishedAt',
        ...(flattenedCategories && flattenedCategories.length > 0
          ? {
              where: {
                categories: {
                  in: flattenedCategories,
                },
              },
            }
          : {}),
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
    console.error('Error fetching posts in FeaturedGrid:', err)
  }

  if (!posts || posts.length === 0) {
    posts = mockFallbackPosts.slice(0, limit)
  }

  const sanitizedPosts = posts.map(withSanitizedPostDescription)

  return (
    <div className="my-8 container" id={id ? `block-${id}` : undefined}>
      <GridClient
        style={style}
        title={title}
        subtitle={subtitle}
        posts={sanitizedPosts}
        showCategories={showCategories}
        // Authors are not used on this site; never render the byline on cards
        showAuthor={false}
      />
    </div>
  )
}
