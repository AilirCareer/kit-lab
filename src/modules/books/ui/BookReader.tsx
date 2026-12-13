'use client'

import React, { useEffect, useState, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  BookOpen,
} from 'lucide-react'

import { Media } from '@/components/Media'
import { isRtlLocale, tLabel } from '@/core/i18n'
import type { Book, Media as MediaType } from '@/payload-types'
import {
  getBookPageImages,
  getBookPdfFile,
  getBookPdfUrl,
  getBookReaderMode,
  getBookFileSize,
  getBookModeLabel,
} from './helpers'
import { cn } from '@/core/utilities/ui'

export const BookReader: React.FC<{ book: Book; embedded?: boolean }> = ({
  book,
  embedded = false,
}) => {
  const mode = getBookReaderMode(book)
  const pages = getBookPageImages(book)
  const pdfFile = getBookPdfFile(book)
  const pdfUrl = getBookPdfUrl(book)
  const fileSize = getBookFileSize(book)
  const modeLabel = getBookModeLabel(mode)

  if (mode === 'none') return null

  const content = (
    <>
      {/* Reader Header Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary">
            <BookOpen className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {tLabel('Book Reader', 'قارئ الكتاب')}
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                {modeLabel}
              </span>
            </div>
            <h2 className="max-w-sm truncate text-lg font-bold text-foreground sm:max-w-md sm:text-xl">
              {book.title}
            </h2>
          </div>
        </div>

        {/* Reader Action Buttons (Download & Open in new tab) */}
        {pdfUrl && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <a
              href={pdfUrl}
              download={pdfFile?.filename || true}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
              title={tLabel('Download PDF', 'تحميل PDF')}
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden />
              <span>{tLabel('Download PDF', 'تحميل PDF')}</span>
              {fileSize && (
                <span className="rounded-md bg-primary-foreground/15 px-1.5 py-0.5 text-[11px] font-semibold">
                  {fileSize}
                </span>
              )}
            </a>

            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-foreground/15 bg-background px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
              title={tLabel('Open in new tab', 'فتح في تبويب مستقل')}
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
              <span>{tLabel('Open in new tab', 'فتح في تبويب منفصل')}</span>
            </a>
          </div>
        )}
      </div>

      {/* Content Viewers by Mode */}
      {mode === 'images' && pages.length > 0 && <ImageReader pages={pages} />}

      {mode === 'pdf' && pdfUrl && (
        <PdfReader
          pdfUrl={pdfUrl}
          bookTitle={book.title}
          fileName={pdfFile?.filename || undefined}
          fileSize={fileSize}
        />
      )}
    </>
  )

  if (embedded) {
    return (
      <section
        id="reader"
        className="my-6 scroll-mt-20 rounded-2xl border border-border bg-muted/30 p-4 sm:p-6 xl:my-8"
      >
        {content}
      </section>
    )
  }

  return (
    <section
      id="reader"
      className="scroll-mt-20 border-t border-border bg-muted/30 py-8 sm:py-12"
    >
      <div className="container">{content}</div>
    </section>
  )
}

/* ========================================================================= */
/* PDF Reader (Clean & Responsive Iframe + Persistent Action Footer)         */
/* ========================================================================= */

