'use client'

import React from 'react'
import { Download } from 'lucide-react'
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
    downloadCtaLabel = 'تحميل مجاناً (PDF)',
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
    <section
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 px-5 py-12 text-white shadow-2xl sm:px-10"
      dir="rtl"
      lang="ar"
    >
      {/* Warm ambient — no indigo neon */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,_rgba(245,180,80,0.12),_transparent_50%),radial-gradient(ellipse_at_90%_100%,_rgba(120,90,50,0.1),_transparent_45%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,_transparent,_rgba(0,0,0,0.35))]"
        aria-hidden
      />

      <div className="relative z-10">
        <BlockHeader {...props} />

        <div className={`grid gap-x-5 gap-y-10 ${bookGridColumnsClass(columns)}`}>
          {booksList.map((book) => {
            const cover = getBookCoverImage(book)
            const pdfUrl = getBookPdfUrl(book)
            const href = getBookHref(book)
            const categories = getBookCategoryTitles(book)

            return (
              <article key={book.id} className="group flex flex-col">
                <div className="relative mb-4 transition-transform duration-500 ease-out group-hover:-translate-y-2">
                  <BookCover
                    cover={cover}
                    title={book.title}
                    href={href}
                    showCoverImage={showCoverImage}
                    variant="default"
                    size="300px"
                    className="w-full ring-1 ring-white/10 transition-[box-shadow,ring-color] duration-500 group-hover:ring-amber-400/30 group-hover:shadow-[0_20px_50px_-15px_rgba(245,180,80,0.25)]"
                  />

                  {categories[0] && (
                    <span className="absolute top-3 start-3 z-20 rounded-md border border-amber-400/25 bg-black/55 px-2.5 py-1 text-[10px] font-bold text-amber-100 backdrop-blur-sm">
                      {categories[0]}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold leading-snug text-white transition-colors group-hover:text-amber-200 line-clamp-2">
                  <Link
                    href={href}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                  >
                    {book.title}
                  </Link>
                </h3>

                {showDescription && book.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                    {book.description}
                  </p>
                )}

                {showDownloadCta && pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-zinc-200 transition-colors hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    <span>{downloadCtaLabel || 'تحميل'}</span>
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
      </div>
    </section>
  )
}
