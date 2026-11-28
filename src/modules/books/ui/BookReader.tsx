'use client'

import React, { useEffect, useState, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  BookOpen,
} from 'lucide-react'

import { Media } from '@/components/Media'
import type { Book, Media as MediaType } from '@/payload-types'
import {
  getBookPageImages,
  getBookPdfUrl,
  getBookReaderMode,
  getBookFileSize,
  getBookModeLabel,
} from './helpers'
import { cn } from '@/core/utilities/ui'

export const BookReader: React.FC<{ book: Book }> = ({ book }) => {
  const mode = getBookReaderMode(book)
  const pages = getBookPageImages(book)
  const pdfUrl = getBookPdfUrl(book)
  const fileSize = getBookFileSize(book)
  const modeLabel = getBookModeLabel(mode)

  if (mode === 'none') return null

  return (
    <section
      id="reader"
      className="scroll-mt-20 border-t border-border bg-muted/20 py-8 sm:py-12"
      dir="rtl"
      lang="ar"
    >
      <div className="container">
        {/* Reader Header Toolbar - Clean & Simple */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  قارئ الكتاب
                </span>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                  {modeLabel}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground truncate max-w-sm sm:max-w-md">
                {book.title}
              </h2>
            </div>
          </div>

          {/* Reader Action Buttons (Download & Open in new tab) */}
          <div className="flex items-center gap-2">
            {pdfUrl && (
              <>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted transition-colors cursor-pointer"
                  title="فتح في تبويب مستقل"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-primary" />
                  <span>فتح في تبويب منفصل</span>
                </a>

                <a
                  href={pdfUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 transition-all cursor-pointer"
                  title="تحميل الملف"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تحميل {fileSize ? `(${fileSize})` : ''}</span>
                </a>
              </>
            )}
          </div>
        </div>

        {/* Content Viewers by Mode */}
        {mode === 'images' && pages.length > 0 && <ImageReader pages={pages} />}

        {mode === 'pdf' && pdfUrl && (
          <PdfReader pdfUrl={pdfUrl} bookTitle={book.title} />
        )}
      </div>
    </section>
  )
}

/* ========================================================================= */
/* PDF Reader (Clean & Responsive Iframe)                                    */
/* ========================================================================= */

const PdfReader: React.FC<{
  pdfUrl: string
  bookTitle: string
}> = ({ pdfUrl, bookTitle }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm h-[75vh] sm:h-[82vh] w-full">
      <iframe
        src={pdfUrl}
        title={`قراءة كتاب ${bookTitle}`}
        className="h-full w-full border-0 bg-white"
        loading="lazy"
      />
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

  const current = pages[index]
  const hasPrev = index > 0
  const hasNext = index < pages.length - 1

  // Handle keyboard arrows (RTL: Right arrow = Next, Left arrow = Prev)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        setIndex((curr) => Math.min(curr + 1, pages.length - 1))
      }
      if (event.key === 'ArrowRight') {
        setIndex((curr) => Math.max(curr - 1, 0))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pages.length])

  // Scroll active thumbnail into view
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

  // Mobile Touch Swipe Handlers (RTL aware)
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return
    const distance = touchStartX - touchEndX
    const minSwipeDistance = 50

    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0 && hasNext) {
        setIndex((c) => c + 1)
      } else if (distance < 0 && hasPrev) {
        setIndex((c) => c - 1)
      }
    }
    setTouchStartX(null)
    setTouchEndX(null)
  }

  // Zoom controls
  const handleZoomIn = () => setZoomLevel((z) => Math.min(z + 25, 200))
  const handleZoomOut = () => setZoomLevel((z) => Math.max(z - 25, 100))
  const handleZoomReset = () => setZoomLevel(100)

  return (
    <div className="space-y-4">
      {/* Image Stage Container */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm select-none">
        {/* Zoom & Page Counter Floating Bar */}
        <div className="absolute top-3 inset-x-3 z-30 flex items-center justify-between pointer-events-none">
          {/* Page Badge */}
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-bold shadow-md backdrop-blur-md border border-border">
            <span>صفحة</span>
            <span className="text-primary font-black">{index + 1}</span>
            <span>من</span>
            <span>{pages.length}</span>
          </div>

          {/* Zoom Toolbar */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-background/90 p-1 shadow-md backdrop-blur-md border border-border">
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomLevel >= 200}
              className="rounded-full p-1.5 hover:bg-muted disabled:opacity-40 cursor-pointer"
              title="تكبير الصفحة"
              aria-label="تكبير الصفحة"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <span className="px-1 text-[11px] font-bold min-w-[3rem] text-center">
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomLevel <= 100}
              className="rounded-full p-1.5 hover:bg-muted disabled:opacity-40 cursor-pointer"
              title="تصغير الصفحة"
              aria-label="تصغير الصفحة"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            {zoomLevel > 100 && (
              <button
                type="button"
                onClick={handleZoomReset}
                className="rounded-full p-1.5 hover:bg-muted text-primary cursor-pointer"
                title="إعادة ضبط الحجم"
                aria-label="إعادة ضبط الحجم"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* The Page Image Display Area with Touch Gestures */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto flex items-center justify-center overflow-auto p-4 sm:p-6 transition-all duration-300 h-[65vh] sm:h-[75vh]"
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
                imgClassName="object-contain drop-shadow-md"
                className="absolute inset-0 h-full w-full"
                pictureClassName="absolute inset-0 h-full w-full"
                size="1600px"
              />
            </div>
          )}
        </div>

        {/* Side Navigation Arrow Buttons */}
        <div className="absolute inset-y-0 start-3 flex items-center z-20 pointer-events-none">
          <button
            type="button"
            onClick={() => setIndex((c) => Math.min(c + 1, pages.length - 1))}
            disabled={!hasNext}
            aria-label="الصفحة التالية"
            className="pointer-events-auto rounded-full bg-background/90 p-2.5 text-foreground shadow-lg backdrop-blur-md border border-border transition-transform hover:scale-110 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="absolute inset-y-0 end-3 flex items-center z-20 pointer-events-none">
          <button
            type="button"
            onClick={() => setIndex((c) => Math.max(c - 1, 0))}
            disabled={!hasPrev}
            aria-label="الصفحة السابقة"
            className="pointer-events-auto rounded-full bg-background/90 p-2.5 text-foreground shadow-lg backdrop-blur-md border border-border transition-transform hover:scale-110 active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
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
            className="rounded-xl border border-border bg-card px-3.5 py-1.5 font-bold hover:bg-muted transition-colors disabled:opacity-40 cursor-pointer"
          >
            السابق
          </button>

          <button
            type="button"
            onClick={() => setIndex((c) => Math.min(c + 1, pages.length - 1))}
            disabled={!hasNext}
            className="rounded-xl border border-border bg-card px-3.5 py-1.5 font-bold hover:bg-muted transition-colors disabled:opacity-40 cursor-pointer"
          >
            التالي
          </button>
        </div>

        {/* Page Scrubber Range Slider */}
        <div className="flex flex-1 items-center gap-3 max-w-xs mx-auto">
          <input
            type="range"
            min={0}
            max={pages.length - 1}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
            aria-label="شريط تمرير الصفحات"
          />
        </div>

        <div className="text-xs font-semibold text-muted-foreground">
          صفحة {index + 1} من {pages.length}
        </div>
      </div>

      {/* Horizontal Thumbnail Strip */}
      {pages.length > 1 && (
        <div
          ref={thumbnailListRef}
          className="flex gap-2 overflow-x-auto py-2 px-1 scroll-smooth"
          style={{ scrollbarWidth: 'thin' }}
        >
          {pages.map((page, pageIndex) => (
            <button
              key={page.id || page.image.id || pageIndex}
              type="button"
              onClick={() => setIndex(pageIndex)}
              aria-label={`انتقل إلى الصفحة ${pageIndex + 1}`}
              aria-current={pageIndex === index}
              className={cn(
                'relative h-20 w-14 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer',
                pageIndex === index
                  ? 'border-primary ring-2 ring-primary/40 scale-105 shadow-md'
                  : 'border-border opacity-60 hover:opacity-100',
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
              <span className="absolute bottom-0 inset-x-0 bg-black/70 py-0.5 text-[9px] font-bold text-white text-center">
                {pageIndex + 1}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
