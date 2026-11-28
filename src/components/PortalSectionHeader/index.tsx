import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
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
  linkText = 'عرض المزيد',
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

  return (
    <div
      className={cn(
        'relative mb-6 sm:mb-8 flex flex-col gap-2',
        className,
      )}
      dir="rtl"
    >
      <div className="flex items-center justify-between gap-4">
        {/* Right side: Modern Title with Accent Indicator */}
        <div className="flex items-center gap-3">
          {/* Glowing Crimson Icon / Indicator */}
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6a0000]/15 to-[#990000]/10 text-[#6a0000] dark:text-red-400 border border-[#6a0000]/20 shadow-sm">
            {icon ? icon : <span className="h-2.5 w-2.5 rounded-full bg-[#6a0000] dark:bg-red-400 ring-4 ring-[#6a0000]/15 dark:ring-red-400/15" />}
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl lg:text-[1.65rem] font-black tracking-tight text-foreground transition-colors">
              {validLinkUrl ? (
                <Link
                  href={validLinkUrl}
                  className="hover:text-[#6a0000] dark:hover:text-red-400 transition-colors"
                >
                  {title}
                </Link>
              ) : (
                <span>{title}</span>
              )}
            </h2>
            {subtitle && (
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 font-normal">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Left side: Controls / View All link */}
        <div className="flex items-center gap-2.5">
          {showSliderControls && (
            <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50 backdrop-blur-sm">
              <button
                type="button"
                onClick={onNext}
                disabled={!canNext}
                aria-label="التالي"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-background text-foreground shadow-xs transition-all hover:bg-[#6a0000] hover:text-white disabled:opacity-30 disabled:hover:bg-background disabled:hover:text-foreground active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label="السابق"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-background text-foreground shadow-xs transition-all hover:bg-[#6a0000] hover:text-white disabled:opacity-30 disabled:hover:bg-background disabled:hover:text-foreground active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}

          {validLinkUrl && linkText && !isGenericPostsLink && (
            <Link
              href={validLinkUrl}
              className="group inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-card/60 px-3.5 py-1.5 text-xs font-bold text-foreground transition-all hover:border-[#6a0000]/40 hover:bg-[#6a0000]/5 hover:text-[#6a0000] dark:hover:text-red-400 backdrop-blur-sm"
            >
              <span>{linkText}</span>
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
            </Link>
          )}
        </div>
      </div>

      {/* Modern Gradient Line Accent */}
      <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-border/40">
        <div className="absolute right-0 top-0 h-full w-32 bg-gradient-to-l from-[#6a0000] via-[#990000] to-transparent" />
      </div>
    </div>
  )
}
