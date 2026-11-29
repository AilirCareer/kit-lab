'use client'

import React, { useState, useMemo, useRef, useEffect } from 'react'
import Link from 'next/link'
import { BookOpen, Download } from 'lucide-react'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { isRtlLocale, tLabel } from '@/core/i18n'
import { BookCover } from '../shared/BookCover'
import {
  getBookCoverImage,
  getBookCategoryTitles,
  getBookHref,
  getBookPdfUrl,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'

export const DigitalGridStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    showCoverImage = true,
    title = tLabel('Library & Publications', 'دار نشر ومطبوعات'),
    books: initialBooks = [],
    libraryCategoriesList = [],
  } = props

  const [activeCategoryId, setActiveCategoryId] = useState<string | number>('all')
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)
  const rtl = isRtlLocale()

  const categoriesWithCounts = useMemo(() => {
    const countsMap = new Map<string | number, { id: string | number; title: string; count: number }>()

    libraryCategoriesList.forEach((cat) => {
      countsMap.set(cat.id, {
        id: cat.id,
        title: cat.title,
        count: 0,
      })
    })

    initialBooks.forEach((book) => {
      if (book.libraryCategories && Array.isArray(book.libraryCategories)) {
        book.libraryCategories.forEach((cat) => {
          const catId = typeof cat === 'object' && cat !== null ? cat.id : cat
          const catTitle =
            typeof cat === 'object' && cat !== null
              ? cat.title
              : tLabel(`Category ${cat}`, `تصنيف ${cat}`)
          if (catId != null) {
            const existing = countsMap.get(catId) || { id: catId, title: catTitle, count: 0 }
            existing.count += 1
            countsMap.set(catId, existing)
          }
        })
      }
    })

    return Array.from(countsMap.values()).filter((c) => c.count > 0)
  }, [initialBooks, libraryCategoriesList])

  const filteredBooks = useMemo(() => {
    if (activeCategoryId === 'all') return initialBooks

    return initialBooks.filter((book) => {
      if (!book.libraryCategories || !Array.isArray(book.libraryCategories)) return false
      return book.libraryCategories.some((cat) => {
        const catId = typeof cat === 'object' && cat !== null ? cat.id : cat
        return String(catId) === String(activeCategoryId)
      })
    })
  }, [initialBooks, activeCategoryId])

  const updateScrollButtons = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const scrolled = Math.abs(el.scrollLeft)
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    setCanPrev(scrolled > 10)
    setCanNext(scrolled < maxScroll - 10)
  }

  useEffect(() => {
    updateScrollButtons()
    const el = scrollContainerRef.current
    if (el) {
      el.addEventListener('scroll', updateScrollButtons, { passive: true })
      window.addEventListener('resize', updateScrollButtons)
      return () => {
        el.removeEventListener('scroll', updateScrollButtons)
        window.removeEventListener('resize', updateScrollButtons)
      }
    }
  }, [filteredBooks])

  const handleScroll = (direction: 'prev' | 'next') => {
    const el = scrollContainerRef.current
    if (!el) return
    const cardWidth = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 16 : 280
    const delta = cardWidth * 2
    const offset = rtl
      ? direction === 'next'
        ? -delta
        : delta
      : direction === 'next'
        ? delta
        : -delta
    el.scrollBy({ left: offset, behavior: 'smooth' })
  }

  const handleCategoryClick = (catId: string | number) => {
    setActiveCategoryId(catId)
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' })
    }
  }

  if (!initialBooks || initialBooks.length === 0) return null

  return (
    <section className="py-4 sm:py-6">
      {/* Header with Slider Controls */}
      <PortalSectionHeader
        title={title || tLabel('Library & Publications', 'دار نشر ومطبوعات')}
        icon={<BookOpen className="h-4 w-4" aria-hidden />}
        linkUrl="/books"
        linkText={tLabel('Full library', 'المكتبة الكاملة')}
        showSliderControls={filteredBooks.length > 3}
        onNext={() => handleScroll('next')}
        onPrev={() => handleScroll('prev')}
        canNext={canNext}
        canPrev={canPrev}
      />

      {/* Interactive Category Filter Tabs */}
      {categoriesWithCounts.length > 1 && (
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => handleCategoryClick('all')}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              activeCategoryId === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'border border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`}
          >
            <span>{tLabel('All', 'الكل')}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                activeCategoryId === 'all'
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {initialBooks.length}
            </span>
          </button>

          {categoriesWithCounts.map((cat) => {
            const isActive = String(activeCategoryId) === String(cat.id)
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <span>{cat.title}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Carousel */}
      <div
        ref={scrollContainerRef}
        className="flex gap-4 sm:gap-5 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scroll-smooth scrollbar-none"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {filteredBooks.map((book) => {
          const cover = getBookCoverImage(book)
          const href = getBookHref(book)
          const categories = getBookCategoryTitles(book)
          const pdfUrl = getBookPdfUrl(book)

          return (
            <article
              key={book.id}
              className="group w-[66vw] sm:w-[42vw] md:w-[30vw] lg:w-[calc(25%-0.95rem)] shrink-0 snap-start flex flex-col justify-between rounded-2xl border border-border bg-card p-3.5 shadow-sm transition-colors hover:border-foreground/25 hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-center overflow-hidden rounded-xl bg-muted/40 p-2">
                  <div className="w-full max-w-[170px] sm:max-w-[190px]">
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
                </div>

                {categories[0] && (
                  <span className="mb-1.5 inline-block rounded-md bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground line-clamp-1">
                    {categories[0]}
                  </span>
                )}

                <h3 className="line-clamp-2 text-xs sm:text-sm font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary">
                  <Link
                    href={href}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {book.title}
                  </Link>
                </h3>
              </div>

              <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-2">
                <Link
                  href={href}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-1 text-xs font-semibold text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden />
                  <span>{tLabel('Browse & read', 'تصفح وقراءة')}</span>
                </Link>

                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    title={tLabel('Download PDF', 'تحميل PDF')}
                    aria-label={tLabel(`Download ${book.title} PDF`, `تحميل PDF: ${book.title}`)}
                  >
                    <Download className="h-4 w-4" aria-hidden />
                  </a>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
