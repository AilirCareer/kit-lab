import React from 'react'
import Link from 'next/link'
import { Home, ChevronLeft, ChevronRight, Calendar, Layers } from 'lucide-react'
import type { Post } from '@/payload-types'
import { HeroImage } from './HeroImage'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishPost } from '@/core/utilities/language'
import { cn } from '@/core/utilities/ui'

export const PostHero: React.FC<{
  isEnglish?: boolean
  post: Post
}> = ({ isEnglish: isEnglishFromProps, post }) => {
  const isEnglish = isEnglishFromProps ?? isEnglishPost(post)
  const { categories, heroImage, publishedAt, title, meta } = post
  const description = sanitizeText(meta?.description)
  const ChevronIcon = isEnglish ? ChevronRight : ChevronLeft

  const primaryCategory =
    categories && categories.length > 0 && typeof categories[0] === 'object'
      ? categories[0]
      : null

  // Format date according to language
  const formattedDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString(isEnglish ? 'en-US' : 'ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : isEnglish
      ? 'Publication date not specified'
      : 'تاريخ النشر غير محدد'

  return (
    <div
      className={cn('container pt-6 pb-6', isEnglish ? 'text-left' : 'text-right')}
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
    >
      {/* Breadcrumb Navigation */}
      <nav
        aria-label={isEnglish ? 'Post Breadcrumb' : 'مسار المقال'}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link href="/" className="flex items-center gap-1 hover:text-foreground transition-colors">
          <Home className="h-3.5 w-3.5" />
          <span>{isEnglish ? 'Home' : 'الرئيسية'}</span>
        </Link>

        {primaryCategory && (
          <>
            <ChevronIcon className="h-3.5 w-3.5 text-muted-foreground/60" />
            <Link
              href={getCategoryPath(primaryCategory)}
              className="hover:text-foreground transition-colors"
            >
              {primaryCategory.title}
            </Link>
          </>
        )}

        <ChevronIcon className="h-3.5 w-3.5 text-muted-foreground/60" />
        <span className="font-semibold text-foreground truncate max-w-xs sm:max-w-md">
          {title}
        </span>
      </nav>

      {/* Article Header Details */}
      <div className="max-w-4xl mx-auto text-center mb-8">
        {/* Categories Badges */}
        {categories && categories.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            {categories.map((cat, idx) => {
              if (typeof cat === 'object' && cat !== null) {
                return (
                  <Link
                    key={idx}
                    href={getCategoryPath(cat)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#6a0000]/30 bg-[#6a0000]/10 px-3.5 py-1 text-xs font-bold text-[#6a0000] dark:text-red-400 hover:bg-[#6a0000]/20 transition-colors"
                  >
                    <Layers className="h-3 w-3" />
                    <span>{cat.title}</span>
                  </Link>
                )
              }
              return null
            })}
          </div>
        )}

        {/* Title */}
        <h1
          data-search-highlight-area="true"
          className="text-2xl sm:text-3xl md:text-4xl font-black text-foreground leading-tight tracking-tight mb-4"
        >
          {title}
        </h1>

        {/* Subtitle / Excerpt */}
        {description && (
          <p
            data-search-highlight-area="true"
            className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto mb-6"
          >
            {description}
          </p>
        )}

        {/* Meta Bar: Date */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs font-medium text-muted-foreground border-y border-border/80 py-3.5">
          {publishedAt && (
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <time dateTime={publishedAt}>{formattedDate}</time>
            </div>
          )}
        </div>
      </div>

      {heroImage && typeof heroImage === 'object' && (
        <HeroImage resource={heroImage} caption={heroImage.alt} isEnglish={isEnglish} />
      )}
    </div>
  )
}

