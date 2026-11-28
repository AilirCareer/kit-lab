'use client'

import React, { useMemo, useState } from 'react'
import { Search, Download, X, ArrowUpDown, BookOpen } from 'lucide-react'
import { BlockHeader } from '../../../../../blocks/portal/PostsBlock/shared/BlockHeader'
import { PaginationControls } from '../../../../../blocks/portal/PostsBlock/shared/PaginationControls'
import { BookCover } from '../shared/BookCover'
import Link from 'next/link'
import {
  bookGridColumnsClass,
  getBookCoverImage,
  getBookCategoryTitles,
  getBookHref,
  getBookPdfUrl,
} from '../shared/helpers'
import { useBooksLoadMore } from '../shared/useBooksLoadMore'
import type { StyleComponentProps } from '../shared/types'

export const InteractiveCatalogStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    columns = '4',
    showCoverImage = true,
    showDescription = true,
    showDownloadCta = true,
    downloadCtaLabel = 'تحميل (PDF)',
    enablePagination = true,
    paginationType = 'loadMore',
  } = props

  const {
    booksList,
    currentPage,
    hasNext,
    hasPrev,
    totalPages,
    totalDocs,
    isLoadingMore,
    handleLoadMore,
  } = useBooksLoadMore(props)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [sortBy, setSortBy] = useState<'latest' | 'title'>('latest')

  const allCategories = useMemo(() => {
    const set = new Set<string>()
    booksList.forEach((b) => {
      getBookCategoryTitles(b).forEach((cat) => set.add(cat))
    })
    return Array.from(set)
  }, [booksList])

  const filteredBooks = useMemo(() => {
    const list = booksList.filter((b) => {
      const matchSearch =
        !searchQuery.trim() ||
        b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()))

      const bCats = getBookCategoryTitles(b)
      const matchCat = selectedCategory === 'ALL' || bCats.includes(selectedCategory)

      return matchSearch && matchCat
    })

    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'ar'))
    }
    return list
  }, [booksList, searchQuery, selectedCategory, sortBy])

  if (!booksList || booksList.length === 0) return null

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {/* Toolbar */}
      <div className="sticky top-0 z-20 mb-8 space-y-4 rounded-2xl border border-border/50 bg-background/90 p-4 shadow-sm backdrop-blur-md sm:p-5">
        <div className="flex flex-col items-stretch justify-between gap-3 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              placeholder="ابحث في الكتب..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-border/70 bg-muted/40 py-2.5 pe-10 ps-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-foreground/30 focus:bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-label="بحث في الكتب"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto">
            <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'latest' | 'title')}
              className="rounded-lg border border-border/70 bg-background px-3 py-2 text-xs font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-label="ترتيب النتائج"
            >
              <option value="latest">ترتيب المكتبة</option>
              <option value="title">أبجدي</option>
            </select>
            <span className="text-xs text-muted-foreground">
              {filteredBooks.length} كتاب
            </span>
          </div>
        </div>

        {allCategories.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 border-t border-border/40 pt-3"
            role="group"
            aria-label="تصفية حسب التصنيف"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                selectedCategory === 'ALL'
                  ? 'bg-foreground text-background'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              الكل
            </button>

            {allCategories.map((cat) => {
              const count = booksList.filter((b) =>
                getBookCategoryTitles(b).includes(cat),
              ).length
              const active = selectedCategory === cat
              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    active
                      ? 'bg-foreground text-background'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {cat}
                  <span className={`ms-1.5 ${active ? 'opacity-70' : 'opacity-50'}`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {filteredBooks.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-4 border border-dashed border-border/70 px-6 py-16 text-center">
          <BookOpen className="h-10 w-10 text-muted-foreground/50" aria-hidden />
          <div className="space-y-1">
            <p className="text-lg font-bold text-foreground">لا توجد نتائج</p>
            <p className="text-sm text-muted-foreground">جرّب تعديل البحث أو التصنيف</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedCategory('ALL')
            }}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      )}

      <div className={`grid gap-x-5 gap-y-8 ${bookGridColumnsClass(columns)}`}>
        {filteredBooks.map((book) => {
          const cover = getBookCoverImage(book)
          const pdfUrl = getBookPdfUrl(book)
          const href = getBookHref(book)
          const categories = getBookCategoryTitles(book)

          return (
            <article key={book.id} className="group flex flex-col">
              <div className="mb-3 transition-transform duration-500 group-hover:-translate-y-1">
                <BookCover
                  cover={cover}
                  title={book.title}
                  href={href}
                  showCoverImage={showCoverImage}
                  variant="flat"
                  size="300px"
                  className="w-full"
                />
              </div>

              {categories[0] && (
                <span className="mb-1 text-[10px] font-semibold tracking-wide text-muted-foreground">
                  {categories[0]}
                </span>
              )}

              <h3 className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2 sm:text-base">
                <Link
                  href={href}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {book.title}
                </Link>
              </h3>

              {showDescription && book.description && (
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {book.description}
                </p>
              )}

              {showDownloadCta && pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  <span>تحميل</span>
                </a>
              )}
            </article>
          )
        })}
      </div>

      <PaginationControls
        enablePagination={enablePagination}
        paginationType={paginationType}
        page={currentPage}
        totalPages={totalPages}
        totalDocs={totalDocs}
        currentLoadedCount={booksList.length}
        hasNextPage={hasNext}
        hasPrevPage={hasPrev}
        isLoadingMore={isLoadingMore}
        onLoadMore={handleLoadMore}
      />
    </section>
  )
}
