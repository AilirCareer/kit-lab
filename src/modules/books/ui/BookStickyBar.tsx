'use client'

import React, { useState, useEffect } from 'react'
import { BookOpen, Download } from 'lucide-react'
import { Media } from '@/components/Media'
import { tLabel } from '@/core/i18n'
import type { Book } from '@/payload-types'
import {
  getBookCoverImage,
  getBookPdfUrl,
  getBookReaderMode,
} from './helpers'
import { cn } from '@/core/utilities/ui'

export const BookStickyBar: React.FC<{ book: Book }> = ({ book }) => {
  const [isVisible, setIsVisible] = useState(false)
  const cover = getBookCoverImage(book)
  const pdfUrl = getBookPdfUrl(book)
  const mode = getBookReaderMode(book)
  const canRead = mode !== 'none'

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop
      setIsVisible(scrollY > 350)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  if (!canRead && !pdfUrl) return null

  return (
    <aside
      aria-label={tLabel('Book quick actions', 'شريط الوصول السريع للكتاب')}
      className={cn(
        'fixed bottom-0 inset-x-0 z-40 block lg:hidden border-t border-border bg-background/95 p-3 shadow-lg transition-all duration-300',
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none',
      )}
    >
      <div className="container flex items-center justify-between gap-3">
        {/* Book snippet */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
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
            <span className="block text-[11px] text-muted-foreground">
              {tLabel('Digital Library', 'المكتبة الرقمية')}
            </span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {canRead && (
            <a
              href="#reader"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden />
              <span>{tLabel('Read', 'اقرأ')}</span>
            </a>
          )}

          {pdfUrl && (
            <a
              href={pdfUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={tLabel('Download file', 'تحميل الملف')}
              aria-label={tLabel('Download PDF', 'تحميل PDF')}
            >
              <Download className="h-3.5 w-3.5 text-primary" aria-hidden />
              <span className="sr-only sm:not-sr-only">{tLabel('Download', 'تحميل')}</span>
            </a>
          )}
        </div>
      </div>
    </aside>
  )
}
