'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  BookOpen,
  Download,
  ChevronRight,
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

import { isRtlLocale, tLabel } from '@/core/i18n'
import type { Book } from '@/payload-types'
import { BookCover } from '@/modules/books/blocks/BooksBlock/shared/BookCover'
import {
  getBookCategories,
  getBookCoverImage,
  getBookPdfFile,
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
  const pdfFile = getBookPdfFile(book)
  const pdfUrl = getBookPdfUrl(book)
  const mode = getBookReaderMode(book)
  const canRead = mode !== 'none'
  const fileSize = getBookFileSize(book)
  const modeLabel = getBookModeLabel(mode)
  const pageImages = getBookPageImages(book)
  const dateFormatted = formatBookDate(book.updatedAt || book.createdAt)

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

    const handleBookmarksChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ slug?: string; isBookmarked?: boolean }>).detail
      if (detail?.slug === book.slug) {
        setIsBookmarked(Boolean(detail.isBookmarked))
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
    setBookmarkFeedback(
      nextState
        ? tLabel('Saved to bookmarks', 'تم الحفظ في المفضلة')
        : tLabel('Removed from bookmarks', 'تمت الإزالة'),
    )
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
    <section className="relative pt-4 pb-12 sm:pt-6 sm:pb-16">
      <div className="container">
        {/* Breadcrumbs Navigation */}
        <nav
          aria-label={tLabel('Breadcrumb', 'مسار التصفح')}
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:mb-8"
        >
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-1 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Home className="h-3.5 w-3.5" aria-hidden />
            <span>{tLabel('Home', 'الرئيسية')}</span>
          </Link>

          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" aria-hidden />

          <Link
            href="/books"
            className="inline-flex min-h-[40px] items-center rounded-md px-1 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Digital Library', 'المكتبة الرقمية')}
          </Link>

          {categories[0] && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" aria-hidden />
              <Link
                href={`/books?category=${categories[0].id}`}
                className="inline-flex min-h-[40px] items-center rounded-md px-1 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {categories[0].title}
              </Link>
            </>
          )}

          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" aria-hidden />

          <span className="max-w-[200px] truncate px-1 font-medium text-foreground sm:max-w-xs">
            {book.title}
          </span>
        </nav>

        {/* Main Hero Grid */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,280px)_1fr] lg:items-start lg:gap-12 xl:grid-cols-[minmax(0,320px)_1fr]">
          {/* Book Presentation Column */}
          <div className="flex flex-col items-center lg:items-start">
            <div className="w-48 sm:w-56 md:w-64 lg:w-72">
              <BookCover
                cover={cover}
                title={book.title}
                showCoverImage
                variant="hero"
                size="600px"
                className="w-full rounded-xl"
              />

              {/* Cover Subtitle / Indicator */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-muted-foreground lg:justify-start">
                <FileText className="h-3.5 w-3.5 text-primary" aria-hidden />
                <span>{modeLabel}</span>
                {fileSize && (
                  <>
                    <span className="text-muted-foreground/40" aria-hidden>•</span>
                    <span>{fileSize}</span>
                  </>
                )}
                {mode === 'images' && pageImages.length > 0 && (
                  <>
                    <span className="text-muted-foreground/40" aria-hidden>•</span>
                    <span>
                      {tLabel(`${pageImages.length} pages`, `${pageImages.length} صفحة`)}
                    </span>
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
                  className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {cat.title}
                </Link>
              ))}

              <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
                <Layers className="h-3.5 w-3.5" aria-hidden />
                <span>{modeLabel}</span>
              </span>

              {dateFormatted && (
                <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  <span>{dateFormatted}</span>
                </span>
              )}
            </div>

            {/* Book Title */}
            <h1
              data-search-highlight-area="true"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl leading-snug sm:leading-tight"
            >
              {book.title}
            </h1>

            {/* Book Synopsis / Description */}
            {book.description && (
              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <p
                  data-search-highlight-area="true"
                  className={cn(
                    'text-sm sm:text-base leading-relaxed text-card-foreground whitespace-pre-line',
                    !isDescExpanded && isLongDescription && 'line-clamp-4',
                  )}
                >
                  {book.description}
                </p>

                {isLongDescription && (
                  <button
                    type="button"
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className="mt-2 inline-flex min-h-[40px] items-center gap-1 rounded-md px-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {isDescExpanded ? (
                      <>
                        <span>{tLabel('Show less', 'إخفاء النص الكامل')}</span>
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden />
                      </>
                    ) : (
                      <>
                        <span>{tLabel('Read full synopsis', 'قراءة النبذة كاملة')}</span>
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden />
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
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
                >
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{tLabel('Read now', 'ابدأ القراءة الآن')}</span>
                </a>
              )}

              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={pdfFile?.filename || true}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-foreground/20 bg-secondary px-5 py-3 text-sm font-bold text-secondary-foreground shadow-sm transition-colors hover:border-foreground/35 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
                >
                  <Download className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span>{tLabel('Download PDF', 'تحميل PDF')}</span>
                  {fileSize && (
                    <span className="rounded-md border border-border/70 bg-background/80 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                      {fileSize}
                    </span>
                  )}
                </a>
              )}
            </div>

            {/* Sharing & Bookmark Toolbar */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
              {/* Share Channels */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1 hidden text-xs font-semibold text-muted-foreground sm:inline-block">
                  {tLabel('Share:', 'مشاركة:')}
                </span>

                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={tLabel('Share via WhatsApp', 'مشاركة عبر واتساب')}
                  aria-label={tLabel('Share via WhatsApp', 'مشاركة عبر واتساب')}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={handleShareTelegram}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={tLabel('Share via Telegram', 'مشاركة عبر تيليجرام')}
                  aria-label={tLabel('Share via Telegram', 'مشاركة عبر تيليجرام')}
                >
                  <Send className="h-4 w-4" aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={handleShareX}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={tLabel('Share on X', 'مشاركة عبر منصة X')}
                  aria-label={tLabel('Share on X', 'مشاركة عبر منصة X')}
                >
                  <Share2 className="h-4 w-4" aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    copied
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
                  )}
                  title={tLabel('Copy book link', 'نسخ رابط الكتاب')}
                  aria-label={tLabel('Copy book link', 'نسخ رابط الكتاب')}
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden />
                  )}
                  <span>{copied ? tLabel('Copied!', 'تم النسخ!') : tLabel('Copy link', 'نسخ الرابط')}</span>
                </button>
              </div>

              {/* Bookmark Toggle */}
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={handleBookmarkToggle}
                  aria-pressed={isBookmarked}
                  aria-label={
                    isBookmarked
                      ? tLabel('Remove from bookmarks', 'إزالة من المفضلة')
                      : tLabel('Save to bookmarks', 'حفظ في المفضلة')
                  }
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isBookmarked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
                  )}
                  title={
                    isBookmarked
                      ? tLabel('Saved in bookmarks (click to remove)', 'تم الحفظ في المفضلة (اضغط للإزالة)')
                      : tLabel('Save book to bookmarks for later', 'حفظ الكتاب في المفضلة للقراءة لاحقاً')
                  }
                >
                  <Bookmark
                    className={cn('h-4 w-4', isBookmarked && 'fill-current')}
                    aria-hidden
                  />
                  <span>
                    {isBookmarked
                      ? tLabel('Bookmarked', 'محفوظ في المفضلة')
                      : tLabel('Bookmark', 'حفظ في المفضلة')}
                  </span>
                </button>

                {bookmarkFeedback && (
                  <span className="absolute -top-9 end-0 z-20 whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background shadow-md">
                    {bookmarkFeedback}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* In-Book Search Term Highlighter & Match Navigator */}
      <ArticleSearchHighlighter isEnglish={!isRtlLocale()} />
    </section>
  )
}
