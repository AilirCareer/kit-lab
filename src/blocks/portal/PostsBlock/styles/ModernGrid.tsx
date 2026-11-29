'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, Clock, Calendar } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import { PaginationControls } from '../shared/PaginationControls'
import {
  estimateReadTime,
  excerptClampClass,
  formatDate,
  getAuthorInitial,
  getAvatarColorClass,
  getAuthorName,
  getCategoryTitles,
  getPostImage,
  gridColumnsClass,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'
import type { Post } from '@/payload-types'

export const ModernGridStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts: initialPosts,
    columns = '3',
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadTime = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = tLabel('Read more', 'اقرأ المزيد'),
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

      <div className={`grid gap-8 ${gridColumnsClass(columns)}`}>
        {postsList.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(
            post,
            fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'),
          )
          const formattedDate = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
          const readTime = estimateReadTime(post)
          const avatarColor = getAvatarColorClass(authorName)
          const initial = getAuthorInitial(authorName)

          return (
            <article
              key={post.id}
              className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
            >
              {/* Top Image Container */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                {image ? (
                  <>
                    <Media
                      resource={image}
                      size="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                  </>
                ) : (
                  <CategoryFallbackCover
                    category={post.categories?.[0] as any}
                    title={post.title}
                  />
                )}

                {/* Category Badge Floating */}
                {showCategories && categories.length > 0 && (
                  <div className="absolute start-4 top-4 z-10 flex flex-wrap gap-2">
                    {categories.slice(0, 2).map((catTitle, idx) => (
                      <span
                        key={idx}
                        className="rounded-full border border-border bg-background/95 px-3 py-1 text-xs font-bold text-foreground shadow-sm"
                      >
                        {catTitle}
                      </span>
                    ))}
                  </div>
                )}

                {/* Floating Read Time Pill */}
                {showReadTime && (
                  <div className="absolute bottom-4 start-4 flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-white">
                    <Clock className="h-3.5 w-3.5 text-white/90" />
                    <span>{readTime}</span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  {/* Meta info header */}
                  {showDate && formattedDate && (
                    <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      <time dateTime={post.publishedAt || post.createdAt}>{formattedDate}</time>
                    </div>
                  )}

                  {/* Title */}
                  <h3 className="mb-3 text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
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

                {/* Footer Metadata & CTA */}
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs">
                  {showAuthor && (
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${avatarColor}`}
                      >
                        {initial}
                      </div>
                      <span className="font-semibold text-foreground">{authorName}</span>
                    </div>
                  )}

                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 font-bold text-primary transition-transform group-hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rtl:group-hover:-translate-x-0.5"
                    >
                      <span>{ctaLabel || tLabel('Read more', 'اقرأ المزيد')}</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          )
        })}

        {/* Shimmer Skeletons when loading more */}
        {isLoadingMore &&
          Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={`skeleton-${idx}`}
              className="animate-pulse space-y-4 rounded-3xl border border-border bg-card p-6"
            >
              <div className="aspect-[16/10] w-full rounded-2xl bg-muted" />
              <div className="h-4 w-1/3 rounded bg-muted" />
              <div className="h-6 w-3/4 rounded bg-muted" />
              <div className="h-4 w-full rounded bg-muted" />
            </div>
          ))}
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
