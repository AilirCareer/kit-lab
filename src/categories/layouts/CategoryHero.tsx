import React from 'react'
import Link from 'next/link'
import { ChevronRight, Home } from 'lucide-react'
import type { Category } from '@/payload-types'
import { Media } from '@/components/Media'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishCategory } from '@/core/utilities/language'

type Props = {
  category: Category
  isEnglish?: boolean
  totalPosts?: number
}

export const CategoryHero: React.FC<Props> = ({
  category,
  isEnglish: isEnglishFromProps,
  totalPosts,
}) => {
  const isEnglish = isEnglishFromProps ?? isEnglishCategory(category)
  const description = sanitizeText(category.description)
  const heroImage = category.heroImage

  return (
    <div
      className="container mb-8 text-start sm:mb-10"
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
    >
      <nav
        aria-label={isEnglish ? 'Breadcrumb' : 'مسار التصفح'}
        className="mb-5 flex items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link href="/" className="flex items-center gap-1 transition-colors hover:text-foreground">
          <Home className="h-3.5 w-3.5" />
          <span>{isEnglish ? 'Home' : 'الرئيسية'}</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 rtl:rotate-180" />
        <span className="truncate font-semibold text-foreground">{category.title}</span>
      </nav>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 md:p-10">
        {heroImage && typeof heroImage === 'object' && (
          <div className="absolute inset-0 -z-10 overflow-hidden opacity-15">
            <Media fill imgClassName="object-cover" resource={heroImage} />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/85 to-card/50" />
          </div>
        )}

        <div className="relative z-10 flex max-w-4xl flex-col items-start gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-8 w-1 shrink-0 rounded-full bg-primary sm:h-10" />
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              {category.title}
            </h1>
            {typeof totalPosts === 'number' && totalPosts > 0 && (
              <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold tabular-nums text-secondary-foreground">
                {isEnglish ? `${totalPosts} articles` : `${totalPosts} مقالاً`}
              </span>
            )}
          </div>

          {description && (
            <p className="mt-1 max-w-3xl ps-4 text-start text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
