'use client'
import { cn } from '@/core/utilities/ui'
import useClickableCard from '@/core/utilities/useClickableCard'
import Link from 'next/link'
import React from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Layers } from 'lucide-react'

import type { Post } from '@/payload-types'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishPost } from '@/core/utilities/language'

export type CardPostData = Pick<Post, 'slug' | 'categories' | 'meta' | 'title'> & {
  id?: string | number
  heroImage?: any
  publishedAt?: string | null
  createdAt?: string
  doc?: {
    relationTo?: 'posts' | 'books' | string | null
    value?: unknown
  } | null
}

const formatCardDate = (dateStr?: string | null, isEnglish = false) => {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  if (isEnglish) {
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }
  return d.toLocaleDateString('ar', {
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

  const { slug, categories, meta, title, doc: nestedDoc, publishedAt, createdAt, heroImage } = doc || {}
  const { description, image: metaImage } = meta || {}

  const postImage = (heroImage && typeof heroImage !== 'string' ? heroImage : null) || (metaImage && typeof metaImage !== 'string' ? metaImage : null)
  const validCategories = Array.isArray(categories)
    ? categories.filter((c) => {
        if (!c) return false
        const categoryTitle = typeof c === 'object' ? String(c.title || '').trim().toLowerCase() : ''
        const categoryId = typeof c === 'object' ? String((c as any).id || '') : String(c)
        return categoryTitle !== 'uncategorized' && categoryTitle !== 'غير مصنف' && categoryId !== '8'
      })
    : []
  const hasCategories = validCategories.length > 0
  const firstCategory = hasCategories ? validCategories[0] : null
  const titleToUse = titleFromProps || title
  const sanitizedDescription = sanitizeText(description)
  const isEnglish = isEnglishFromProps ?? isEnglishPost(doc)
  const relationTo =
    (nestedDoc?.relationTo as 'posts' | 'books' | undefined) || relationToFromProps || 'posts'
  const href = `/${relationTo}/${slug}`
  const formattedDate = formatCardDate(publishedAt || createdAt, isEnglish)
  const isBook = relationTo === 'books'

  return (
    <article
      dir={isEnglish ? 'ltr' : 'rtl'}
      className={cn(
        'group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6a0000]/30 hover:shadow-xl hover:shadow-[#6a0000]/5 hover:cursor-pointer',
        isEnglish ? 'text-left' : 'text-right',
        className,
      )}
      ref={card.ref}
    >
      <div>
        {/* Card Image */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
          {postImage ? (
            <>
              <Media
                fill
                imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                resource={postImage}
                size="33vw"
              />
              {/* Category Badge overlay on real photos */}
              {showCategories && hasCategories && (
                <div
                  className={cn(
                    'absolute top-3 flex flex-wrap gap-1 z-10',
                    isEnglish ? 'left-3' : 'right-3',
                  )}
                >
                  {validCategories.slice(0, 1).map((category, index) => {
                    if (typeof category === 'object') {
                      const categoryTitle = category.title || (isEnglish ? 'Category' : 'تصنيف')
                      return (
                        <span
                          key={index}
                          className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md shadow-xs"
                        >
                          <Layers className="h-3 w-3 text-red-400" />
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
              category={typeof firstCategory === 'object' ? firstCategory : (firstCategory as any)}
              title={titleToUse}
              relationTo={relationTo}
            />
          )}

          {/* Type indicator for books */}
          {isBook && (
            <div
              className={cn(
                'absolute bottom-3 z-10',
                isEnglish ? 'right-3' : 'left-3',
              )}
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-600/90 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md shadow-xs">
                <BookOpen className="h-3 w-3" />
                <span>{isEnglish ? 'Book' : 'كتاب'}</span>
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Date */}
          {formattedDate && (
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Calendar className="h-3 w-3 text-muted-foreground/80" />
              <span>{formattedDate}</span>
            </div>
          )}

          {titleToUse && (
            <h3 className="text-base font-bold text-foreground leading-snug line-clamp-2 mb-2 group-hover:text-[#6a0000] dark:group-hover:text-red-400 transition-colors">
              <Link className="not-prose" href={href} ref={link.ref}>
                {titleToUse}
              </Link>
            </h3>
          )}

          {sanitizedDescription && (
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mt-2">
              {sanitizedDescription}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-border/40 text-[11px] text-muted-foreground">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 font-semibold text-[#6a0000] dark:text-red-400 transition-transform',
            isEnglish ? 'group-hover:translate-x-0.5' : 'group-hover:-translate-x-0.5',
          )}
        >
          {isBook
            ? isEnglish
              ? 'View Book'
              : 'عرض الكتاب'
            : isEnglish
              ? 'Read More'
              : 'أكمل القراءة'}
          {isEnglish ? (
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
          ) : (
            <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-1" />
          )}
        </span>
      </div>
    </article>
  )
}

