'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { Search, LayoutGrid, List, ArrowRight, X } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import { PaginationControls } from '../shared/PaginationControls'
import {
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

export const FilterableMasonryStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts: initialPosts,
    columns = '3',
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = tLabel('Read article', 'اقرأ المقال'),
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

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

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

  // Extract unique categories from posts list
  const allCategories = useMemo(() => {
    const set = new Set<string>()
    postsList.forEach((post) => {
      getCategoryTitles(post).forEach((cat) => set.add(cat))
    })
    return Array.from(set)
  }, [postsList])

  // Filter posts dynamically
  const filteredPosts = useMemo(() => {
    return postsList.filter((post) => {
      const matchSearch =
        !searchQuery.trim() ||
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (post.meta?.description &&
          post.meta.description.toLowerCase().includes(searchQuery.toLowerCase()))

      const postCats = getCategoryTitles(post)
      const matchCat =
        selectedCategory === 'ALL' || postCats.includes(selectedCategory)

      return matchSearch && matchCat
    })
  }, [postsList, searchQuery, selectedCategory])

  if (!postsList || postsList.length === 0) return null

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      {/* Control Bar: Search Input, Category Filter Pills, View Mode Switcher */}
      <div className="mb-8 space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* Real-time Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              aria-label={tLabel('Search articles', 'ابحث في المقالات')}
              placeholder={tLabel('Search articles...', 'ابحث في المقالات...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-[44px] w-full rounded-2xl border border-border bg-background pe-11 ps-10 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={tLabel('Clear search', 'مسح البحث')}
                onClick={() => setSearchQuery('')}
                className="absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* View Mode Toggle Buttons */}
          <div className="flex items-center gap-1 self-end rounded-2xl border border-border bg-muted p-1 md:self-auto">
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                viewMode === 'grid'
                  ? 'bg-background text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>{tLabel('Grid', 'شبكي')}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                viewMode === 'list'
                  ? 'bg-background text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="h-4 w-4" />
              <span>{tLabel('List', 'قائمة')}</span>
            </button>
          </div>
        </div>

        {/* Category Pill Filters */}
        {allCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <button
              type="button"
              aria-pressed={selectedCategory === 'ALL'}
              onClick={() => setSelectedCategory('ALL')}
              className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selectedCategory === 'ALL'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              {tLabel('All', 'الكل')} ({postsList.length})
            </button>

            {allCategories.map((cat, idx) => {
              const count = postsList.filter((p) => getCategoryTitles(p).includes(cat)).length
              return (
                <button
                  key={idx}
                  type="button"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  {cat} ({count})
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Empty Filter Results State */}
      {filteredPosts.length === 0 && (
        <div className="space-y-3 rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
          <p className="text-lg font-bold text-foreground">
            {tLabel('No results found', 'لم يتم العثور على نتائج')}
          </p>
          <p className="text-sm">
            {tLabel(
              'Try changing your search terms or resetting category filters.',
              'جرّب تغيير كلمات البحث أو إعادة ضبط تصفية التصنيفات.',
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedCategory('ALL')
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Reset filters', 'إعادة ضبط الفلاتر')}
          </button>
        </div>
      )}

      {/* Grid or List Display View */}
      {viewMode === 'grid' ? (
        <div className={`grid gap-6 ${gridColumnsClass(columns)}`}>
          {filteredPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const authorName = getAuthorName(
              post,
              fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'),
            )
            const avatarColor = getAvatarColorClass(authorName)
            const initial = getAuthorInitial(authorName)

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="relative mb-4 aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
                    {image ? (
                      <Media
                        resource={image}
                        size="350px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                      />
                    )}
                    {image && showCategories && categories[0] && (
                      <span className="absolute start-3 top-3 rounded-full border border-border bg-background/95 px-3 py-1 text-xs font-bold text-foreground">
                        {categories[0]}
                      </span>
                    )}
                  </div>

                  <h3 className="mb-2 text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  {showExcerpt && post.meta?.description && (
                    <p className={`text-xs text-muted-foreground ${excerptClampClass(excerptLines)}`}>
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  {showAuthor && (
                    <div className="flex items-center gap-2">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${avatarColor}`}
                      >
                        {initial}
                      </div>
                      <span>{authorName}</span>
                    </div>
                  )}
                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{tLabel('Read', 'اقرأ')}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

            return (
              <article
                key={post.id}
                className="group flex flex-col items-center justify-between gap-5 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-accent/30 sm:flex-row"
              >
                <div className="flex w-full items-center gap-4 sm:w-auto">
                  <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {image ? (
                      <Media
                        resource={image}
                        size="100px"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                        size="sm"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    {showCategories && categories[0] && (
                      <span className="text-xs font-bold text-primary">{categories[0]}</span>
                    )}
                    <h3 className="line-clamp-1 text-base font-bold leading-snug text-foreground group-hover:text-primary">
                      <Link
                        href={`/posts/${post.slug}`}
                        className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    {showDate && date && (
                      <span className="block text-xs text-muted-foreground">{date}</span>
                    )}
                  </div>
                </div>

                {showReadCta && (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 self-end rounded-xl bg-primary/10 px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:self-center"
                  >
                    <span>{ctaLabel || tLabel('Read article', 'اقرأ المقال')}</span>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                )}
              </article>
            )
          })}
        </div>
      )}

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
