import React from 'react'
import Link from 'next/link'
import { BookOpen, ChevronLeft } from 'lucide-react'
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
    <section className="border-t border-border/80 py-12 sm:py-16" dir="rtl" lang="ar">
      <div className="container">
        {/* Section Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              المكتبة الرقمية
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-foreground">
              إصدارات وكتب أخرى قد تهمك
            </h2>
          </div>

          <Link
            href="/books"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary hover:underline"
          >
            <span>استكشف كافة الكتب</span>
            <ChevronLeft className="h-4 w-4" />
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
                className="group flex flex-col justify-between rounded-2xl border border-border/70 bg-card p-3.5 sm:p-4 transition-all duration-300 hover:border-primary/40 hover:shadow-lg"
              >
                <div>
                  <div className="mx-auto mb-3 w-28 sm:w-36 md:w-40 transition-transform duration-300 group-hover:-translate-y-1">
                    <BookCover
                      cover={cover}
                      title={item.title}
                      href={href}
                      showCoverImage
                      variant="hero"
                      size="300px"
                      className="w-full"
                    />
                  </div>

                  {cats[0] && (
                    <span className="mb-1.5 inline-block text-[11px] font-bold text-primary">
                      {cats[0].title}
                    </span>
                  )}

                  <Link href={href} className="block">
                    <h3 className="line-clamp-2 text-xs sm:text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                      {item.title}
                    </h3>
                  </Link>
                </div>

                <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-primary" />
                    <span>تصفح</span>
                  </span>
                  <ChevronLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 text-primary" />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
