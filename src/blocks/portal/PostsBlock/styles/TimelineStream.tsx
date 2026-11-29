'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, Calendar, Clock, CircleDot } from 'lucide-react'
import { Media } from '@/components/Media'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import {
  estimateReadTime,
  excerptClampClass,
  formatDate,
  getAuthorName,
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'

export const TimelineStreamStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadTime = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = tLabel('Read coverage', 'اقرأ التغطية'),
    fallbackAuthor = tLabel('Editorial Team', 'فريق التحرير'),
  } = props

  if (!posts || posts.length === 0) return null

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      {/* Timeline Container */}
      <div className="relative space-y-8 border-s-2 border-border ps-6 sm:ps-8">
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(
            post,
            fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'),
          )
          const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
          const readTime = estimateReadTime(post)

          return (
            <div key={post.id} className="group relative">
              {/* Timeline Node */}
              <div className="absolute -start-[37px] top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 border-primary bg-background text-primary shadow-sm transition-transform group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground sm:-start-[45px]">
                <CircleDot className="h-3 w-3" />
              </div>

              {/* Card content floating off node */}
              <article className="rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-7">
                <div className="flex flex-col gap-6 lg:flex-row">
                  {/* Image container if present */}
                  {image && (
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-2xl bg-muted lg:aspect-square lg:w-48">
                      <Media
                        resource={image}
                        size="240px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}

                  {/* Body Content */}
                  <div className="flex flex-1 flex-col justify-between space-y-3">
                    <div>
                      {/* Meta badges row */}
                      <div className="mb-2 flex flex-wrap items-center gap-3 text-xs">
                        {showDate && date && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 font-bold text-primary">
                            <Calendar className="h-3.5 w-3.5" />
                            <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                          </span>
                        )}

                        {showCategories && categories[0] && (
                          <span className="rounded-md bg-muted px-2.5 py-0.5 font-semibold text-muted-foreground">
                            {categories[0]}
                          </span>
                        )}

                        {showReadTime && (
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{readTime}</span>
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <h3 className="mb-2 text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-2xl">
                        <Link
                          href={`/posts/${post.slug}`}
                          className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {post.title}
                        </Link>
                      </h3>

                      {/* Excerpt */}
                      {showExcerpt && post.meta?.description && (
                        <p
                          className={`text-sm leading-relaxed text-muted-foreground ${excerptClampClass(
                            excerptLines,
                          )}`}
                        >
                          {post.meta.description}
                        </p>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                      {showAuthor && (
                        <span>{tLabel(`By ${authorName}`, `الكاتب: ${authorName}`)}</span>
                      )}

                      {showReadCta && (
                        <Link
                          href={`/posts/${post.slug}`}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>{ctaLabel || tLabel('Read coverage', 'اقرأ التغطية')}</span>
                          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            </div>
          )
        })}
      </div>
    </section>
  )
}
