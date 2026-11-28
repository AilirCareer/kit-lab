'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { BlockHeader } from '../shared/BlockHeader'
import {
  excerptClampClass,
  formatIndex,
  getAuthorName,
  getCategoryTitles,
} from '../shared/helpers'
import { useScrollNav } from '../shared/useScrollNav'
import type { StyleComponentProps } from '../shared/types'

export const CardsGridStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showAuthor = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '3',
    ctaLabel = 'اقرأ',
    fallbackAuthor = 'فريق التحرير',
  } = props

  const { scrollRef, scroll } = useScrollNav(360)

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-6 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post, i) => {
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')

          return (
            <article
              key={post.id}
              className="group relative flex w-[310px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card p-6 shadow-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl sm:w-[350px]"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-blue-500 via-indigo-500 to-purple-500" />

              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  {showCategories && categories[0] ? (
                    <span className="rounded-md bg-primary/10 px-3 py-1 text-xs font-bold tracking-wide text-primary">
                      {categories[0]}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatIndex(i + 1)}
                    </span>
                  )}
                </div>

                <h3 className="mb-3 line-clamp-2 text-xl font-bold text-foreground transition-colors group-hover:text-primary">
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>

                {showExcerpt && post.meta?.description && (
                  <p
                    className={`text-sm leading-relaxed text-muted-foreground ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-4">
                {showAuthor && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {authorName.charAt(0)}
                    </div>
                    <span className="text-xs font-medium text-foreground">{authorName}</span>
                  </div>
                )}
                {showReadCta && (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="rounded-full bg-accent p-2 transition-colors hover:bg-primary hover:text-primary-foreground"
                    aria-label={ctaLabel || 'اقرأ'}
                  >
                    <ArrowUpRight className="h-4 w-4 scale-x-[-1]" />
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
