'use client'

import React from 'react'
import Link from 'next/link'
import { BlockHeader } from '../../../../../blocks/portal/PostsBlock/shared/BlockHeader'
import { PaginationControls } from '../../../../../blocks/portal/PostsBlock/shared/PaginationControls'
import { BookCover } from '../shared/BookCover'
import {
  bookGridColumnsClass,
  getBookCoverImage,
  getBookHref,
  shelfThemeClasses,
} from '../shared/helpers'
import { useBooksLoadMore } from '../shared/useBooksLoadMore'
import type { StyleComponentProps } from '../shared/types'
import type { Book } from '@/payload-types'

export const WoodenShelfStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    shelfTheme = 'oakWood',
    columns = '4',
    showCoverImage = true,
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

  const themeStyles = shelfThemeClasses(shelfTheme)

  if (!booksList || booksList.length === 0) return null

  const colsNum = parseInt(columns || '4', 10)
  const rows: Book[][] = []
  for (let i = 0; i < booksList.length; i += colsNum) {
    rows.push(booksList.slice(i, i + colsNum))
  }

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border px-5 py-12 sm:px-10 ${themeStyles.bg} ${themeStyles.shadow}`}
      dir="rtl"
      lang="ar"
    >
      <div className={`pointer-events-none absolute inset-0 ${themeStyles.ambient}`} aria-hidden />

      <div className="relative z-10">
        <BlockHeader {...props} />

        <div className="space-y-14">
          {rows.map((rowBooks, rowIndex) => (
            <div key={`shelf-row-${rowIndex}`} className="relative">
              <div
                className={`relative z-10 grid items-end gap-6 px-2 sm:gap-8 sm:px-6 ${bookGridColumnsClass(columns)}`}
              >
                {rowBooks.map((book) => {
                  const cover = getBookCoverImage(book)
                  const href = getBookHref(book)

                  return (
                    <article
                      key={book.id}
                      className="group flex flex-col items-center text-center"
                    >
                      <div className="w-full max-w-[11.5rem] transition-transform duration-500 ease-out group-hover:-translate-y-3 group-hover:rotate-[-1.5deg] sm:max-w-[13rem]">
                        <BookCover
                          cover={cover}
                          title={book.title}
                          href={href}
                          showCoverImage={showCoverImage}
                          variant="shelf"
                          size="280px"
                          className="w-full transition-shadow duration-500 group-hover:shadow-[12px_22px_40px_rgba(0,0,0,0.7)]"
                        />
                      </div>

                      <div className="mt-3 max-w-[11.5rem] space-y-0.5 sm:max-w-[13rem]">
                        <h4
                          className={`text-sm font-bold leading-snug line-clamp-2 transition-colors ${themeStyles.titleHover}`}
                        >
                          <Link
                            href={href}
                            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {book.title}
                          </Link>
                        </h4>
                      </div>
                    </article>
                  )
                })}
              </div>

              <div className="relative mt-4">
                <div className={`w-full rounded-sm ${themeStyles.shelfLedge}`} />
                <div className={`w-full rounded-b-sm ${themeStyles.shelfFace}`} />
              </div>
            </div>
          ))}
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
