'use client'

import React from 'react'
import Link from 'next/link'
import { tLabel } from '@/core/i18n'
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
      className={`overflow-hidden rounded-3xl border px-5 py-12 sm:px-10 ${themeStyles.bg} ${themeStyles.shadow}`}
    >
      <BlockHeader {...props} dark={shelfTheme === 'darkWalnut'} />

      <div className="space-y-12">
        {rows.map((rowBooks, rowIndex) => (
          <div key={`shelf-row-${rowIndex}`} className="relative">
            <div
              className={`grid items-end gap-6 px-2 sm:gap-8 sm:px-6 ${bookGridColumnsClass(columns)}`}
            >
              {rowBooks.map((book) => {
                const cover = getBookCoverImage(book)
                const href = getBookHref(book)

                return (
                  <article
                    key={book.id}
                    className="group flex flex-col items-center text-center"
                  >
                    <div className="w-full max-w-[11.5rem] transition-transform duration-300 group-hover:-translate-y-2 sm:max-w-[13rem]">
                      <BookCover
                        cover={cover}
                        title={book.title}
                        href={href}
                        showCoverImage={showCoverImage}
                        variant="shelf"
                        size="280px"
                        className="w-full"
                      />
                    </div>

                    <div className="mt-3 max-w-[11.5rem] sm:max-w-[13rem]">
                      <h4
                        className={`line-clamp-2 text-sm font-bold leading-snug transition-colors ${themeStyles.titleHover}`}
                      >
                        <Link
                          href={href}
                          className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {book.title}
                        </Link>
                      </h4>
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="mt-4">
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
        loadMoreLabel={tLabel('Load more books', 'عرض المزيد من الكتب')}
        itemNoun={tLabel('books', 'كتاب')}
      />
    </section>
  )
}
