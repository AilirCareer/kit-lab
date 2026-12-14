import React from 'react'
import Link from 'next/link'
import { LayoutGrid } from 'lucide-react'
import { cn } from '@/core/utilities/ui'

type Props = {
  basePath: string
  isEnglish: boolean
  page: number
  totalPages: number
  totalDocs: number
  limit: number
  defaultLimit: number
  limitOptions: readonly number[]
  className?: string
}

export const CategoryBrowseBar: React.FC<Props> = ({
  basePath,
  isEnglish,
  page,
  totalPages,
  totalDocs,
  limit,
  defaultLimit,
  limitOptions,
  className,
}) => {
  if (totalDocs <= 0) return null

  const normalizedBase = basePath.replace(/\/$/, '') || '/'

  const buildLimitUrl = (targetLimit: number) => {
    if (targetLimit === defaultLimit) return normalizedBase
    return `${normalizedBase}?limit=${targetLimit}`
  }

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, totalDocs)

  return (
    <div
      className={cn(
        'mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <LayoutGrid className="h-4 w-4 text-primary" aria-hidden />
        <span className="font-semibold tabular-nums text-foreground">
          {isEnglish
            ? `Showing ${start}–${end} of ${totalDocs}`
            : `عرض ${start}–${end} من أصل ${totalDocs}`}
        </span>
        {totalPages > 1 && (
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium tabular-nums text-muted-foreground">
            {isEnglish ? `Page ${page} of ${totalPages}` : `صفحة ${page} من ${totalPages}`}
          </span>
        )}
      </div>

      {/* Per-Page Switch */}
      <div className="flex items-center gap-1.5">
        <span className="font-medium text-muted-foreground">
          {isEnglish ? 'Show:' : 'عرض:'}
        </span>
        <div className="inline-flex items-center rounded-xl border border-border bg-background p-0.5">
          {limitOptions.map((opt) => {
            const active = limit === opt
            return (
              <Link
                key={opt}
                href={buildLimitUrl(opt)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-[34px] min-w-[36px] items-center justify-center rounded-lg px-2 font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
    </div>
  )
}
