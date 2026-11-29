'use client'
import { cn } from '@/core/utilities/ui'
import useClickableCard from '@/core/utilities/useClickableCard'
import Link from 'next/link'
import React from 'react'
import { ArrowRight, BookOpen, Calendar, Layers } from 'lucide-react'

import type { Post } from '@/payload-types'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { siteConfig } from '@/config/site.config'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishPost } from '@/core/utilities/language'

export type CardPostData = Pick<Post, 'slug' | 'categories' | 'meta' | 'title'> & {
  id?: string | number
  heroImage?: unknown
  publishedAt?: string | null
  createdAt?: string
  doc?: {
    relationTo?: 'posts' | 'books' | string | null
    value?: unknown
  } | null
}

const formatCardDate = (dateStr?: string | null, isEnglish = true) => {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  return d.toLocaleDateString(isEnglish ? 'en-US' : 'ar', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export const Card: React.FC<{
  alignItems?: 'center'
  className?: string
  doc?: CardPostData
  isEnglish?: boolean
  relationTo?: 'posts' | 'books'
  showCategories?: boolean
  title?: string
}> = (props) => {
  const { card, link } = useClickableCard({})
  const {
    className,
    doc,
    isEnglish: isEnglishFromProps,
    relationTo: relationToFromProps,
    showCategories = true,
    title: titleFromProps,
  } = props

  const { slug, categories, meta, title, doc: nestedDoc, publishedAt, createdAt, heroImage } =
    doc || {}
  const { description, image: metaImage } = meta || {}

  const postImage =
    (heroImage && typeof heroImage === 'object' ? heroImage : null) ||
    (metaImage && typeof metaImage === 'object' ? metaImage : null)
  const validCategories = Array.isArray(categories)
    ? categories.filter((c) => {
        if (!c) return false
        const categoryTitle =
          typeof c === 'object' ? String(c.title || '').trim().toLowerCase() : ''
        return categoryTitle !== 'uncategorized' && categoryTitle !== 'غير مصنف'
      })
    : []
  const hasCategories = validCategories.length > 0
  const firstCategory = hasCategories ? validCategories[0] : null
  const titleToUse = titleFromProps || title
  const sanitizedDescription = sanitizeText(description)
  const isEnglish =
    isEnglishFromProps ??
    (siteConfig.locale.defaultLanguage === 'en' ? isEnglishPost(doc) || true : isEnglishPost(doc))
  const relationTo =
    (nestedDoc?.relationTo as 'posts' | 'books' | undefined) || relationToFromProps || 'posts'
  const href = `/${relationTo}/${slug}`
  const formattedDate = formatCardDate(publishedAt || createdAt, isEnglish)
  const isBook = relationTo === 'books'

  return (
    <article
      dir={isEnglish ? 'ltr' : 'rtl'}
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card text-start transition-colors duration-150 hover:border-foreground/25 hover:cursor-pointer',
        className,
      )}
      ref={card.ref}
    >
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-muted">
          {postImage ? (
            <>
              <Media
                fill
                imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                resource={postImage as React.ComponentProps<typeof Media>['resource']}
                size="33vw"
              />
              {showCategories && hasCategories && (
                <div className="absolute start-3 top-3 z-10 flex flex-wrap gap-1">
                  {validCategories.slice(0, 1).map((category, index) => {
                    if (typeof category === 'object') {
                      const categoryTitle = category.title || (isEnglish ? 'Category' : 'تصنيف')
                      return (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground"
                        >
                          <Layers className="h-3 w-3 text-muted-foreground" />
                          <span>{categoryTitle}</span>
                        </span>
                      )
                    }
                    return null
                  })}
                </div>
              )}
            </>
          ) : (
            <CategoryFallbackCover
              category={
                typeof firstCategory === 'object'
                  ? firstCategory
                  : firstCategory != null
                    ? String(firstCategory)
                    : null
              }
              title={titleToUse}
              relationTo={relationTo}
            />
          )}

          {isBook && (
            <div className="absolute bottom-3 end-3 z-10">
              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground">
                <BookOpen className="h-3 w-3 text-muted-foreground" />
                <span>{isEnglish ? 'Book' : 'كتاب'}</span>
              </span>
            </div>
          )}
        </div>

        <div className="p-5">
          {formattedDate && (
            <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formattedDate}</span>
            </div>
          )}

          {titleToUse && (
            <h3 className="mb-2 line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:underline underline-offset-4">
              <Link
                className="not-prose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                href={href}
                ref={link.ref}
              >
                {titleToUse}
              </Link>
            </h3>
          )}

          {sanitizedDescription && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {sanitizedDescription}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          {isBook
            ? isEnglish
              ? 'View book'
              : 'عرض الكتاب'
            : isEnglish
              ? 'Read more'
              : 'أكمل القراءة'}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
        </span>
      </div>
    </article>
  )
}
