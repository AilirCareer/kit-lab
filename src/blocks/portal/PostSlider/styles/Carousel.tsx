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

export const CarouselStyle: React.FC<StyleComponentProps> = (props) => {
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

  const { scrollRef, scroll } = useScrollNav(380)

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-6 scroll-smooth select-none"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null

          return (
            <article
              key={post.id}
              className="group flex w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:border-primary/40 hover:shadow-xl sm:w-[360px]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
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
                  <div className="absolute start-3 top-3">
                    <span className="rounded-full border border-border/50 bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur-md">
                      {categories[0]}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  {date && (
                    <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{date}</span>
                    </div>
                  )}
                  <h3 className="line-clamp-2 text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>
                  {showExcerpt && post.meta?.description && (
                    <p
                      className={`mt-2 text-sm text-muted-foreground ${excerptClampClass(excerptLines)}`}
                    >
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  {showAuthor && (
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                        {authorName.charAt(0)}
                      </div>
                      <span className="font-medium text-foreground">{authorName}</span>
                    </div>
                  )}
                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary transition-transform group-hover:-translate-x-1"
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
