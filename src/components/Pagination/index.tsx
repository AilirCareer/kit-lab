'use client'

import {
  Pagination as PaginationComponent,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import React, { useId, useMemo } from 'react'

type PageToken = number | 'ellipsis-start' | 'ellipsis-end'

/**
 * Build a balanced windowed page sequence that always includes page 1 and totalPages.
 * Examples (totalPages = 40):
 * - page 1:  [1, 2, 3, 4, 'ellipsis-end', 40]
 * - page 20: [1, 'ellipsis-start', 18, 19, 20, 21, 22, 'ellipsis-end', 40]
 * - page 40: [1, 'ellipsis-start', 37, 38, 39, 40]
 */
function buildPageWindow(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const tokens: PageToken[] = [1]

  let windowStart = Math.max(2, currentPage - 1)
  let windowEnd = Math.min(totalPages - 1, currentPage + 1)

  if (currentPage <= 3) {
    windowStart = 2
    windowEnd = Math.min(totalPages - 1, 4)
  } else if (currentPage >= totalPages - 2) {
    windowStart = Math.max(2, totalPages - 3)
    windowEnd = totalPages - 1
  }

  if (windowStart > 2) {
    tokens.push('ellipsis-start')
  }

  for (let i = windowStart; i <= windowEnd; i++) {
    tokens.push(i)
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-end')
  }

  tokens.push(totalPages)
  return tokens
}

export const Pagination: React.FC<{
  basePath?: string
  className?: string
  isEnglish?: boolean
  page: number
  totalPages: number
  totalDocs?: number
  limit?: number
  limitOptions?: number[]
}> = (props) => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const {
    basePath = '/posts',
    className,
    isEnglish,
    page,
    totalPages,
    totalDocs,
    limit,
    limitOptions,
  } = props

  const jumpInputId = useId()

  const hasNextPage = page < totalPages
  const hasPrevPage = page > 1

  const hrefForPage = (pageNumber: number, nextLimit?: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('category')
    if (nextLimit !== undefined) {
      params.set('limit', String(nextLimit))
    }
    const query = params.toString()
    const normalizedBase = basePath.replace(/\/$/, '') || '/posts'
    const base = pageNumber <= 1 ? normalizedBase : `${normalizedBase}/page/${pageNumber}`
    return query ? `${base}?${query}` : base
  }

  const pageTokens = useMemo(() => buildPageWindow(page, totalPages), [page, totalPages])

  const rangeInfo = useMemo(() => {
    if (!totalDocs || !limit || totalDocs <= 0 || limit <= 0) return null
    const start = (page - 1) * limit + 1
    const end = Math.min(page * limit, totalDocs)
    return { start, end, totalDocs }
  }, [limit, page, totalDocs])

  const handleJumpSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const parsed = Number.parseInt(String(formData.get('page') ?? ''), 10)
    if (Number.isNaN(parsed)) return
    const target = Math.max(1, Math.min(totalPages, parsed))
    if (target !== page) {
      router.push(hrefForPage(target))
    }
  }

  const label = <T,>(en: T, ar: T): T => (isEnglish === undefined ? tLabel(en as string, ar as string) as T : isEnglish ? en : ar)

  return (
    <div
      className={cn('my-10 space-y-4', className)}
      {...(isEnglish !== undefined ? { dir: isEnglish ? 'ltr' : 'rtl' } : {})}
    >
      {/* Top Info & Per-Page Bar */}
      {(rangeInfo || (limitOptions && limitOptions.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          {rangeInfo ? (
            <p className="font-medium tabular-nums">
              {label(
                `Showing ${rangeInfo.start}–${rangeInfo.end} of ${rangeInfo.totalDocs} items • Page ${page} of ${totalPages}`,
                `عرض ${rangeInfo.start}–${rangeInfo.end} من أصل ${rangeInfo.totalDocs} • صفحة ${page} من ${totalPages}`,
              )}
            </p>
          ) : (
            <p className="font-medium tabular-nums">
              {label(`Page ${page} of ${totalPages}`, `صفحة ${page} من ${totalPages}`)}
            </p>
          )}

          {limitOptions && limitOptions.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="font-medium">{label('Per page:', 'لكل صفحة:')}</span>
              <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
                {limitOptions.map((opt) => {
                  const active = limit === opt
                  return (
                    <Link
                      key={opt}
                      href={hrefForPage(1, opt)}
                      aria-current={active ? 'true' : undefined}
                      className={cn(
                        'inline-flex min-h-[32px] min-w-[36px] items-center justify-center rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      {opt}
                    </Link>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Navigation & Quick Jump Container */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card p-2.5 shadow-xs lg:flex-row lg:px-3.5">
        <PaginationComponent className="w-auto justify-center">
          <PaginationContent>
            {totalPages > 4 && (
              <PaginationItem className="hidden sm:block">
                <PaginationFirst
                  disabled={!hasPrevPage}
                  href={hrefForPage(1)}
                  isEnglish={isEnglish}
                />
              </PaginationItem>
            )}

            <PaginationItem>
              <PaginationPrevious
                disabled={!hasPrevPage}
                href={hrefForPage(page - 1)}
                isEnglish={isEnglish}
              />
            </PaginationItem>

            {/* Compact page indicator on mobile */}
            <PaginationItem className="px-2 sm:hidden">
              <span className="inline-flex min-h-[40px] items-center rounded-xl bg-muted px-3 text-xs font-bold tabular-nums text-foreground">
                {page} / {totalPages}
              </span>
            </PaginationItem>

            {/* Windowed page numbers on sm+ */}
            {pageTokens.map((token) => {
              if (token === 'ellipsis-start' || token === 'ellipsis-end') {
                return (
                  <PaginationItem key={token} className="hidden sm:block">
                    <PaginationEllipsis />
                  </PaginationItem>
                )
              }

              const isCurrent = token === page
              return (
                <PaginationItem key={token} className="hidden sm:block">
                  <PaginationLink href={hrefForPage(token)} isActive={isCurrent}>
                    {token}
                  </PaginationLink>
                </PaginationItem>
              )
            })}

            <PaginationItem>
              <PaginationNext
                disabled={!hasNextPage}
                href={hrefForPage(page + 1)}
                isEnglish={isEnglish}
              />
            </PaginationItem>

            {totalPages > 4 && (
              <PaginationItem className="hidden sm:block">
                <PaginationLast
                  disabled={!hasNextPage}
                  href={hrefForPage(totalPages)}
                  isEnglish={isEnglish}
                />
              </PaginationItem>
            )}
          </PaginationContent>
        </PaginationComponent>

        {/* Quick Jump to Page (shown whenever there are 4+ pages) */}
        {totalPages >= 4 && (
          <form
            onSubmit={handleJumpSubmit}
            className="flex w-full items-center justify-center gap-2 border-t border-border pt-2.5 lg:w-auto lg:border-t-0 lg:border-s lg:ps-3.5 lg:pt-0"
          >
            <label
              htmlFor={jumpInputId}
              className="whitespace-nowrap text-xs font-medium text-muted-foreground"
            >
              {label('Go to page:', 'انتقال إلى:')}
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
              aria-label={label('Page number', 'رقم الصفحة')}
              className="h-10 w-16 rounded-xl border border-input bg-background px-2.5 text-center text-xs font-bold tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
              / {totalPages}
            </span>
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-secondary px-3 text-xs font-bold text-secondary-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{label('Go', 'اذهب')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
