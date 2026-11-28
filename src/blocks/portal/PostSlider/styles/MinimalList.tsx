'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { BlockHeader } from '../shared/BlockHeader'
import {
  excerptClampClass,
  formatDate,
  formatIndex,
  getCategoryTitles,
} from '../shared/helpers'
import { useScrollNav } from '../shared/useScrollNav'
import type { StyleComponentProps } from '../shared/types'

export const MinimalListStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '3',
    dateStyle = 'long',
    ctaLabel = 'اقرأ',
  } = props

  const { scrollRef, scroll } = useScrollNav(320)

  return (
    <section className="border-y border-border py-10" dir="rtl" lang="ar">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex gap-8 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post, index) => {
          const categories = getCategoryTitles(post)
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null

          return (
            <article
              key={post.id}
              className="group flex w-[280px] shrink-0 snap-start flex-col justify-between border-s-2 border-border/80 py-2 ps-6 transition-all duration-300 hover:border-primary sm:w-[320px]"
            >
              <div>
                <span className="mb-2 block text-3xl font-black text-muted-foreground/40 transition-colors group-hover:text-primary">
                  {formatIndex(index + 1)}
                </span>

                {showCategories && categories[0] && (
                  <span className="mb-2 block text-xs font-semibold tracking-wide text-primary">
                    {categories[0]}
                  </span>
                )}

                <h3 className="mb-3 line-clamp-2 text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>

                {showExcerpt && post.meta?.description && (
                  <p
                    className={`text-xs leading-relaxed text-muted-foreground ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
                {date && <span>{date}</span>}
                {showReadCta && (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex items-center gap-1 font-medium text-foreground group-hover:text-primary"
                  >
                    {ctaLabel || 'اقرأ'}
                    <ArrowUpRight className="h-3.5 w-3.5 scale-x-[-1]" />
                  </Link>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
