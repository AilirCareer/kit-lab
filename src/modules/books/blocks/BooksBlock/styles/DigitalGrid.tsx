'use client'

import React, { useState, useMemo, useRef, useEffect } from 'react'
import Link from 'next/link'
import { BookOpen, Download } from 'lucide-react'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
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
    title = 'دار نشر ومطبوعات',
    books: initialBooks = [],
    libraryCategoriesList = [],
  } = props

  const [activeCategoryId, setActiveCategoryId] = useState<string | number>('all')
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(true)
  const [canScrollRight, setCanScrollRight] = useState(false)

  // Extract all categories with their actual book counts
  const categoriesWithCounts = useMemo(() => {
    const countsMap = new Map<string | number, { id: string | number; title: string; count: number }>()

    // Preset known categories from list if available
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
          const catTitle = typeof cat === 'object' && cat !== null ? cat.title : `تصنيف ${cat}`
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

  // Filter books based on active category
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

  // Check scroll state for slider arrows
  const updateScrollButtons = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const scrollLeft = Math.abs(el.scrollLeft)
    const maxScroll = el.scrollWidth - el.clientWidth
    setCanScrollRight(scrollLeft > 10)
    setCanScrollLeft(scrollLeft < maxScroll - 10)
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
    // In RTL browsers: next scrolls left (negative), prev scrolls right (positive)
    const offset = direction === 'next' ? -cardWidth * 2 : cardWidth * 2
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
    <section className="py-4 sm:py-6" dir="rtl" lang="ar">
      {/* Header with Slider Controls */}
      <PortalSectionHeader
        title={title || 'دار نشر ومطبوعات'}
        icon={<BookOpen className="h-4 w-4" />}
        linkUrl="/books"
        linkText="المكتبة الكاملة"
        showSliderControls={filteredBooks.length > 3}
        onNext={() => handleScroll('next')}
        onPrev={() => handleScroll('prev')}
        canNext={canScrollLeft}
        canPrev={canScrollRight}
      />

      {/* Interactive Category Filter Tabs */}
      {categoriesWithCounts.length > 1 && (
        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => handleCategoryClick('all')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              activeCategoryId === 'all'
                ? 'bg-[#6a0000] text-white shadow-sm ring-2 ring-[#6a0000]/20'
                : 'border border-border/70 bg-card/60 text-muted-foreground hover:border-[#6a0000]/40 hover:bg-card hover:text-foreground'
            }`}
          >
            <span>الكل</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                activeCategoryId === 'all'
                  ? 'bg-white/20 text-white font-black'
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#6a0000] text-white shadow-sm ring-2 ring-[#6a0000]/20'
                    : 'border border-border/70 bg-card/60 text-muted-foreground hover:border-[#6a0000]/40 hover:bg-card hover:text-foreground'
                }`}
              >
                <span>{cat.title}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    isActive
                      ? 'bg-white/20 text-white font-black'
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

      {/* Smooth Carousel (Touch Swipe for Mobile & Arrows for Desktop) */}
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
              className="w-[66vw] sm:w-[42vw] md:w-[30vw] lg:w-[calc(25%-0.95rem)] shrink-0 snap-start flex flex-col justify-between rounded-2xl border border-border/60 bg-card/60 p-3.5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6a0000]/35 hover:shadow-lg backdrop-blur-sm"
            >
              <div>
                {/* 3D Realistic Book Cover */}
                <div className="mb-3 overflow-hidden rounded-xl bg-muted/30 p-2 flex items-center justify-center">
                  <div className="w-full max-w-[170px] sm:max-w-[190px]">
                    <BookCover
                      cover={cover}
                      title={book.title}
                      href={href}
                      showCoverImage={showCoverImage}
                      variant="shelf"
                      size="280px"
                      className="w-full transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                </div>

                {/* Category Badge */}
                {categories[0] && (
                  <span className="mb-1.5 inline-block rounded-md bg-[#6a0000]/[0.08] px-2 py-0.5 text-[10px] font-bold text-[#6a0000] dark:bg-red-400/10 dark:text-red-300 line-clamp-1">
                    {categories[0]}
                  </span>
                )}

                {/* Title */}
                <h3 className="text-xs sm:text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-2">
                  <Link href={href}>{book.title}</Link>
                </h3>
              </div>

              {/* Action Buttons: Read & Download PDF */}
              <div className="mt-3 pt-2.5 border-t border-border/40 flex items-center justify-between">
                <Link
                  href={href}
                  className="text-xs font-bold text-[#6a0000] dark:text-red-400 hover:underline inline-flex items-center gap-1"
                >
                  <BookOpen className="h-3 w-3" />
                  <span>تصفح وقراءة</span>
                </Link>

                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    title="تحميل PDF"
                  >
                    <Download className="h-3.5 w-3.5" />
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
