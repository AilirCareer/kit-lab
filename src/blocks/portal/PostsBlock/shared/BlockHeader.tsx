import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/core/utilities/ui'

export type HeaderProps = {
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  titleAlign?: 'start' | 'center' | null
  titleSize?: 'sm' | 'md' | 'lg' | null
  headerLinkLabel?: string | null
  headerLinkUrl?: string | null
  dark?: boolean
}

export const BlockHeader: React.FC<HeaderProps> = (props) => {
  const {
    showHeader = true,
    eyebrow,
    title,
    subtitle,
    titleAlign = 'start',
    titleSize = 'lg',
    headerLinkLabel,
    headerLinkUrl,
    dark = false,
  } = props

  if (showHeader === false) return null

  const isCentered = titleAlign === 'center'

  const titleSizeClasses =
    titleSize === 'sm'
      ? 'text-2xl font-bold tracking-tight sm:text-3xl'
      : titleSize === 'md'
        ? 'text-3xl font-extrabold tracking-tight sm:text-4xl'
        : 'text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl'

  return (
    <div
      className={cn(
        'mb-10 sm:mb-14',
        isCentered
          ? 'mx-auto max-w-3xl text-center'
          : 'flex flex-col justify-between gap-6 md:flex-row md:items-end',
      )}
    >
      <div className={cn('space-y-3', !isCentered && 'max-w-2xl')}>
        {eyebrow && (
          <div
            className={cn(
              'inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide',
              dark
                ? 'border-zinc-800 bg-zinc-900 text-zinc-200'
                : 'border-border bg-muted text-foreground',
              isCentered && 'mx-auto justify-center',
            )}
          >
            <span>{eyebrow}</span>
          </div>
        )}

        {title && (
          <h2
            className={cn(
              titleSizeClasses,
              'leading-[1.2]',
              dark ? 'text-zinc-50' : 'text-foreground',
            )}
          >
            {title}
          </h2>
        )}

        {subtitle && (
          <p
            className={cn(
              'text-base font-normal leading-relaxed sm:text-lg',
              dark ? 'text-zinc-400' : 'text-muted-foreground',
            )}
          >
            {subtitle}
          </p>
        )}
      </div>

      {headerLinkLabel &&
        headerLinkUrl &&
        headerLinkUrl !== '/posts' &&
        !headerLinkLabel.includes('كل المقالات') && (
          <div className={cn('shrink-0', isCentered && 'pt-4')}>
            <Link
              href={headerLinkUrl}
              className={cn(
                'group inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                dark
                  ? 'border-zinc-800 bg-zinc-900 text-zinc-100 hover:bg-zinc-800'
                  : 'border-border bg-card text-foreground hover:bg-accent',
              )}
            >
              <span>{headerLinkLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </Link>
          </div>
        )}
    </div>
  )
}
