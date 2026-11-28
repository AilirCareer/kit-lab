'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Loader2, ChevronRight, ChevronLeft, Plus } from 'lucide-react'
import type { PaginationType } from './types'

export type PaginationControlsProps = {
  enablePagination?: boolean
  paginationType?: PaginationType | null
  page?: number
  totalPages?: number
  totalDocs?: number
  currentLoadedCount?: number
  hasNextPage?: boolean
  hasPrevPage?: boolean
  isLoadingMore?: boolean
  onLoadMore?: () => void
  loadMoreLabel?: string
  itemNoun?: string
}

export const PaginationControls: React.FC<PaginationControlsProps> = (props) => {
  const {
    enablePagination = true,
    paginationType = 'loadMore',
    page = 1,
    totalPages = 1,
    totalDocs = 0,
    currentLoadedCount = 0,
    hasNextPage = false,
    hasPrevPage = false,
    isLoadingMore = false,
    onLoadMore,
    loadMoreLabel = 'تحميل المزيد من المقالات',
    itemNoun = 'مقال',
  } = props

  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (!enablePagination || paginationType === 'none' || totalPages <= 1) {
    return null
  }

  // Load More Button UI
  if (paginationType === 'loadMore') {
    if (!hasNextPage && currentLoadedCount >= totalDocs) return null

    const remaining = Math.max(0, totalDocs - currentLoadedCount)

    return (
      <div className="mt-12 flex flex-col items-center justify-center space-y-3" dir="rtl">
        <button
          onClick={onLoadMore}
          disabled={isLoadingMore || !hasNextPage}
          className="group relative inline-flex items-center justify-center gap-2.5 rounded-2xl bg-primary px-8 py-3.5 text-sm font-bold text-primary-foreground shadow-lg transition-all duration-300 hover:bg-primary/90 hover:shadow-primary/25 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
        >
          {isLoadingMore ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
              <span>جاري التحميل...</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
              <span>{loadMoreLabel}</span>
              {remaining > 0 && (
                <span className="mr-1 rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs font-semibold">
                  ({remaining} متبقي)
                </span>
              )}
            </>
          )}
        </button>

        <p className="text-xs text-muted-foreground font-medium">
          تم عرض {currentLoadedCount} من أصل {totalDocs} {itemNoun}
        </p>
      </div>
    )
  }

  // Page Numbers Navigation UI
  const createPageUrl = (pageNum: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', pageNum.toString())
    return `${pathname}?${params.toString()}`
  }

  const pagesArray: (number | string)[] = []
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pagesArray.push(i)
    } else if (pagesArray[pagesArray.length - 1] !== '...') {
      pagesArray.push('...')
    }
  }

  return (
    <nav
      className="mt-14 flex items-center justify-center gap-2"
      aria-label="التنقل بين الصفحات"
      dir="rtl"
    >
      {/* Previous Page Link */}
      <Link
        href={hasPrevPage ? createPageUrl(page - 1) : '#'}
        aria-disabled={!hasPrevPage}
        className={`inline-flex items-center gap-1 rounded-xl border border-border/80 px-3.5 py-2 text-xs font-bold transition-all ${
          hasPrevPage
            ? 'bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground'
            : 'pointer-events-none opacity-40 bg-muted text-muted-foreground'
        }`}
      >
        <ChevronRight className="h-4 w-4" />
        <span>السابق</span>
      </Link>

      {/* Number Links */}
      <div className="flex items-center gap-1.5 mx-2">
        {pagesArray.map((p, idx) => {
          if (p === '...') {
            return (
              <span key={idx} className="px-2 py-1 text-xs text-muted-foreground font-mono">
                ...
              </span>
            )
          }

          const pageNum = p as number
          const isCurrent = pageNum === page

          return (
            <Link
              key={idx}
              href={createPageUrl(pageNum)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition-all ${
                isCurrent
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105'
                  : 'bg-card border border-border/70 text-foreground hover:border-primary hover:text-primary'
              }`}
            >
              {pageNum}
            </Link>
          )
        })}
      </div>

      {/* Next Page Link */}
      <Link
        href={hasNextPage ? createPageUrl(page + 1) : '#'}
        aria-disabled={!hasNextPage}
        className={`inline-flex items-center gap-1 rounded-xl border border-border/80 px-3.5 py-2 text-xs font-bold transition-all ${
          hasNextPage
            ? 'bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary text-foreground'
            : 'pointer-events-none opacity-40 bg-muted text-muted-foreground'
        }`}
      >
        <span>التالي</span>
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </nav>
  )
}
