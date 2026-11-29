import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import { titleSizeClass } from './helpers'
import type { SliderDisplayOptions } from './types'

type BlockHeaderProps = SliderDisplayOptions & {
  onPrev?: () => void
  onNext?: () => void
  dark?: boolean
  className?: string
}

export const BlockHeader: React.FC<BlockHeaderProps> = ({
  showHeader = true,
  eyebrow,
  title,
  subtitle,
  titleAlign = 'start',
  titleSize = 'lg',
  headerLinkLabel,
  headerLinkUrl,
  showNavControls = true,
  onPrev,
  onNext,
  dark: _dark = false,
  className,
}) => {
  if (showHeader === false) return null
  if (!eyebrow && !title && !subtitle && !headerLinkLabel && !showNavControls) return null

  const alignCenter = titleAlign === 'center'
  const hasNav = showNavControls !== false && (onPrev || onNext)
  const hasLink = Boolean(headerLinkLabel && headerLinkUrl)

  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between',
        alignCenter && 'md:flex-col md:items-center text-center',
        className,
      )}
    >
      <div className={cn('max-w-3xl', alignCenter && 'mx-auto')}>
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold tracking-wide text-primary">
            {eyebrow}
          </p>
        )}
        {title && (
          <h2
            className={cn(
              'font-extrabold tracking-tight text-foreground',
              titleSizeClass(titleSize),
            )}
          >
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="mt-2 text-base text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>

      {(hasLink || hasNav) && (
        <div
          className={cn(
            'flex items-center gap-3 self-start md:self-auto',
            alignCenter && 'self-center md:self-center',
          )}
        >
          {hasLink && (
            <Link
              href={headerLinkUrl!}
              className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{headerLinkLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </Link>
          )}

          {hasNav && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tLabel('Previous', 'السابق')}
              >
                <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={onNext}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tLabel('Next', 'التالي')}
              >
                <ChevronRight className="h-5 w-5 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
