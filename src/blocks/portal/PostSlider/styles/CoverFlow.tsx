'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpRight, Calendar } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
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

/** Cover-flow feature: oversized lead card + trailing medium cards */
export const CoverFlowStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = 'اقرأ',
    fallbackAuthor = 'فريق التحرير',
  } = props

  const { scrollRef, scroll } = useScrollNav(420)

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory pb-6 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post, index) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null
          const isLead = index === 0

          return (
            <article
              key={post.id}
              className={`group relative shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card transition-all duration-300 hover:border-primary/40 hover:shadow-xl ${
                isLead
                  ? 'flex w-[min(92vw,560px)] flex-col sm:w-[520px]'
                  : 'flex w-[300px] flex-col sm:w-[340px]'
              }`}
            >
              <div
                className={`relative w-full overflow-hidden bg-muted ${
                  isLead ? 'aspect-[16/11] min-h-[280px]' : 'aspect-[16/10]'
                }`}
              >
                {image ? (
                  <Media
                    fill
                    resource={image}
                    size={isLead ? '60vw' : '30vw'}
                    imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <CategoryFallbackCover
                    category={post.categories?.[0] as any}
                    title={post.title}
                  />
                )}
                {showCategories && categories[0] && (
                  <span className="absolute start-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur-md">
                    {categories[0]}
                  </span>
                )}
              </div>

              <div className={`flex flex-1 flex-col ${isLead ? 'p-6 md:p-7' : 'p-5'}`}>
                {date && (
                  <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    {date}
                  </div>
                )}
                <h3
                  className={`font-bold tracking-tight text-foreground transition-colors group-hover:text-primary ${
                    isLead
                      ? 'line-clamp-3 text-2xl md:text-3xl'
                      : 'line-clamp-2 text-lg'
                  }`}
                >
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>
                {showExcerpt && post.meta?.description && (
                  <p
                    className={`mt-2 text-sm text-muted-foreground ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-5 text-xs text-muted-foreground">
                  {showAuthor && (
                    <span className="font-medium text-foreground">{authorName}</span>
                  )}
                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary"
                    >
                      {ctaLabel || 'اقرأ'}
                      <ArrowUpRight className="h-3.5 w-3.5 scale-x-[-1]" />
                    </Link>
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
