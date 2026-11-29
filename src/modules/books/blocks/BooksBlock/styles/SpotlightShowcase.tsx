'use client'

import React from 'react'
import { Download } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../../../../../blocks/portal/PostsBlock/shared/BlockHeader'
import { PaginationControls } from '../../../../../blocks/portal/PostsBlock/shared/PaginationControls'
import { BookCover } from '../shared/BookCover'
import Link from 'next/link'
import {
  getBookCoverImage,
  getBookCategoryTitles,
  getBookHref,
  getBookPdfUrl,
} from '../shared/helpers'
import { useBooksLoadMore } from '../shared/useBooksLoadMore'
import type { StyleComponentProps } from '../shared/types'

export const SpotlightShowcaseStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    showCoverImage = true,
    showDescription = true,
    showDownloadCta = true,
    downloadCtaLabel = tLabel('Download PDF', 'تحميل الكتاب (PDF)'),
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

  const leadBook = booksList[0]
  const secondaryBooks = booksList.slice(1)
  const leadCover = leadBook ? getBookCoverImage(leadBook) : null
  const leadPdfUrl = leadBook ? getBookPdfUrl(leadBook) : null
  const leadHref = leadBook ? getBookHref(leadBook) : null
  const leadCategories = leadBook ? getBookCategoryTitles(leadBook) : []

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      {leadBook && (
        <div className="mb-12 rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex flex-col items-center gap-8 p-6 sm:p-10 lg:flex-row lg:items-center lg:gap-12">
            <div className="w-48 shrink-0 sm:w-56">
              <BookCover
                cover={leadCover}
                title={leadBook.title}
                href={leadHref}
                showCoverImage={showCoverImage}
                variant="hero"
                size="400px"
                className="w-full"
              />
            </div>

            <div className="flex-1 space-y-5 text-center lg:text-start">
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {tLabel('Featured book', 'كتاب مميز')}
                </span>
                {leadCategories[0] && (
                  <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    {leadCategories[0]}
                  </span>
                )}
              </div>

              <h3 className="text-2xl font-bold leading-tight text-foreground sm:text-3xl lg:text-4xl">
                <Link
                  href={leadHref || '#'}
                  className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {leadBook.title}
                </Link>
              </h3>

              {showDescription && leadBook.description && (
                <p className="max-w-2xl line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {leadBook.description}
                </p>
              )}

              {showDownloadCta && leadPdfUrl && (
                <div className="pt-2">
                  <a
                    href={leadPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    <span>{downloadCtaLabel || tLabel('Download PDF', 'تحميل (PDF)')}</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {secondaryBooks.length > 0 && (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:gap-6">
          {secondaryBooks.map((book) => {
            const cover = getBookCoverImage(book)
            const pdfUrl = getBookPdfUrl(book)
            const href = getBookHref(book)

            return (
              <article key={book.id} className="group flex flex-col">
                <div className="mb-3 transition-transform duration-300 group-hover:-translate-y-1">
                  <BookCover
                    cover={cover}
                    title={book.title}
                    href={href}
                    showCoverImage={showCoverImage}
                    variant="flat"
                    size="250px"
                    className="w-full"
                  />
                </div>
                <h4 className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                  <Link
                    href={href}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {book.title}
                  </Link>
                </h4>
                {showDownloadCta && pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-md px-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    <span>{tLabel('Download', 'تحميل')}</span>
                  </a>
                )}
              </article>
            )
          })}
        </div>
      )}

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
        loadMoreLabel={tLabel('Load more books', 'عرض المزيد من الكتب')}
        itemNoun={tLabel('books', 'كتاب')}
      />
    </section>
  )
}
