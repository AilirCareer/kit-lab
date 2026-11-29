'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { Clock, Calendar, ChevronRight } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import { PaginationControls } from '../shared/PaginationControls'
import {
  estimateReadTime,
  excerptClampClass,
  formatArabicIndex,
  formatDate,
  getAuthorName,
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'
import type { Post } from '@/payload-types'

export const HorizontalStreamStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts: initialPosts,
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadTime = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = tLabel('Article details', 'تفاصيل المقال'),
    fallbackAuthor = tLabel('Editorial Team', 'فريق التحرير'),
    enablePagination = true,
    paginationType = 'loadMore',
    page: serverPage = 1,
    totalPages: serverTotalPages = 1,
    totalDocs: serverTotalDocs = 0,
    hasNextPage: serverHasNextPage = false,
    hasPrevPage: serverHasPrevPage = false,
    limit = 9,
    populateBy = 'all',
    categories: propCategories,
    categoryContextId,
  } = props

  const [postsList, setPostsList] = useState<Post[]>(initialPosts || [])
  const [currentPage, setCurrentPage] = useState(serverPage)
  const [hasNext, setHasNext] = useState(serverHasNextPage)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    setPostsList(initialPosts || [])
    setCurrentPage(serverPage)
    setHasNext(serverHasNextPage)
  }, [initialPosts, serverPage, serverHasNextPage])

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasNext) return
    setIsLoadingMore(true)

    try {
      const nextPage = currentPage + 1
      const categoryIds =
        propCategories?.map((cat) => (typeof cat === 'object' ? cat.id : cat)).join(',') || ''

      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: limit.toString(),
        populateBy: populateBy || 'all',
        categories: categoryIds,
        ...(categoryContextId ? { categoryContextId: categoryContextId.toString() } : {}),
      })

      const res = await fetch(`/api/posts-block?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load more posts')

      const data = await res.json()
      if (data.docs && Array.isArray(data.docs)) {
        setPostsList((prev) => [...prev, ...data.docs])
        setCurrentPage(data.page)
        setHasNext(data.hasNextPage)
      }
    } catch (err) {
      console.error('Error loading more posts:', err)
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (!postsList || postsList.length === 0) return null

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      <div className="space-y-4">
        {postsList.map((post, idx) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(
            post,
            fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'),
          )
          const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
          const readTime = estimateReadTime(post)

          return (
            <article
              key={post.id}
              className="group relative flex flex-col items-stretch gap-6 rounded-2xl border border-border bg-card p-5 text-card-foreground transition-all duration-300 hover:border-primary/40 hover:bg-accent/40 hover:shadow-md sm:p-6 md:flex-row"
            >
              {/* Thumbnail Container */}
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-muted md:aspect-square md:w-48 lg:w-56">
                {image ? (
                  <Media
                    resource={image}
                    size="240px"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <CategoryFallbackCover
                    category={post.categories?.[0] as any}
                    title={post.title}
                  />
                )}
                <span className="absolute start-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 font-mono text-xs font-bold text-white">
                  {formatArabicIndex(idx + 1)}
                </span>
              </div>

              {/* Main Content Area */}
              <div className="flex flex-1 flex-col justify-between space-y-3">
                <div className="space-y-2">
                  {/* Category Pills & Read Time */}
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {showCategories && categories.length > 0 && (
                      <span className="rounded-md bg-primary/10 px-2.5 py-0.5 font-bold text-primary">
                        {categories[0]}
                      </span>
                    )}

                    {showDate && date && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                      </span>
                    )}

                    {showReadTime && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{readTime}</span>
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  {/* Excerpt */}
                  {showExcerpt && post.meta?.description && (
                    <p
                      className={`text-sm leading-relaxed text-muted-foreground ${excerptClampClass(
                        excerptLines,
                      )}`}
                    >
                      {post.meta.description}
                    </p>
                  )}
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  {showAuthor && (
                    <span className="font-medium text-foreground">
                      {tLabel(`By ${authorName}`, `الكاتب: ${authorName}`)}
                    </span>
                  )}

                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 font-bold text-primary transition-transform group-hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rtl:group-hover:-translate-x-0.5"
                    >
                      <span>{ctaLabel || tLabel('Article details', 'تفاصيل المقال')}</span>
                      <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Pagination Controls */}
      <PaginationControls
        enablePagination={enablePagination}
        paginationType={paginationType}
        page={currentPage}
        totalPages={serverTotalPages}
        totalDocs={serverTotalDocs}
        currentLoadedCount={postsList.length}
        hasNextPage={hasNext}
        hasPrevPage={serverHasPrevPage}
        isLoadingMore={isLoadingMore}
        onLoadMore={handleLoadMore}
      />
    </section>
  )
}
