'use client'

import React, { useMemo, useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  BookOpen,
  Search,
  X,
  Download,
  BookMarked,
  Layers,
  ChevronRight,
  Home,
} from 'lucide-react'
import { tLabel } from '@/core/i18n'
import type { Book, LibraryCategory } from '@/payload-types'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import {
  getBookCoverImage,
  getBookHref,
  getBookPdfUrl,
} from '@/modules/books/blocks/BooksBlock/shared/helpers'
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

  const filteredBooks = useMemo(() => {
    return books.filter((book) => {
      if (selectedCategory !== 'all') {
        const catId = Number(selectedCategory)
        const cats = getBookCategories(book)
        const matchesCategory = cats.some((c) => c.id === catId || String(c.id) === selectedCategory)
        if (!matchesCategory) return false
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const titleMatch = (book.title || '').toLowerCase().includes(q)
        const descMatch = (book.description || '').toLowerCase().includes(q)
        if (!titleMatch && !descMatch) return false
      }

      return true
    })
  }, [books, selectedCategory, searchQuery])

  const activeCategoryObj = useMemo(() => {
    if (selectedCategory === 'all') return null
    return categories.find((c) => String(c.id) === String(selectedCategory)) || null
  }, [categories, selectedCategory])

  return (
    <div className="min-h-screen pb-28 pt-8">
      <div className="container">
        {/* Breadcrumb */}
        <nav
          aria-label={tLabel('Breadcrumb', 'مسار التصفح')}
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-1 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Home className="h-3.5 w-3.5" aria-hidden />
            <span>{tLabel('Home', 'الرئيسية')}</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 rtl:rotate-180" aria-hidden />
          <span className="px-1 font-semibold text-foreground">
            {tLabel('Library & Publications', 'دار نشر ومطبوعات')}
          </span>
          {activeCategoryObj && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 rtl:rotate-180" aria-hidden />
              <span className="px-1 font-semibold text-primary">
                {activeCategoryObj.title}
              </span>
            </>
          )}
        </nav>

        {/* Header Banner */}
        <div className="mb-10 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3.5 py-1 text-xs font-semibold text-secondary-foreground">
                <BookMarked className="h-3.5 w-3.5" aria-hidden />
                <span>{tLabel('Digital Library & Publications', 'المكتبة الرقمية والمطبوعات')}</span>
                <span className="h-1 w-1 rounded-full bg-muted-foreground" aria-hidden />
                <span>{tLabel(`${books.length} books available`, `${books.length} إصدار متوفر`)}</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl leading-tight">
                {tLabel('Library & Publications', 'دار نشر ومطبوعات')}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {tLabel(
                  'Browse and download digital books, editions, and publications available in the library.',
                  'تصفح وحمّل الإصدارات والكتب والوثائق الرقمية المتاحة في المكتبة.',
                )}
              </p>
            </div>

            {/* Live Search Input Box */}
            <div className="w-full shrink-0 lg:max-w-xs">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={tLabel('Search book titles...', 'ابحث في عناوين الكتب...')}
                  aria-label={tLabel('Search books', 'ابحث في عناوين الكتب')}
                  className="min-h-[44px] w-full rounded-2xl border border-border bg-background py-3 pe-11 ps-10 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-ring focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="absolute end-1 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={tLabel('Clear search', 'مسح البحث')}
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Category Filter Pills */}
        <div
          className="mb-10 flex flex-wrap items-center gap-2.5 border-b border-border pb-6 sm:gap-3"
          role="group"
          aria-label={tLabel('Filter by category', 'تصفية حسب التصنيف')}
        >
          <button
            type="button"
            onClick={() => handleCategorySelect('all')}
            className={cn(
              'inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
              selectedCategory === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <Layers className="h-4 w-4" aria-hidden />
            <span>{tLabel('All publications', 'جميع الإصدارات')}</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-bold',
                selectedCategory === 'all'
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {categoryCounts.all}
            </span>
          </button>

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
                    'inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
                  )}
                >
                  <span>{cat.title}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-bold',
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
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
          <div className="flex items-center gap-1.5">
            <span>{tLabel('Showing', 'عرض')}</span>
            <span className="font-bold text-foreground">{filteredBooks.length}</span>
            <span>{tLabel('of', 'من إجمالي')}</span>
            <span className="font-bold text-foreground">{books.length}</span>
            <span>{tLabel('books', 'كتاب')}</span>
          </div>

          {(selectedCategory !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all')
                setSearchQuery('')
                router.replace('/books', { scroll: false })
              }}
              className="min-h-[40px] rounded-md px-2 font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel('Reset filters', 'إعادة ضبط التصفية')}
            </button>
          )}
        </div>

        {/* Books Grid */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6 lg:grid-cols-4">
            {filteredBooks.map((book) => {
              const href = getBookHref(book)
              const cover = getBookCoverImage(book)
              const bookCats = getBookCategories(book)
              const pdfUrl = getBookPdfUrl(book)

              return (
                <article
                  key={book.id}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-3.5 shadow-sm transition-colors hover:border-foreground/25 hover:shadow-md sm:p-5"
                >
                  <div>
                    <div className="mb-4 overflow-hidden rounded-xl bg-muted/40">
                      <BookCover
                        cover={cover}
                        title={book.title}
                        href={href}
                        showCoverImage
                        variant="shelf"
                        size="400px"
                        className="w-full"
                      />
                    </div>

                    {bookCats[0] && (
                      <span className="mb-2 inline-block rounded-md bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                        {bookCats[0].title}
                      </span>
                    )}

                    <h2 className="line-clamp-2 text-sm font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary sm:text-base">
                      <Link
                        href={href}
                        className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {book.title}
                      </Link>
                    </h2>

                    {book.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {book.description}
                      </p>
                    )}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
                    <Link
                      href={href}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden />
                      <span>{tLabel('Read book', 'قراءة الكتاب')}</span>
                    </Link>

                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        title={tLabel('Download PDF', 'تحميل نسخة PDF')}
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
        ) : (
          /* Empty State */
          <div className="rounded-3xl border border-dashed border-border p-12 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground/40" aria-hidden />
            <h3 className="text-lg font-bold text-foreground">
              {tLabel('No books found', 'لم يتم العثور على أي كتب')}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {tLabel(
                'No books match your current search or filter criteria.',
                'لا توجد كتب تطابق معايير البحث أو التصفية الحالية.',
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all')
                setSearchQuery('')
                router.replace('/books', { scroll: false })
              }}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel(`Show all books (${books.length})`, `عرض جميع الكتب (${books.length})`)}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
