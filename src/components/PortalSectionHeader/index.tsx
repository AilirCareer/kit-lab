import React from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface PortalSectionHeaderProps {
  title: string
  subtitle?: string | null
  icon?: React.ReactNode
  linkUrl?: string
  linkText?: string
  className?: string
  onPrev?: () => void
  onNext?: () => void
  showSliderControls?: boolean
  canPrev?: boolean
  canNext?: boolean
}

export const PortalSectionHeader: React.FC<PortalSectionHeaderProps> = ({
  title,
  subtitle,
  icon,
  linkUrl,
  linkText,
  className,
  onPrev,
  onNext,
  showSliderControls,
  canPrev = true,
  canNext = true,
}) => {
  const isGenericPostsLink =
    linkUrl === '/posts' || (linkText && linkText.includes('كل المقالات'))

  const validLinkUrl = !isGenericPostsLink && linkUrl ? linkUrl : undefined
  const resolvedLinkText = linkText || tLabel('View all', 'عرض المزيد')

  return (
    <div className={cn('mb-6 flex flex-col gap-3 border-b border-border pb-4 sm:mb-8', className)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              {icon}
            </div>
          )}

          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {validLinkUrl ? (
                <Link
                  href={validLinkUrl}
                  className="hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  {title}
                </Link>
              ) : (
                <span>{title}</span>
              )}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showSliderControls && (
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label={tLabel('Previous', 'السابق')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-background text-foreground transition-colors hover:bg-accent disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label={tLabel('Next', 'التالي')}
                className="flex h-9 w-9 items-center justify-center rounded-md bg-background text-foreground transition-colors hover:bg-accent disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          )}

          {validLinkUrl && resolvedLinkText && !isGenericPostsLink && (
            <Link
              href={validLinkUrl}
              className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{resolvedLinkText}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
