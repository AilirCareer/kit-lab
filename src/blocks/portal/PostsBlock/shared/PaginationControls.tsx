'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Loader2, ChevronRight, ChevronLeft, Plus } from 'lucide-react'
import { tLabel } from '@/core/i18n'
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
    loadMoreLabel = tLabel('Load more articles', 'تحميل المزيد من المقالات'),
    itemNoun = tLabel('articles', 'مقال'),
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
      <div className="mt-12 flex flex-col items-center justify-center space-y-3">
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoadingMore || !hasNextPage}
          className="group relative inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-xl bg-primary px-8 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          {isLoadingMore ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-primary-foreground" />
              <span>{tLabel('Loading...', 'جاري التحميل...')}</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
              <span>{loadMoreLabel}</span>
              {remaining > 0 && (
                <span className="ms-1 rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs font-semibold">
                  {tLabel(`(${remaining} remaining)`, `(${remaining} متبقي)`)}
                </span>
              )}
            </>
          )}
        </button>

        <p className="text-xs font-medium text-muted-foreground">
          {tLabel(
            `Showing ${currentLoadedCount} of ${totalDocs} ${itemNoun}`,
            `تم عرض ${currentLoadedCount} من أصل ${totalDocs} ${itemNoun}`,
          )}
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
      aria-label={tLabel('Pagination', 'التنقل بين الصفحات')}
    >
      {/* Previous Page Link */}
      <Link
        href={hasPrevPage ? createPageUrl(page - 1) : '#'}
        aria-disabled={!hasPrevPage}
        className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          hasPrevPage
            ? 'bg-card text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
            : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
        }`}
      >
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        <span>{tLabel('Previous', 'السابق')}</span>
      </Link>

      {/* Number Links */}
      <div className="mx-2 flex items-center gap-1.5">
        {pagesArray.map((p, idx) => {
          if (p === '...') {
            return (
              <span key={idx} className="px-2 py-1 font-mono text-xs text-muted-foreground">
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
              aria-current={isCurrent ? 'page' : undefined}
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isCurrent
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'border border-border bg-card text-foreground hover:border-primary hover:bg-accent'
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
        className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          hasNextPage
            ? 'bg-card text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
            : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
        }`}
      >
        <span>{tLabel('Next', 'التالي')}</span>
        <ChevronRight className="h-4 w-4 rtl:rotate-180" />
      </Link>
    </nav>
  )
}
