'use client'

import React, { useId } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Loader2,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  ArrowRight,
  Plus,
} from 'lucide-react'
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

  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const jumpInputId = useId()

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
    if (
      i === 1 ||
      i === totalPages ||
      (i >= page - 1 && i <= page + 1) ||
      (page <= 3 && i <= 4) ||
      (page >= totalPages - 2 && i >= totalPages - 3)
    ) {
      pagesArray.push(i)
    } else if (pagesArray[pagesArray.length - 1] !== '...') {
      pagesArray.push('...')
    }
  }

  const handleJumpSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const parsed = Number.parseInt(String(formData.get('page') ?? ''), 10)
    if (Number.isNaN(parsed)) return
    const target = Math.max(1, Math.min(totalPages, parsed))
    if (target !== page) {
      router.push(createPageUrl(target))
    }
  }

  return (
    <div className="mt-14 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card p-2.5 shadow-xs lg:flex-row lg:px-3.5">
      <nav
        className="flex flex-wrap items-center justify-center gap-1.5"
        aria-label={tLabel('Pagination', 'التنقل بين الصفحات')}
      >
        {totalPages > 4 && (
          <Link
            href={hasPrevPage ? createPageUrl(1) : '#'}
            aria-disabled={!hasPrevPage}
            aria-label={tLabel('First page', 'الصفحة الأولى')}
            className={`hidden h-10 w-10 items-center justify-center rounded-xl border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex ${
              hasPrevPage
                ? 'bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
                : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
            }`}
          >
            <ChevronsLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </Link>
        )}

        {/* Previous Page Link */}
        <Link
          href={hasPrevPage ? createPageUrl(page - 1) : '#'}
          aria-disabled={!hasPrevPage}
          className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            hasPrevPage
              ? 'bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
              : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
          }`}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
          <span>{tLabel('Previous', 'السابق')}</span>
        </Link>

        {/* Compact Mobile Indicator */}
        <span className="inline-flex min-h-[40px] items-center rounded-xl bg-muted px-3 text-xs font-bold tabular-nums text-foreground sm:hidden">
          {page} / {totalPages}
        </span>

        {/* Number Links */}
        <div className="mx-1 hidden items-center gap-1 sm:flex">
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
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isCurrent
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border bg-background text-foreground hover:border-primary hover:bg-accent'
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
          className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            hasNextPage
              ? 'bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
              : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
          }`}
        >
          <span>{tLabel('Next', 'التالي')}</span>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </Link>

        {totalPages > 4 && (
          <Link
            href={hasNextPage ? createPageUrl(totalPages) : '#'}
            aria-disabled={!hasNextPage}
            aria-label={tLabel('Last page', 'الصفحة الأخيرة')}
            className={`hidden h-10 w-10 items-center justify-center rounded-xl border border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex ${
              hasNextPage
                ? 'bg-background text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground'
                : 'pointer-events-none bg-muted text-muted-foreground opacity-40'
            }`}
          >
            <ChevronsRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </Link>
        )}
      </nav>

      {totalPages >= 4 && (
        <form
          onSubmit={handleJumpSubmit}
          className="flex w-full items-center justify-center gap-2 border-t border-border pt-2.5 lg:w-auto lg:border-t-0 lg:border-s lg:ps-3.5 lg:pt-0"
        >
          <label
            htmlFor={jumpInputId}
            className="whitespace-nowrap text-xs font-medium text-muted-foreground"
          >
            {tLabel('Go to:', 'انتقال إلى:')}
          </label>
          <input
            key={page}
            id={jumpInputId}
            name="page"
            type="number"
            inputMode="numeric"
            min={1}
            max={totalPages}
            defaultValue={page}
            aria-label={tLabel('Page number', 'رقم الصفحة')}
            className="h-10 w-16 rounded-xl border border-input bg-background px-2.5 text-center text-xs font-bold tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
            / {totalPages}
          </span>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-secondary px-3 text-xs font-bold text-secondary-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{tLabel('Go', 'اذهب')}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
          </button>
        </form>
      )}
    </div>
  )
}
