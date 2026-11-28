'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpLeft, Clock, Calendar, Zap, ShieldAlert } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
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
    ctaLabel = 'اقرأ الآن',
    fallbackAuthor = 'فريق التحرير',
  } = props

  if (!posts || posts.length === 0) return null

  return (
    <section className="py-12 bg-slate-950 text-white rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden" dir="rtl" lang="ar">
      {/* Subtle Ambient Warmth */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#6a0000]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-amber-900/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10">
        <BlockHeader {...props} />

        <div className={`grid gap-8 ${gridColumnsClass(columns)}`}>
          {posts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
            const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            const readTime = estimateReadTime(post)

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 shadow-xl transition-all duration-500 hover:-translate-y-2 hover:border-red-400/35 hover:bg-white/10 hover:shadow-black/40 hover:shadow-2xl"
              >
                <div>
                  {/* Image container */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-900 mb-5">
                    {image ? (
                      <Media
                        resource={image}
                        size="350px"
                        className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-100"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                      />
                    )}

                    {/* Glass Pill Tag */}
                    {showCategories && categories[0] && (
                      <div className="absolute top-3 right-3 z-10">
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-950/60 backdrop-blur-md px-3 py-1 text-xs font-bold text-red-200 border border-red-400/25 shadow-lg">
                          <Zap className="w-3 h-3 text-amber-300" />
                          <span>{categories[0]}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Title & Metadata */}
                  <div className="space-y-2">
                    {showDate && date && (
                      <div className="flex items-center gap-2 text-xs text-slate-300/80 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-red-300" />
                        <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                        {showReadTime && <span>• {readTime}</span>}
                      </div>
                    )}

                    <h3 className="text-xl font-bold leading-snug text-white transition-colors group-hover:text-red-200">
                      <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                    </h3>

                    {showExcerpt && post.meta?.description && (
                      <p
                        className={`text-xs text-slate-300 leading-relaxed font-light ${excerptClampClass(
                          excerptLines,
                        )}`}
                      >
                        {post.meta.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer CTA */}
                <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                  {showAuthor && <span>بقلم: {authorName}</span>}

                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#6a0000]/45 px-3.5 py-1.5 text-xs font-bold text-red-100 border border-red-400/25 transition-all hover:bg-[#6a0000] hover:text-white"
                    >
                      <span>{ctaLabel || 'اقرأ الآن'}</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
