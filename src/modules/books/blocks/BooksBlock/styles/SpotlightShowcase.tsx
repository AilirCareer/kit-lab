'use client'

import React from 'react'
import { Download } from 'lucide-react'
import { Media } from '@/components/Media'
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

  const leadBook = booksList[0]
  const secondaryBooks = booksList.slice(1)
  const leadCover = leadBook ? getBookCoverImage(leadBook) : null
  const leadPdfUrl = leadBook ? getBookPdfUrl(leadBook) : null
  const leadHref = leadBook ? getBookHref(leadBook) : null
  const leadCategories = leadBook ? getBookCategoryTitles(leadBook) : []

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {leadBook && (
        <div className="relative mb-12 overflow-hidden rounded-3xl border border-border/60 bg-zinc-950 text-white shadow-2xl">
          {/* Blurred cover backdrop */}
          {showCoverImage && leadCover && (
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <Media
                resource={leadCover}
                fill
                size="100vw"
                pictureClassName="absolute inset-0 h-full w-full"
                imgClassName="object-cover scale-110 opacity-40 blur-2xl"
                className="absolute inset-0 h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-zinc-950 via-zinc-950/85 to-zinc-950/40" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,_rgba(245,200,120,0.12),_transparent_50%)]" />
            </div>
          )}
          {(!showCoverImage || !leadCover) && (
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,_rgba(245,200,120,0.15),_transparent_55%),linear-gradient(to_bottom,_#18181b,_#09090b)]"
              aria-hidden
            />
          )}

          <div className="relative z-10 flex flex-col items-center gap-10 p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="w-52 shrink-0 transition-transform duration-500 hover:-translate-y-1 hover:rotate-[-1deg] sm:w-60">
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
              <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
                <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
                  <span>كتاب مميز</span>
                </span>
                {leadCategories[0] && (
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80">
                    {leadCategories[0]}
                  </span>
                )}
              </div>

              <h3 className="text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                <Link
                  href={leadHref || '#'}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  {leadBook.title}
                </Link>
              </h3>

              {showDescription && leadBook.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-zinc-300 line-clamp-3 sm:text-base">
                  {leadBook.description}
                </p>
              )}

              {showDownloadCta && leadPdfUrl && (
                <div className="pt-2">
                  <a
                    href={leadPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 rounded-xl bg-white px-6 py-3 text-sm font-bold text-zinc-950 shadow-lg transition-all hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    <span>{downloadCtaLabel || 'تحميل (PDF)'}</span>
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
                <div className="mb-3 transition-transform duration-500 group-hover:-translate-y-1">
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
                <h4 className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2">
                  <Link
                    href={href}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {book.title}
                  </Link>
                </h4>
                {showDownloadCta && pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <Download className="h-3 w-3" aria-hidden />
                    <span>تحميل</span>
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
      />
    </section>
  )
}
