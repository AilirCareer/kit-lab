'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { Search, LayoutGrid, List, ArrowUpLeft, X } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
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
    ctaLabel = 'اقرأ المقال',
    fallbackAuthor = 'فريق التحرير',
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
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {/* Control Bar: Search Input, Category Filter Pills, View Mode Switcher */}
      <div className="mb-8 space-y-4 rounded-3xl border border-border/70 bg-card/70 p-4 sm:p-6 backdrop-blur-md shadow-sm">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Real-time Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="ابحث في المقالات..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-border/80 bg-background/80 pr-10 pl-9 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* View Mode Toggle Buttons */}
          <div className="flex items-center gap-1 rounded-2xl bg-muted p-1 border border-border/60 self-end md:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === 'grid'
                  ? 'bg-background text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>شبكي</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                viewMode === 'list'
                  ? 'bg-background text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="h-4 w-4" />
              <span>قائمة</span>
            </button>
          </div>
        </div>

        {/* Category Pill Filters */}
        {allCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/40">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                selectedCategory === 'ALL'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              الكل ({postsList.length})
            </button>

            {allCategories.map((cat, idx) => {
              const count = postsList.filter((p) => getCategoryTitles(p).includes(cat)).length
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : 'bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground'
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
        <div className="rounded-3xl border border-dashed border-border/80 p-12 text-center text-muted-foreground space-y-3">
          <p className="text-lg font-bold text-foreground">لم يتم العثور على نتائج</p>
          <p className="text-sm">جرّب تغيير كلمات البحث أو إعادة ضبط تصفية التصنيفات.</p>
          <button
            onClick={() => {
              setSearchQuery('')
              setSelectedCategory('ALL')
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      )}

      {/* Grid or List Display View */}
      {viewMode === 'grid' ? (
        <div className={`grid gap-6 ${gridColumnsClass(columns)}`}>
          {filteredPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
            const avatarColor = getAvatarColorClass(authorName)
            const initial = getAuthorInitial(authorName)

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-primary/40"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted mb-4">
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
                      <span className="absolute top-3 right-3 rounded-full bg-background/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-foreground">
                        {categories[0]}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary mb-2">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>

                  {showExcerpt && post.meta?.description && (
                    <p className={`text-xs text-muted-foreground ${excerptClampClass(excerptLines)}`}>
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                  {showAuthor && (
                    <div className="flex items-center gap-2">
                      <div className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${avatarColor}`}>
                        {initial}
                      </div>
                      <span>{authorName}</span>
                    </div>
                  )}
                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <span>اقرأ</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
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
                className="group flex flex-col sm:flex-row items-center justify-between gap-5 rounded-2xl border border-border/70 bg-card p-4 transition-all hover:border-primary/40 hover:bg-accent/30 shadow-sm"
              >
                <div className="flex items-center gap-4 w-full sm:w-auto">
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
                    <h3 className="text-base font-bold text-foreground leading-snug line-clamp-1 group-hover:text-primary">
                      <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                    </h3>
                    {showDate && date && (
                      <span className="text-xs text-muted-foreground block">{date}</span>
                    )}
                  </div>
                </div>

                <Link
                  href={`/posts/${post.slug}`}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-primary/10 px-4 py-2 text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-all self-end sm:self-center"
                >
                  <span>{ctaLabel || 'اقرأ المقال'}</span>
                  <ArrowUpLeft className="w-4 h-4" />
                </Link>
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