const PdfReader: React.FC<{
  pdfUrl: string
  bookTitle: string
  fileName?: string
  fileSize?: string | null
}> = ({ pdfUrl, bookTitle, fileName, fileSize }) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="relative h-[70vh] w-full bg-background sm:h-[80vh]">
        <iframe
          src={pdfUrl}
          title={tLabel(`Read ${bookTitle}`, `قراءة كتاب ${bookTitle}`)}
          className="h-full w-full border-0 bg-background"
          loading="lazy"
        />
      </div>

      {/* Persistent Download & External Open Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>{tLabel('Full PDF Edition', 'نسخة PDF كاملة')}</span>
          {fileSize && (
            <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
              {fileSize}
            </span>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <a
            href={pdfUrl}
            download={fileName || true}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden />
            <span>{tLabel('Download PDF', 'تحميل PDF')}</span>
          </a>

          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-foreground/15 bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
            <span>{tLabel('Open full screen', 'فتح بملء الشاشة')}</span>
          </a>
        </div>
      </div>
    </div>
  )
}

/* ========================================================================= */
/* Image Reader (Scanned Pages with Clean Zoom & Navigation)                 */
/* ========================================================================= */

const ImageReader: React.FC<{
  pages: { id?: string | null; image: MediaType }[]
}> = ({ pages }) => {
  const [index, setIndex] = useState(0)
  const [zoomLevel, setZoomLevel] = useState<number>(100)
  const [touchStartX, setTouchStartX] = useState<number | null>(null)
  const [touchEndX, setTouchEndX] = useState<number | null>(null)
  const thumbnailListRef = useRef<HTMLDivElement>(null)

  const rtl = isRtlLocale()
  const current = pages[index]
  const hasPrev = index > 0
  const hasNext = index < pages.length - 1

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        setIndex((curr) => (rtl ? Math.min(curr + 1, pages.length - 1) : Math.max(curr - 1, 0)))
      }
      if (event.key === 'ArrowRight') {
        setIndex((curr) => (rtl ? Math.max(curr - 1, 0) : Math.min(curr + 1, pages.length - 1)))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pages.length, rtl])

  useEffect(() => {
    if (thumbnailListRef.current) {
      const activeEl = thumbnailListRef.current.children[index] as HTMLElement
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        })
      }
    }
    setZoomLevel(100)
  }, [index])

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return
    const distance = touchStartX - touchEndX
    const minSwipeDistance = 50

    if (Math.abs(distance) > minSwipeDistance) {
      const forward = rtl ? distance < 0 : distance > 0
      if (forward && hasNext) {
        setIndex((c) => c + 1)
      } else if (!forward && hasPrev) {
        setIndex((c) => c - 1)
      }
    }
    setTouchStartX(null)
    setTouchEndX(null)
  }

  const handleZoomIn = () => setZoomLevel((z) => Math.min(z + 25, 200))
  const handleZoomOut = () => setZoomLevel((z) => Math.max(z - 25, 100))
  const handleZoomReset = () => setZoomLevel(100)

  return (
    <div className="space-y-4">
      {/* Image Stage Container */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm select-none">
        {/* Zoom & Page Counter Floating Bar */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
          {/* Page Badge */}
          <div className="pointer-events-auto flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-background/95 px-3.5 py-1 text-xs font-semibold text-foreground shadow-sm">
            <span>{tLabel('Page', 'صفحة')}</span>
            <span className="font-bold text-primary">{index + 1}</span>
            <span>{tLabel('of', 'من')}</span>
            <span>{pages.length}</span>
          </div>

          {/* Zoom Toolbar */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border bg-background/95 p-1 shadow-sm">
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomLevel >= 200}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={tLabel('Zoom in', 'تكبير الصفحة')}
              aria-label={tLabel('Zoom in', 'تكبير الصفحة')}
            >
              <ZoomIn className="h-4 w-4" aria-hidden />
            </button>
            <span className="min-w-[3rem] px-1 text-center text-[11px] font-bold text-foreground">
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomLevel <= 100}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={tLabel('Zoom out', 'تصغير الصفحة')}
              aria-label={tLabel('Zoom out', 'تصغير الصفحة')}
            >
              <ZoomOut className="h-4 w-4" aria-hidden />
            </button>
            {zoomLevel > 100 && (
              <button
                type="button"
                onClick={handleZoomReset}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={tLabel('Reset zoom', 'إعادة ضبط الحجم')}
                aria-label={tLabel('Reset zoom', 'إعادة ضبط الحجم')}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>

        {/* The Page Image Display Area with Touch Gestures */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto flex h-[65vh] items-center justify-center overflow-auto p-4 sm:h-[75vh] sm:p-6"
        >
          {current && (
            <div
              className="relative aspect-[3/4] h-full max-h-full transition-transform duration-200"
              style={{
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'center center',
              }}
            >
              <Media
                resource={current.image}
                fill
                imgClassName="object-contain"
                className="absolute inset-0 h-full w-full"
                pictureClassName="absolute inset-0 h-full w-full"
                size="1600px"
              />
            </div>
          )}
        </div>

        {/* Side Navigation Arrow Buttons */}
        <div className="pointer-events-none absolute inset-y-0 start-3 z-20 flex items-center">
          <button
            type="button"
            onClick={() => setIndex((c) => Math.max(c - 1, 0))}
            disabled={!hasPrev}
            aria-label={tLabel('Previous page', 'الصفحة السابقة')}
            className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>

        <div className="pointer-events-none absolute inset-y-0 end-3 z-20 flex items-center">
          <button
            type="button"
            onClick={() => setIndex((c) => Math.min(c + 1, pages.length - 1))}
            disabled={!hasNext}
            aria-label={tLabel('Next page', 'الصفحة التالية')}
            className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-md transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden />
          </button>
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIndex((c) => Math.max(c - 1, 0))}
            disabled={!hasPrev}
            className="min-h-[40px] rounded-xl border border-border bg-card px-4 py-2 font-semibold text-foreground transition-colors hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Previous', 'السابق')}
          </button>

          <button
            type="button"
            onClick={() => setIndex((c) => Math.min(c + 1, pages.length - 1))}
            disabled={!hasNext}
            className="min-h-[40px] rounded-xl border border-border bg-card px-4 py-2 font-semibold text-foreground transition-colors hover:bg-accent disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Next', 'التالي')}
          </button>
        </div>

        {/* Page Scrubber Range Slider */}
        <div className="mx-auto flex max-w-xs flex-1 items-center gap-3">
          <input
            type="range"
            min={0}
            max={pages.length - 1}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            className="h-10 w-full cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            aria-label={tLabel('Page scrubber', 'شريط تمرير الصفحات')}
          />
        </div>

        <div className="text-xs font-semibold text-muted-foreground">
          {tLabel(`Page ${index + 1} of ${pages.length}`, `صفحة ${index + 1} من ${pages.length}`)}
        </div>
      </div>

      {/* Horizontal Thumbnail Strip */}
      {pages.length > 1 && (
        <div
          ref={thumbnailListRef}
          className="flex gap-2 overflow-x-auto px-1 py-2 scroll-smooth"
          style={{ scrollbarWidth: 'thin' }}
        >
          {pages.map((page, pageIndex) => (
            <button
              key={page.id || page.image.id || pageIndex}
              type="button"
              onClick={() => setIndex(pageIndex)}
              aria-label={tLabel(`Go to page ${pageIndex + 1}`, `انتقل إلى الصفحة ${pageIndex + 1}`)}
              aria-current={pageIndex === index ? 'page' : undefined}
              className={cn(
                'relative h-20 w-14 shrink-0 overflow-hidden rounded-lg border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                pageIndex === index
                  ? 'border-primary ring-2 ring-ring shadow-sm'
                  : 'border-border opacity-65 hover:opacity-100',
              )}
            >
              <Media
                resource={page.image}
                fill
                imgClassName="object-cover"
                className="absolute inset-0 h-full w-full"
                pictureClassName="absolute inset-0 h-full w-full"
                size="120px"
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[10px] font-bold text-white">
                {pageIndex + 1}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
