'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Download,
  ChevronLeft,
  Home,
  Bookmark,
  Share2,
  Copy,
  Check,
  MessageCircle,
  Send,
  Calendar,
  FileText,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

import { Media } from '@/components/Media'
import type { Book } from '@/payload-types'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import {
  getBookCategories,
  getBookCoverImage,
  getBookPdfUrl,
  getBookReaderMode,
  getBookFileSize,
  formatBookDate,
  getBookModeLabel,
  getBookPageImages,
} from './helpers'
import { isArticleBookmarked, toggleArticleBookmark } from '@/core/utilities/bookmarks'
import { ArticleSearchHighlighter } from '@/components/Search/ArticleSearchHighlighter'
import { cn } from '@/core/utilities/ui'

export const BookHero: React.FC<{ book: Book }> = ({ book }) => {
  const cover = getBookCoverImage(book)
  const categories = getBookCategories(book)
  const pdfUrl = getBookPdfUrl(book)
  const mode = getBookReaderMode(book)
  const canRead = mode !== 'none'
  const fileSize = getBookFileSize(book)
  const modeLabel = getBookModeLabel(mode)
  const pageImages = getBookPageImages(book)
  const dateFormatted = formatBookDate(book.updatedAt || book.createdAt)

  // Interactive states
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [bookmarkFeedback, setBookmarkFeedback] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isDescExpanded, setIsDescExpanded] = useState(false)

  const isLongDescription = (book.description?.length || 0) > 220

  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : `/books/${encodeURIComponent(book.slug || '')}`

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('highlight') || params.get('q')) {
        setIsDescExpanded(true)
      }
    }
  }, [])

  useEffect(() => {
    if (book.slug) {
      setIsBookmarked(isArticleBookmarked(book.slug))
    }

    const handleBookmarksChanged = (e: any) => {
      if (e.detail?.slug === book.slug) {
        setIsBookmarked(e.detail.isBookmarked)
      }
    }

    window.addEventListener('bookmarks-changed', handleBookmarksChanged)
    return () => window.removeEventListener('bookmarks-changed', handleBookmarksChanged)
  }, [book.slug])

  const handleBookmarkToggle = () => {
    if (!book.slug) return
    const nextState = toggleArticleBookmark({
      slug: book.slug,
      title: book.title,
      url: currentUrl,
    })
    setIsBookmarked(nextState)
    setBookmarkFeedback(nextState ? 'تم الحفظ في المفضلة' : 'تمت الإزالة')
    setTimeout(() => setBookmarkFeedback(null), 2500)
  }

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const handleShareWhatsApp = () => {
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(book.title + ' ' + currentUrl)}`,
      '_blank',
    )
  }

  const handleShareTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(book.title)}`,
      '_blank',
    )
  }

  const handleShareX = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(book.title)}&url=${encodeURIComponent(currentUrl)}`,
      '_blank',
    )
  }

  return (
    <section
      className="relative overflow-hidden pt-4 pb-12 sm:pt-6 sm:pb-16"
      dir="rtl"
      lang="ar"
    >
      {/* Atmospheric Ambient Cover Wash */}
      {cover && (
        <div className="pointer-events-none absolute inset-0 -top-24 select-none opacity-25 dark:opacity-20 blur-3xl" aria-hidden>
          <Media
            resource={cover}
            fill
            size="100vw"
            pictureClassName="absolute inset-0 h-full w-full"
            imgClassName="object-cover scale-125"
            className="absolute inset-0 h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
        </div>
      )}

      <div className="container relative z-10">
        {/* Breadcrumbs Navigation */}
        <nav
          aria-label="مسار التصفح"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:mb-8"
        >
          <Link
            href="/"
            className="flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <Home className="h-3.5 w-3.5" />
            <span>الرئيسية</span>
          </Link>

          <ChevronLeft className="h-3 w-3 text-muted-foreground/60" />

          <Link
            href="/books"
            className="transition-colors hover:text-foreground"
          >
            المكتبة الرقمية
          </Link>

          {categories[0] && (
            <>
              <ChevronLeft className="h-3 w-3 text-muted-foreground/60" />
              <Link
                href={`/books?category=${categories[0].id}`}
                className="transition-colors hover:text-foreground"
              >
                {categories[0].title}
              </Link>
            </>
          )}

          <ChevronLeft className="h-3 w-3 text-muted-foreground/60" />

          <span className="truncate max-w-[200px] sm:max-w-xs font-medium text-foreground">
            {book.title}
          </span>
        </nav>

        {/* Main Hero Grid */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,280px)_1fr] lg:items-start lg:gap-12 xl:grid-cols-[minmax(0,320px)_1fr]">
          {/* Book Presentation Column */}
          <div className="flex flex-col items-center lg:items-start">
            <div className="group/hero-book relative w-48 sm:w-56 md:w-64 lg:w-72 transition-transform duration-500 hover:-translate-y-1.5">
              {/* Soft Drop Ambient Glow */}
              <div
                className="pointer-events-none absolute -inset-2 rounded-2xl bg-primary/20 opacity-0 blur-xl transition-opacity duration-500 group-hover/hero-book:opacity-70 dark:bg-primary/30"
                aria-hidden
              />

              <div className="relative">
                <BookCover
                  cover={cover}
                  title={book.title}
                  showCoverImage
                  variant="hero"
                  size="600px"
                  className="w-full rounded-xl ring-1 ring-black/10 dark:ring-white/15"
                />

                {/* Subtle spine edge accent */}
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 z-30 w-3 bg-gradient-to-l from-black/40 via-white/10 to-transparent rounded-r-xl"
                  aria-hidden
                />
              </div>

              {/* Cover Subtitle / Indicator */}
              <div className="mt-3.5 flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground lg:justify-start">
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>{modeLabel}</span>
                {fileSize && (
                  <>
                    <span className="text-muted-foreground/40">•</span>
                    <span>{fileSize}</span>
                  </>
                )}
                {mode === 'images' && pageImages.length > 0 && (
                  <>
                    <span className="text-muted-foreground/40">•</span>
                    <span>{pageImages.length} صفحة</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Book Details Column */}
          <div className="flex min-w-0 flex-col gap-5">
            {/* Category Badges & Meta Tags */}
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/books?category=${cat.id}`}
                  className="inline-flex items-center rounded-lg border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {cat.title}
                </Link>
              ))}

              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{modeLabel}</span>
              </span>

              {dateFormatted && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{dateFormatted}</span>
                </span>
              )}
            </div>

            {/* Book Title */}
            <h1
              data-search-highlight-area="true"
              className="text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl leading-snug sm:leading-tight"
            >
              {book.title}
            </h1>

            {/* Book Synopsis / Description */}
            {book.description && (
              <div className="relative rounded-2xl border border-border/80 bg-card/60 p-4 sm:p-5 backdrop-blur-sm">
                <p
                  data-search-highlight-area="true"
                  className={cn(
                    'text-sm sm:text-base leading-relaxed text-foreground/90 whitespace-pre-line transition-all duration-300',
                    !isDescExpanded && isLongDescription && 'line-clamp-4',
                  )}
                >
                  {book.description}
                </p>

                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer focus-visible:outline-none"
                  >
                    {isDescExpanded ? (
                      <>
                        <span>إخفاء النص الكامل</span>
                        <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        <span>قراءة النبذة كاملة</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {canRead && (
                <a
                  href="#reader"
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary px-6 py-3 text-sm font-black text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:shadow-lg active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden />
                  <span>ابدأ القراءة الآن</span>
                </a>
              )}

              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-bold text-foreground transition-all hover:bg-muted hover:border-border/90 active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Download className="h-4 w-4 text-primary" aria-hidden />
                  <span>تحميل PDF</span>
                  {fileSize && (
                    <span className="text-xs text-muted-foreground">({fileSize})</span>
                  )}
                </a>
              )}
            </div>

            {/* Sharing & Bookmark Toolbar */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4 text-xs text-muted-foreground">
              {/* Share Channels */}
              <div className="flex items-center gap-1.5">
                <span className="me-1 hidden text-xs font-semibold text-muted-foreground sm:inline-block">
                  مشاركة:
                </span>

                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-emerald-500 hover:text-emerald-600 cursor-pointer"
                  title="مشاركة عبر واتساب"
                  aria-label="مشاركة عبر واتساب"
                >
                  <MessageCircle className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleShareTelegram}
                  className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-sky-500 hover:text-sky-600 cursor-pointer"
                  title="مشاركة عبر تيليجرام"
                  aria-label="مشاركة عبر تيليجرام"
                >
                  <Send className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleShareX}
                  className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-foreground cursor-pointer"
                  title="مشاركة عبر منصة X"
                  aria-label="مشاركة عبر منصة X"
                >
                  <span className="font-mono text-xs font-black">𝕏</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={cn(
                    'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition-colors cursor-pointer',
                    copied
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                      : 'border-border bg-card hover:bg-muted text-foreground',
                  )}
                  title="نسخ رابط الكتاب"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copied ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                </button>
              </div>

              {/* Bookmark Toggle */}
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={handleBookmarkToggle}
                  className={cn(
                    'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                    isBookmarked
                      ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'border-border bg-card hover:bg-muted text-foreground',
                  )}
                  title={
                    isBookmarked
                      ? 'تم الحفظ في المفضلة (اضغط للإزالة)'
                      : 'حفظ الكتاب في المفضلة للقراءة لاحقاً'
                  }
                >
                  <Bookmark
                    className={cn(
                      'h-4 w-4',
                      isBookmarked && 'fill-current text-amber-500',
                    )}
                  />
                  <span>
                    {isBookmarked ? 'محفوظ في المفضلة' : 'حفظ في المفضلة'}
                  </span>
                </button>

                {bookmarkFeedback && (
                  <span className="absolute -top-8 left-0 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-[10px] font-bold text-background shadow-md animate-fadeIn z-20">
                    {bookmarkFeedback}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* In-Book Search Term Highlighter & Match Navigator */}
      <ArticleSearchHighlighter isEnglish={false} />
    </section>
  )
}
