'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { tLabel } from '@/core/i18n'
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
    ctaLabel,
    fallbackAuthor,
  } = props

  const { scrollRef, scroll } = useScrollNav(360)
  const resolvedCta = ctaLabel || tLabel('Read', 'اقرأ')

  return (
    <section className="py-8">
      <BlockHeader {...props} onPrev={() => scroll('prev')} onNext={() => scroll('next')} />

      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-6 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post, i) => {
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || undefined)

          return (
            <article
              key={post.id}
              className="group relative flex w-[310px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md sm:w-[350px]"
            >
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

                <h3 className="mb-3 line-clamp-2 text-xl font-bold text-card-foreground transition-colors group-hover:text-primary">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {post.title}
                  </Link>
                </h3>

                {showExcerpt && post.meta?.description && (
                  <p
                    className={`text-sm leading-relaxed text-muted-foreground ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
                {showAuthor && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                      {authorName.charAt(0)}
                    </div>
                    <span className="text-xs font-medium text-card-foreground">{authorName}</span>
                  </div>
                )}
                {showReadCta && (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={resolvedCta}
                  >
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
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
