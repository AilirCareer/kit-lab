'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import {
  excerptClampClass,
  formatDate,
  getAuthorName,
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import { useScrollNav } from '../shared/useScrollNav'
import type { StyleComponentProps } from '../shared/types'

/** Magazine-style peek strip: tall image cards with overlay meta */
export const MagazinePeekStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel,
    fallbackAuthor,
  } = props

  const { scrollRef, scroll } = useScrollNav(300)
  const resolvedCta = ctaLabel || tLabel('Read', 'اقرأ')

  return (
    <section className="py-8">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || undefined)
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null

          return (
            <article
              key={post.id}
              className="group relative h-[420px] w-[260px] shrink-0 snap-start overflow-hidden rounded-[1.75rem] border border-border bg-muted text-white shadow-sm sm:w-[280px]"
            >
              <Link
                href={`/posts/${post.slug}`}
                className="absolute inset-0 z-10 rounded-[1.75rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                aria-label={post.title || resolvedCta}
              />
              {image ? (
                <Media
                  fill
                  resource={image}
                  size="30vw"
                  imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <CategoryFallbackCover
                  category={post.categories?.[0] as any}
                  title={post.title}
                  className="absolute inset-0"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] p-5">
                {showCategories && categories[0] && (
                  <span className="mb-2 inline-block rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {categories[0]}
                  </span>
                )}
                <h3 className="line-clamp-3 text-lg font-bold tracking-tight text-white">{post.title}</h3>
                {showExcerpt && post.meta?.description && (
                  <p
                    className={`mt-2 text-xs text-white/80 ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-white/75">
                  {showAuthor && <span>{authorName}</span>}
                  {date && <span>{date}</span>}
                  {showReadCta && (
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <span>{resolvedCta}</span>
                      <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                    </span>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
