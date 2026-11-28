import React from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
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
  dark = false,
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
          <p
            className={cn(
              'mb-2 text-xs font-semibold tracking-wide',
              dark ? 'text-cyan-400' : 'text-primary',
            )}
          >
            {eyebrow}
          </p>
        )}
        {title && (
          <h2
            className={cn(
              'font-extrabold tracking-tight',
              titleSizeClass(titleSize),
              dark ? 'text-white' : 'text-foreground',
            )}
          >
            {title}
          </h2>
        )}
        {subtitle && (
          <p className={cn('mt-2 text-base', dark ? 'text-slate-400' : 'text-muted-foreground')}>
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
              className={cn(
                'inline-flex items-center gap-1.5 text-sm font-semibold transition-colors',
                dark ? 'text-cyan-300 hover:text-cyan-200' : 'text-primary hover:opacity-80',
              )}
            >
              {headerLinkLabel}
              <ArrowUpRight className="h-4 w-4 scale-x-[-1]" />
            </Link>
          )}

          {hasNav && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrev}
                className={cn(
                  'rounded-full border p-3 transition-all active:scale-95',
                  dark
                    ? 'border-white/10 bg-white/10 text-white hover:bg-white/20'
                    : 'border-border bg-background/80 text-foreground hover:bg-accent',
                )}
                aria-label="السابق"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onNext}
                className={cn(
                  'rounded-full border p-3 transition-all active:scale-95',
                  dark
                    ? 'border-white/10 bg-white/10 text-white hover:bg-white/20'
                    : 'border-border bg-background/80 text-foreground hover:bg-accent',
                )}
                aria-label="التالي"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
