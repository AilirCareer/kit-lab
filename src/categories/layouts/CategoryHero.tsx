import React from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Home } from 'lucide-react'
import type { Category } from '@/payload-types'
import { Media } from '@/components/Media'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishCategory } from '@/core/utilities/language'
import { cn } from '@/core/utilities/ui'

type Props = {
  category: Category
  isEnglish?: boolean
  totalPosts?: number
}

export const CategoryHero: React.FC<Props> = ({ category, isEnglish: isEnglishFromProps }) => {
  const isEnglish = isEnglishFromProps ?? isEnglishCategory(category)
  const description = sanitizeText(category.description)
  const heroImage = category.heroImage
  const ChevronIcon = isEnglish ? ChevronRight : ChevronLeft

  return (
    <div
      className={cn('container mb-8 sm:mb-10', isEnglish ? 'text-left' : 'text-right')}
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
    >
      {/* Breadcrumb Navigation */}
      <nav
        aria-label={isEnglish ? 'Breadcrumb' : 'مسار التصفح'}
        className="mb-5 flex items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link
          href="/"
          className="flex items-center gap-1 hover:text-foreground transition-colors"
        >
          <Home className="h-3.5 w-3.5" />
          <span>{isEnglish ? 'Home' : 'الرئيسية'}</span>
        </Link>
        <ChevronIcon className="h-3.5 w-3.5 text-muted-foreground/50" />
        <span className="font-semibold text-foreground truncate">{category.title}</span>
      </nav>

      {/* Hero Banner Card - Clean & Royal Modern Design */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card p-6 sm:p-8 md:p-10 shadow-lg transition-all">
        {/* Background Image (if configured) */}
        {heroImage && typeof heroImage === 'object' && (
          <div className="absolute inset-0 -z-10 overflow-hidden opacity-20 dark:opacity-15">
            <Media fill imgClassName="object-cover" resource={heroImage} />
            <div className="absolute inset-0 bg-linear-to-t from-card via-card/85 to-card/40" />
          </div>
        )}

        {/* Ambient Subtle Glow */}
        <div
          className={cn(
            'pointer-events-none absolute -top-16 h-64 w-64 rounded-full bg-[#6a0000]/15 dark:bg-red-900/20 blur-3xl',
            isEnglish ? '-left-10' : '-right-10',
          )}
        />
        <div
          className={cn(
            'pointer-events-none absolute -bottom-16 h-48 w-48 rounded-full bg-[#6a0000]/10 dark:bg-red-950/15 blur-2xl',
            isEnglish ? '-right-10' : '-left-10',
          )}
        />

        {/* Card Content */}
        <div className="relative z-10 flex flex-col items-start gap-3 max-w-4xl">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1.5 sm:h-10 rounded-full bg-linear-to-b from-[#6a0000] to-red-500 shrink-0" />
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight leading-tight">
              {category.title}
            </h1>
          </div>

          {description && (
            <p
              className={cn(
                'mt-2 text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-3xl',
                isEnglish ? 'pl-4.5 text-left' : 'pr-4.5 text-right',
              )}
            >
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

