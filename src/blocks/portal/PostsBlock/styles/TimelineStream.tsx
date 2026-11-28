'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpLeft, Calendar, Clock, CircleDot } from 'lucide-react'
import { Media } from '@/components/Media'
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
    ctaLabel = 'اقرأ التغطية',
    fallbackAuthor = 'فريق التحرير',
  } = props

  if (!posts || posts.length === 0) return null

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {/* Timeline Container */}
      <div className="relative pr-6 sm:pr-8 border-r-2 border-primary/20 space-y-8">
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
          const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
          const readTime = estimateReadTime(post)

          return (
            <div key={post.id} className="relative group">
              {/* Illuminated Timeline Node */}
              <div className="absolute -right-[31px] sm:-right-[39px] top-4 flex h-6 w-6 items-center justify-center rounded-full bg-background border-2 border-primary group-hover:scale-125 transition-transform group-hover:bg-primary text-primary group-hover:text-primary-foreground shadow-md">
                <CircleDot className="h-3 w-3" />
              </div>

              {/* Card content floating off node */}
              <article className="rounded-3xl border border-border/70 bg-card p-6 sm:p-7 shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:-translate-y-1">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Image container if present */}
                  {image && (
                    <div className="relative aspect-[16/10] lg:aspect-square w-full lg:w-48 shrink-0 overflow-hidden rounded-2xl bg-muted">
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
                      <div className="flex flex-wrap items-center gap-3 text-xs mb-2">
                        {showDate && date && (
                          <span className="inline-flex items-center gap-1 font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                            <Calendar className="w-3.5 h-3.5" />
                            <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                          </span>
                        )}

                        {showCategories && categories[0] && (
                          <span className="font-semibold text-muted-foreground bg-muted px-2.5 py-0.5 rounded-md">
                            {categories[0]}
                          </span>
                        )}

                        {showReadTime && (
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{readTime}</span>
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <h3 className="text-xl sm:text-2xl font-bold leading-snug text-foreground transition-colors group-hover:text-primary mb-2">
                        <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                      </h3>

                      {/* Excerpt */}
                      {showExcerpt && post.meta?.description && (
                        <p
                          className={`text-sm text-muted-foreground leading-relaxed ${excerptClampClass(
                            excerptLines,
                          )}`}
                        >
                          {post.meta.description}
                        </p>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                      {showAuthor && <span>الكاتب: {authorName}</span>}

                      {showReadCta && (
                        <Link
                          href={`/posts/${post.slug}`}
                          className="font-bold text-primary hover:underline flex items-center gap-1"
                        >
                          <span>{ctaLabel || 'اقرأ التغطية'}</span>
                          <ArrowUpLeft className="w-4 h-4" />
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
