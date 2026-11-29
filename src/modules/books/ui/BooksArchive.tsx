import React from 'react'
import Link from 'next/link'

import { tLabel } from '@/core/i18n'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import { getBookCoverImage, getBookHref } from '@/modules/books/blocks/BooksBlock/shared/helpers'
import type { Book } from '@/payload-types'
import { getBookCategories } from './helpers'

export type BooksArchiveItem = Pick<
  Book,
  'id' | 'title' | 'slug' | 'description' | 'coverImage' | 'libraryCategories'
>

export const BooksArchive: React.FC<{ books: BooksArchiveItem[] }> = ({ books }) => {
  if (!books?.length) {
    return (
      <div className="container py-12 text-center text-muted-foreground">
        {tLabel('No books available at the moment.', 'لا توجد كتب متاحة حالياً.')}
      </div>
    )
  }

  return (
    <div className="container">
      <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {books.map((book) => {
          const fullBook = book as Book
          const href = getBookHref(book)
          const cover = getBookCoverImage(fullBook)
          const categories = getBookCategories(fullBook)

          return (
            <li key={book.id}>
              <article className="group flex flex-col">
                <div className="mb-4">
                  <BookCover
                    cover={cover}
                    title={book.title}
                    href={href}
                    showCoverImage
                    variant="default"
                    size="350px"
                    className="w-full transition-transform duration-300 group-hover:-translate-y-1"
                  />
                </div>

                {categories[0] && (
                  <span className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground">
                    {categories[0].title}
                  </span>
                )}

                <h2 className="text-base font-bold leading-snug text-foreground">
                  <Link
                    href={href}
                    className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {book.title}
                  </Link>
                </h2>

                {book.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {book.description}
                  </p>
                )}
              </article>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
