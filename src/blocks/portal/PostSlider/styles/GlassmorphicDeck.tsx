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
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import { useScrollNav } from '../shared/useScrollNav'
import type { StyleComponentProps } from '../shared/types'

export const GlassmorphicDeckStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel,
  } = props

  const { scrollRef, scroll } = useScrollNav(380)
  const resolvedCta = ctaLabel || tLabel('Read', 'اقرأ')

  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-muted/40 p-6 text-foreground shadow-sm md:p-10">
      <BlockHeader
        {...props}
        onPrev={() => scroll('prev')}
        onNext={() => scroll('next')}
      />

      <div
        ref={scrollRef}
        className="relative z-10 flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null

          return (
            <article
              key={post.id}
              className="group flex w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:w-[360px]"
            >
              <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-xl border border-border bg-muted">
                {image ? (
                  <Media
                    fill
                    resource={image}
                    size="33vw"
                    imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <CategoryFallbackCover
                    category={post.categories?.[0] as any}
                    title={post.title}
                  />
                )}

                {showCategories && categories[0] && (
                  <span className="absolute start-2.5 top-2.5 rounded-full border border-border bg-background/95 px-3 py-1 text-[10px] font-bold text-foreground shadow-sm">
                    {categories[0]}
                  </span>
                )}
              </div>

              <div>
                {date && <p className="mb-1.5 text-xs text-muted-foreground">{date}</p>}
                <h3 className="mb-2 line-clamp-2 text-lg font-bold text-card-foreground transition-colors group-hover:text-primary">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {post.title}
                  </Link>
                </h3>
                {showExcerpt && post.meta?.description && (
                  <p
                    className={`text-xs leading-relaxed text-muted-foreground ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
              </div>

              {showReadCta && (
                <div className="mt-5 flex items-center justify-end border-t border-border pt-3 text-xs">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-2 font-semibold text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{resolvedCta}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
