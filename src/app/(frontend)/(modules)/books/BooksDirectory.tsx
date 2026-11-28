'use client'

import React, { useMemo, useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  BookOpen,
  Search,
  SlidersHorizontal,
  X,
  Download,
  BookMarked,
  Layers,
  ChevronLeft,
  Home,
} from 'lucide-react'
import type { Book, LibraryCategory, Media as MediaType } from '@/payload-types'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import { getBookCoverImage, getBookHref, getBookPdfUrl } from '@/modules/books/blocks/BooksBlock/shared/helpers'
import { getBookCategories } from '@/modules/books/ui/helpers'
import { cn } from '@/core/utilities/ui'

type Props = {
  books: Book[]
  categories: LibraryCategory[]
}

export const BooksDirectory: React.FC<Props> = ({ books, categories }) => {
  const searchParams = useSearchParams()
  const router = useRouter()

  const initialCat = searchParams.get('category') || 'all'
  const initialSearch = searchParams.get('q') || ''

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat)
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch)

  // Sync state if URL searchParams change
  useEffect(() => {
    const cat = searchParams.get('category') || 'all'
    const q = searchParams.get('q') || ''
    setSelectedCategory(cat)
    setSearchQuery(q)
  }, [searchParams])

  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId)
    const params = new URLSearchParams(searchParams.toString())
    if (catId === 'all') {
      params.delete('category')
    } else {
      params.set('category', catId)
    }
    router.replace(`/books?${params.toString()}`, { scroll: false })
  }

  const handleSearchChange = (val: string) => {
    setSearchQuery(val)
    const params = new URLSearchParams(searchParams.toString())
    if (val.trim()) {
      params.set('q', val.trim())
    } else {
      params.delete('q')
    }
    router.replace(`/books?${params.toString()}`, { scroll: false })
  }

  // Calculate book counts per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string | number, number> = { all: books.length }
    categories.forEach((cat) => {
      counts[cat.id] = 0
    })

    books.forEach((book) => {
      const cats = getBookCategories(book)
      cats.forEach((c) => {
        if (counts[c.id] !== undefined) {
          counts[c.id]++
        }
      })
    })

    return counts
  }, [books, categories])

  // Filter books based on category and search query
  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      // Category filter
      if (selectedCategory !== 'all') {
        const catId = Number(selectedCategory)
        const cats = getBookCategories(book)
        const matchesCategory = cats.some((c) => c.id === catId)
        if (!matchesCategory) return false
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const titleMatch = (book.title || '').toLowerCase().includes(q)
        const descMatch = (book.description || '').toLowerCase().includes(q)
        if (!titleMatch && !descMatch) return false
      }

      return true
    })
  }, [books, selectedCategory, searchQuery])

  // Active category object
  const activeCategoryObj = useMemo(() => {
    if (selectedCategory === 'all') return null
    return categories.find((c) => String(c.id) === String(selectedCategory)) || null
  }, [categories, selectedCategory])

  return (
    <div className="min-h-screen pb-28 pt-8" dir="rtl" lang="ar">
      <div className="container">
        {/* Breadcrumb */}
        <nav
          aria-label="مسار التصفح"
          className="mb-6 flex items-center gap-2 text-xs font-medium text-muted-foreground"
        >
          <Link
            href="/"
            className="flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            <span>الرئيسية</span>
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
          <span className="font-semibold text-foreground">دار نشر ومطبوعات</span>
          {activeCategoryObj && (
            <>
              <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
              <span className="font-semibold text-[#6a0000] dark:text-red-400">
                {activeCategoryObj.title}
              </span>
            </>
          )}
        </nav>

        {/* Grand Royal Header Banner */}
        <div className="relative mb-10 overflow-hidden rounded-3xl border border-border/80 bg-card p-6 sm:p-10 shadow-xl">
          {/* Ambient Lighting */}
          <div className="pointer-events-none absolute -top-20 right-0 h-72 w-72 rounded-full bg-[#6a0000]/15 dark:bg-red-900/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-0 h-64 w-64 rounded-full bg-[#6a0000]/10 dark:bg-red-950/15 blur-3xl" />

          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#6a0000]/20 bg-[#6a0000]/10 px-3.5 py-1 text-xs font-bold text-[#6a0000] dark:text-red-400">
                <BookMarked className="h-3.5 w-3.5" />
                <span>المكتبة الرقمية والمطبوعات</span>
                <span className="h-1 w-1 rounded-full bg-[#6a0000] dark:bg-red-400" />
                <span>{books.length} إصدار متوفر</span>
              </div>

              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight leading-tight">
                دار نشر ومطبوعات
              </h1>

              <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                تصفح وحمّل الإصدارات والكتب والوثائق الرقمية المتاحة في المكتبة.
              </p>
            </div>

            {/* Live Search Input Box */}
            <div className="w-full lg:max-w-xs shrink-0">
              <div className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="ابحث في عناوين الكتب..."
                  className="w-full rounded-2xl border border-border bg-muted/60 px-4 py-3.5 pr-11 text-sm text-foreground outline-none transition-all focus:border-[#6a0000] focus:bg-background focus:ring-2 focus:ring-[#6a0000]/15"
                />
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="مسح البحث"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Category Filter Pills */}
        <div className="mb-10 flex flex-wrap items-center gap-2.5 sm:gap-3 border-b border-border/60 pb-6">
          {/* "All" Tab */}
          <button
            type="button"
            onClick={() => handleCategorySelect('all')}
            className={cn(
              'flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs',
              selectedCategory === 'all'
                ? 'bg-[#6a0000] text-white shadow-md shadow-[#6a0000]/20 scale-105'
                : 'bg-muted/70 text-foreground hover:bg-muted hover:text-[#6a0000] border border-border/60',
            )}
          >
            <Layers className="h-4 w-4" />
            <span>جميع الإصدارات</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-bold',
                selectedCategory === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-background text-muted-foreground',
              )}
            >
              {categoryCounts.all}
            </span>
          </button>

          {/* Dynamic Categories */}
          {categories
            .filter((cat) => (categoryCounts[cat.id] || 0) > 0)
            .map((cat) => {
              const isActive = String(selectedCategory) === String(cat.id)
              const count = categoryCounts[cat.id] || 0

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(String(cat.id))}
                  className={cn(
                    'flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all shadow-2xs',
                    isActive
                      ? 'bg-[#6a0000] text-white shadow-md shadow-[#6a0000]/20 scale-105'
                      : 'bg-muted/70 text-foreground hover:bg-muted hover:text-[#6a0000] border border-border/60',
                  )}
                >
                  <span>{cat.title}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-bold',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-background text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
        </div>

        {/* Results Header Count */}
        <div className="mb-6 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <span>عرض</span>
            <span className="font-bold text-foreground">{filteredBooks.length}</span>
            <span>كتاب من إجمالي</span>
            <span className="font-bold text-foreground">{books.length}</span>
          </div>

          {(selectedCategory !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all')
                setSearchQuery('')
                router.replace('/books', { scroll: false })
              }}
              className="font-bold text-[#6a0000] hover:underline dark:text-red-400"
            >
              إعادة ضبط التصفية
            </button>
          )}
        </div>

        {/* Books Grid */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 lg:grid-cols-4 xl:grid-cols-4">
            {filteredBooks.map((book) => {
              const href = getBookHref(book)
              const cover = getBookCoverImage(book)
              const bookCats = getBookCategories(book)
              const pdfUrl = getBookPdfUrl(book)

              return (
                <article
                  key={book.id}
                  className="group flex flex-col justify-between rounded-3xl border border-border/60 bg-card p-3.5 sm:p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6a0000]/30 hover:shadow-xl hover:shadow-[#6a0000]/5"
                >
                  <div>
                    {/* 3D Realistic Book Cover */}
                    <div className="mb-4 overflow-hidden rounded-2xl bg-muted/30">
                      <BookCover
                        cover={cover}
                        title={book.title}
                        href={href}
                        showCoverImage
                        variant="shelf"
                        size="400px"
                        className="w-full transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    {/* Category Pill */}
                    {bookCats[0] && (
                      <span className="mb-2 inline-block rounded-lg bg-[#6a0000]/[0.08] px-2.5 py-1 text-[11px] font-bold text-[#6a0000] dark:bg-red-400/10 dark:text-red-300">
                        {bookCats[0].title}
                      </span>
                    )}

                    {/* Book Title */}
                    <h2 className="text-sm sm:text-base font-bold leading-snug text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400 transition-colors line-clamp-2">
                      <Link href={href}>{book.title}</Link>
                    </h2>

                    {/* Book Description Snippet */}
                    {book.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {book.description}
                      </p>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-4 flex items-center gap-2 border-t border-border/50 pt-3">
                    <Link
                      href={href}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#6a0000] px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 shadow-xs"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>قراءة الكتاب</span>
                    </Link>

                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        title="تحميل نسخة PDF"
                        aria-label="تحميل PDF"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="rounded-3xl border border-dashed border-border p-12 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground/40" />
            <h3 className="text-lg font-bold text-foreground">لم يتم العثور على أي كتب</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              لا توجد كتب تطابق معايير البحث أو التصفية الحالية.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all')
                setSearchQuery('')
                router.replace('/books', { scroll: false })
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#6a0000] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[#520000]"
            >
              عرض جميع الكتب (71 كتاب)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
