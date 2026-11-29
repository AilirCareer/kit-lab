import React from 'react'
import Link from 'next/link'
import { Home, ChevronRight, Calendar, Layers } from 'lucide-react'
import type { Post } from '@/payload-types'
import { HeroImage } from './HeroImage'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishPost } from '@/core/utilities/language'

export const PostHero: React.FC<{
  isEnglish?: boolean
  post: Post
}> = ({ isEnglish: isEnglishFromProps, post }) => {
  const isEnglish = isEnglishFromProps ?? isEnglishPost(post)
  const { categories, heroImage, publishedAt, title, meta } = post
  const description = sanitizeText(meta?.description)

  const primaryCategory =
    categories && categories.length > 0 && typeof categories[0] === 'object'
      ? categories[0]
      : null

  const formattedDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString(isEnglish ? 'en-US' : 'ar', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : isEnglish
      ? 'Publication date not specified'
      : 'تاريخ النشر غير محدد'

  return (
    <div
      className="container pt-6 pb-6 text-start"
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
    >
      <nav
        aria-label={isEnglish ? 'Post Breadcrumb' : 'مسار المقال'}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link href="/" className="flex items-center gap-1 transition-colors hover:text-foreground">
          <Home className="h-3.5 w-3.5" />
          <span>{isEnglish ? 'Home' : 'الرئيسية'}</span>
        </Link>

        {primaryCategory && (
          <>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
            <Link
              href={getCategoryPath(primaryCategory)}
              className="transition-colors hover:text-foreground"
            >
              {primaryCategory.title}
            </Link>
          </>
        )}

        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <span className="max-w-xs truncate font-semibold text-foreground sm:max-w-md">
          {title}
        </span>
      </nav>

      <div className="mx-auto mb-8 max-w-4xl text-center">
        {categories && categories.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            {categories.map((cat, idx) => {
              if (typeof cat === 'object' && cat !== null) {
                return (
                  <Link
                    key={idx}
                    href={getCategoryPath(cat)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-border bg-muted px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Layers className="h-3 w-3 text-muted-foreground" />
                    <span>{cat.title}</span>
                  </Link>
                )
              }
              return null
            })}
          </div>
        )}

        <h1
          data-search-highlight-area="true"
          className="mb-4 text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl md:text-4xl"
        >
          {title}
        </h1>

        {description && (
          <p
            data-search-highlight-area="true"
            className="mx-auto mb-6 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            {description}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 border-y border-border py-3.5 text-xs font-medium text-muted-foreground sm:gap-8">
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
