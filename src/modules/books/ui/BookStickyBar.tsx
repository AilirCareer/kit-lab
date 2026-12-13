'use client'

import React, { useState, useEffect, useRef } from 'react'
import { BookOpen, Download } from 'lucide-react'
import { Media } from '@/components/Media'
import { tLabel } from '@/core/i18n'
import type { Book } from '@/payload-types'
import {
  getBookCoverImage,
  getBookFileSize,
  getBookPdfFile,
  getBookPdfUrl,
  getBookReaderMode,
} from './helpers'
import { cn } from '@/core/utilities/ui'

export const BookStickyBar: React.FC<{ book: Book }> = ({ book }) => {
  const [isVisible, setIsVisible] = useState(false)
  const barRef = useRef<HTMLElement>(null)
  const cover = getBookCoverImage(book)
  const pdfFile = getBookPdfFile(book)
  const pdfUrl = getBookPdfUrl(book)
  const fileSize = getBookFileSize(book)
  const mode = getBookReaderMode(book)
  const canRead = mode !== 'none'

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop
      setIsVisible(scrollY > 350)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Publish visible bar height so floating controls (e.g. ScrollToTop) sit cleanly above it
  useEffect(() => {
    const root = document.documentElement
    const el = barRef.current

    if (!isVisible || !el) {
      root.style.setProperty('--book-sticky-bar-height', '0px')
      return
    }

    const updateOffset = () => {
      const height = el.offsetHeight
      root.style.setProperty('--book-sticky-bar-height', height > 0 ? `${height}px` : '0px')
    }

    updateOffset()
    const observer = new ResizeObserver(updateOffset)
    observer.observe(el)

    return () => {
      observer.disconnect()
      root.style.setProperty('--book-sticky-bar-height', '0px')
    }
  }, [isVisible])

  if (!canRead && !pdfUrl) return null

  return (
    <aside
      ref={barRef}
      aria-label={tLabel('Book quick actions', 'شريط الوصول السريع للكتاب')}
      className={cn(
        'fixed bottom-0 inset-x-0 z-40 block lg:hidden border-t border-border bg-background/95 backdrop-blur-md pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg transition-all duration-300',
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none',
      )}
    >
      <div className="container flex items-center justify-between gap-2.5">
        {/* Book snippet */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {cover ? (
            <div className="relative h-10 w-7 shrink-0 overflow-hidden rounded border border-border">
              <Media
                resource={cover}
                fill
                imgClassName="object-cover"
                className="absolute inset-0 h-full w-full"
                pictureClassName="absolute inset-0 h-full w-full"
                size="60px"
              />
            </div>
          ) : (
            <div className="flex h-10 w-7 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
              <BookOpen className="h-4 w-4" aria-hidden />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-foreground">
              {book.title}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {fileSize
                ? `${tLabel('PDF', 'PDF')} • ${fileSize}`
                : tLabel('Digital Library', 'المكتبة الرقمية')}
            </span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {canRead && (
            <a
              href="#reader"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>{tLabel('Read', 'اقرأ')}</span>
            </a>
          )}

          {pdfUrl && (
            <a
              href={pdfUrl}
              download={pdfFile?.filename || true}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-foreground/20 bg-secondary px-3.5 py-2 text-xs font-bold text-secondary-foreground shadow-xs transition-colors hover:border-foreground/35 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={
                fileSize
                  ? tLabel(`Download PDF (${fileSize})`, `تحميل PDF (${fileSize})`)
                  : tLabel('Download PDF', 'تحميل PDF')
              }
              aria-label={tLabel('Download PDF', 'تحميل PDF')}
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
              <span>{tLabel('Download', 'تحميل')}</span>
            </a>
          )}
        </div>
      </div>
    </aside>
  )
}
