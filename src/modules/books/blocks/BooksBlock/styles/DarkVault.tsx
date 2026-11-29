'use client'

import React from 'react'
import { Download } from 'lucide-react'
import { tLabel } from '@/core/i18n'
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

export const DarkVaultStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    columns = '4',
    showCoverImage = true,
    showDescription = true,
    showDownloadCta = true,
    downloadCtaLabel = tLabel('Download PDF', 'تحميل مجاناً (PDF)'),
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
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 px-5 py-12 text-zinc-50 shadow-sm sm:px-10">
      <BlockHeader {...props} dark />

      <div className={`grid gap-x-5 gap-y-10 ${bookGridColumnsClass(columns)}`}>
        {booksList.map((book) => {
          const cover = getBookCoverImage(book)
          const pdfUrl = getBookPdfUrl(book)
          const href = getBookHref(book)
          const categories = getBookCategoryTitles(book)

          return (
            <article key={book.id} className="group flex flex-col">
              <div className="relative mb-4 transition-transform duration-300 group-hover:-translate-y-1">
                <BookCover
                  cover={cover}
                  title={book.title}
                  href={href}
                  showCoverImage={showCoverImage}
                  variant="default"
                  size="300px"
                  className="w-full border-zinc-800 bg-zinc-900"
                />

                {categories[0] && (
                  <span className="absolute top-3 start-3 z-20 rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-100">
                    {categories[0]}
                  </span>
                )}
              </div>

              <h3 className="line-clamp-2 text-base font-bold leading-snug text-zinc-50 transition-colors group-hover:text-zinc-200">
                <Link
                  href={href}
                  className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {book.title}
                </Link>
              </h3>

              {showDescription && book.description && (
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                  {book.description}
                </p>
              )}

              {showDownloadCta && pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  <span>{downloadCtaLabel || tLabel('Download', 'تحميل')}</span>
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
        loadMoreLabel={tLabel('Load more books', 'عرض المزيد من الكتب')}
        itemNoun={tLabel('books', 'كتاب')}
      />
    </section>
  )
}
