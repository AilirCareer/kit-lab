'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, Calendar } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { BlockHeader } from '../shared/BlockHeader'
import {
  estimateReadTime,
  excerptClampClass,
  formatDate,
  getAuthorName,
  getCategoryTitles,
  getPostImage,
  gridColumnsClass,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'

export const DarkGlassGridStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    columns = '3',
    showCategories = true,
    showAuthor = true,
    showDate = true,
    showExcerpt = true,
    showReadTime = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = tLabel('Read now', 'اقرأ الآن'),
    fallbackAuthor = tLabel('Editorial Team', 'فريق التحرير'),
  } = props

  if (!posts || posts.length === 0) return null

  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 text-zinc-50 sm:p-10">
      <BlockHeader {...props} dark />

      <div className={`grid gap-8 ${gridColumnsClass(columns)}`}>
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
            <article
              key={post.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-600"
            >
              <div>
                {/* Image container */}
                <div className="relative mb-5 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-zinc-800">
                  {image ? (
                    <Media
                      resource={image}
                      size="350px"
                      className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-100"
                    />
                  ) : (
                    <CategoryFallbackCover
                      category={post.categories?.[0] as any}
                      title={post.title}
                    />
                  )}

                  {/* Category Tag */}
                  {showCategories && categories[0] && (
                    <div className="absolute start-3 top-3 z-10">
                      <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-950/90 px-3 py-1 text-xs font-semibold text-zinc-100">
                        {categories[0]}
                      </span>
                    </div>
                  )}
                </div>

                {/* Title & Metadata */}
                <div className="space-y-2">
                  {showDate && date && (
                    <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                      <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                      <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                      {showReadTime && <span>• {readTime}</span>}
                    </div>
                  )}

                  <h3 className="text-xl font-bold leading-snug text-zinc-50 transition-colors group-hover:text-zinc-200">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  {showExcerpt && post.meta?.description && (
                    <p
                      className={`text-xs font-normal leading-relaxed text-zinc-400 ${excerptClampClass(
                        excerptLines,
                      )}`}
                    >
                      {post.meta.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Footer CTA */}
              <div className="mt-6 flex items-center justify-between border-t border-zinc-800 pt-4 text-xs text-zinc-400">
                {showAuthor && (
                  <span>{tLabel(`By ${authorName}`, `بقلم: ${authorName}`)}</span>
                )}

                {showReadCta && (
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:bg-zinc-700 hover:text-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{ctaLabel || tLabel('Read now', 'اقرأ الآن')}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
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
