'use client'

import React from 'react'
import Link from 'next/link'
import { Download, ArrowLeft } from 'lucide-react'
import { BlockHeader } from '../../../../../blocks/portal/PostsBlock/shared/BlockHeader'
import { PaginationControls } from '../../../../../blocks/portal/PostsBlock/shared/PaginationControls'
import { BookCover } from '../shared/BookCover'
import {
  getBookCoverImage,
  getBookCategoryTitles,
  getBookHref,
  getBookPdfUrl,
} from '../shared/helpers'
import { useBooksLoadMore } from '../shared/useBooksLoadMore'
import type { StyleComponentProps } from '../shared/types'

export const RowStreamStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    showCoverImage = true,
    showDescription = true,
    showDownloadCta = true,
    downloadCtaLabel = 'تحميل الكتاب (PDF)',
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

  if (!booksList || booksList.length === 0) return null

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      <div className="divide-y divide-border/60 border-y border-border/60">
        {booksList.map((book) => {
          const cover = getBookCoverImage(book)
          const pdfUrl = getBookPdfUrl(book)
          const href = getBookHref(book)
          const categories = getBookCategoryTitles(book)

          return (
            <article
              key={book.id}
              className="group relative flex flex-col gap-5 py-7 transition-colors sm:flex-row sm:items-center sm:gap-8 sm:py-8"
            >
              <div className="w-full shrink-0 sm:w-28 lg:w-32">
                <BookCover
                  cover={cover}
                  title={book.title}
                  href={href}
                  showCoverImage={showCoverImage}
                  variant="flat"
                  size="200px"
                  className="w-full transition-transform duration-500 group-hover:-translate-y-1"
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                {categories[0] && (
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {categories[0]}
                  </span>
                )}

                <h3 className="text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                  <Link
                    href={href}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {book.title}
                  </Link>
                </h3>

                {showDescription && book.description && (
                  <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground line-clamp-2">
                    {book.description}
                  </p>
                )}

                {showDownloadCta && pdfUrl && (
                  <div className="pt-1">
                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-bold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                    >
                      <Download className="h-4 w-4" aria-hidden />
                      <span>{downloadCtaLabel || 'تحميل (PDF)'}</span>
                      <ArrowLeft
                        className="h-3.5 w-3.5 opacity-0 transition-all group-hover:opacity-100 group-hover:-translate-x-0.5"
                        aria-hidden
                      />
                    </a>
                  </div>
                )}
              </div>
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
