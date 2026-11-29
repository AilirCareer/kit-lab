import React from 'react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import type { VideoSectionDisplayProps } from './types'

type SectionHeaderProps = Pick<
  VideoSectionDisplayProps,
  'showHeader' | 'eyebrow' | 'title' | 'subtitle'
> & {
  className?: string
  categories?: string[]
  selectedCategory?: string | null
  onSelectCategory?: (category: string | null) => void
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  showHeader = true,
  eyebrow,
  title,
  subtitle,
  className,
  categories = [],
  selectedCategory = null,
  onSelectCategory,
}) => {
  const hasHeader = showHeader !== false && (eyebrow || title || subtitle)
  if (!hasHeader && categories.length === 0) return null

  return (
    <div className={cn('mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-3xl">
        {hasHeader && (
          <>
            {eyebrow && (
              <p className="mb-2 text-xs font-semibold tracking-wide text-primary">{eyebrow}</p>
            )}
            {title && (
              <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-2 text-base text-muted-foreground">{subtitle}</p>}
          </>
        )}
      </div>

      {categories.length > 0 && onSelectCategory && (
        <div
          className="flex flex-wrap items-center gap-2 self-start md:self-auto"
          role="group"
          aria-label={tLabel('Filter by category', 'التصفية حسب التصنيف')}
        >
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            aria-pressed={selectedCategory === null}
            className={cn(
              'min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selectedCategory === null
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {tLabel('All', 'الكل')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={cn(
                'min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selectedCategory === cat
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
