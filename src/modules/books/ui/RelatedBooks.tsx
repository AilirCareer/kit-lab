import React from 'react'
import Link from 'next/link'
import { BookOpen, ChevronRight } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import type { Book } from '@/payload-types'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import {
  getBookCategories,
  getBookCoverImage,
  getBookHref,
} from '@/modules/books/blocks/BooksBlock/shared/helpers'

export const RelatedBooks: React.FC<{ books: Book[] }> = ({ books }) => {
  if (!books || books.length === 0) return null

  return (
    <section className="border-t border-border py-12 sm:py-16">
      <div className="container">
        {/* Section Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {tLabel('Digital Library', 'المكتبة الرقمية')}
            </span>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-foreground">
              {tLabel('More books you may like', 'إصدارات وكتب أخرى قد تهمك')}
            </h2>
          </div>

          <Link
            href="/books"
            className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{tLabel('Browse all books', 'استكشف كافة الكتب')}</span>
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
          </Link>
        </div>

        {/* Books Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {books.map((item) => {
            const cover = getBookCoverImage(item)
            const cats = getBookCategories(item)
            const href = getBookHref(item)

            return (
              <div
                key={item.id || item.slug}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-3.5 sm:p-4 transition-colors hover:border-foreground/25 hover:shadow-md"
              >
                <div>
                  <div className="mx-auto mb-3 w-28 sm:w-36 md:w-40 transition-transform duration-300 group-hover:-translate-y-1">
                    <BookCover
                      cover={cover}
                      title={item.title}
                      href={href}
                      showCoverImage
                      variant="default"
                      size="300px"
                      className="w-full"
                    />
                  </div>

                  {cats[0] && (
                    <span className="mb-1.5 inline-block text-[11px] font-semibold text-muted-foreground">
                      {cats[0].title}
                    </span>
                  )}

                  <Link
                    href={href}
                    className="block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <h3 className="line-clamp-2 text-xs sm:text-sm font-bold text-card-foreground transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                  </Link>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden />
                    <span>{tLabel('Browse', 'تصفح')}</span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-primary transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
