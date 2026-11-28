'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpLeft, Clock, Calendar, Flame } from 'lucide-react'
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
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'

export const MagazineBentoStyle: React.FC<StyleComponentProps> = (props) => {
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
    ctaLabel = 'اقرأ المقال',
    fallbackAuthor = 'فريق التحرير',
  } = props

  if (!posts || posts.length === 0) return null

  const leadPost = posts[0]
  const secondaryPosts = posts.slice(1, 4)
  const remainingPosts = posts.slice(4)

  const leadImage = leadPost ? getPostImage(leadPost) : null
  const leadCategories = leadPost ? getCategoryTitles(leadPost) : []
  const leadDate = leadPost ? formatDate(leadPost.publishedAt || leadPost.createdAt, dateStyle || 'long') : null
  const leadAuthor = leadPost ? getAuthorName(leadPost, fallbackAuthor || 'فريق التحرير') : ''
  const leadReadTime = leadPost ? estimateReadTime(leadPost) : ''

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {/* Main Bento Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Lead Feature Post (7 Columns) */}
        {leadPost && (
          <article className="lg:col-span-7 group relative flex flex-col justify-end overflow-hidden rounded-3xl border border-border/80 bg-black min-h-[440px] sm:min-h-[520px] shadow-xl transition-all duration-500 hover:shadow-2xl">
            {leadImage ? (
              <Media
                resource={leadImage}
                size="(max-width: 1024px) 100vw, 60vw"
                className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-80"
              />
            ) : (
              <CategoryFallbackCover
                category={leadPost.categories?.[0] as any}
                title={leadPost.title}
                className="absolute inset-0"
              />
            )}

            {/* Gradient Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

            {/* Top Pill / Badge */}
            <div className="absolute top-6 right-6 flex items-center gap-2 z-10">
              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
                <Flame className="w-3.5 h-3.5" />
                <span>قصة بارزة</span>
              </span>
              {showCategories && leadCategories[0] && (
                <span className="rounded-full bg-white/20 backdrop-blur-md px-3 py-1 text-xs font-bold text-white border border-white/20">
                  {leadCategories[0]}
                </span>
              )}
            </div>

            {/* Content Container */}
            <div className="relative z-10 p-7 sm:p-10 text-white space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-white/80 font-medium">
                {showDate && leadDate && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary-foreground" />
                    <time dateTime={leadPost.publishedAt || leadPost.createdAt}>{leadDate}</time>
                  </div>
                )}
                {showReadTime && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-primary-foreground" />
                    <span>{leadReadTime}</span>
                  </div>
                )}
              </div>

              <h3 className="text-2xl sm:text-4xl font-extrabold leading-tight text-white transition-colors group-hover:text-primary-foreground">
                <Link href={`/posts/${leadPost.slug}`}>{leadPost.title}</Link>
              </h3>

              {showExcerpt && leadPost.meta?.description && (
                <p className="text-sm sm:text-base text-white/80 line-clamp-2 leading-relaxed max-w-2xl font-light">
                  {leadPost.meta.description}
                </p>
              )}

              <div className="pt-4 flex items-center justify-between border-t border-white/20 text-xs">
                {showAuthor && (
                  <span className="font-semibold text-white/90">بقلم: {leadAuthor}</span>
                )}
                {showReadCta && (
                  <Link
                    href={`/posts/${leadPost.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-bold text-black transition-all hover:bg-primary hover:text-white"
                  >
                    <span>{ctaLabel || 'اقرأ المقال'}</span>
                    <ArrowUpLeft className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        )}

        {/* Secondary Stacked List (5 Columns) */}
        {secondaryPosts.length > 0 && (
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {secondaryPosts.map((post) => {
              const image = getPostImage(post)
              const categories = getCategoryTitles(post)
              const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

              return (
                <article
                  key={post.id}
                  className="group relative flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all duration-300 hover:border-primary/40 hover:shadow-md hover:-translate-y-1"
                >
                  <div className="relative aspect-square w-24 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {image ? (
                      <Media
                        resource={image}
                        size="120px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                        size="sm"
                      />
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-center space-y-1.5 min-w-0">
                    {showCategories && categories[0] && (
                      <span className="text-xs font-bold text-primary truncate">
                        {categories[0]}
                      </span>
                    )}

                    <h4 className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2">
                      <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                    </h4>

                    {showDate && date && (
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <time dateTime={post.publishedAt || post.createdAt}>{date}</time>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* Remaining Cards Grid */}
      {remainingPosts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          {remainingPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted mb-4">
                    {image ? (
                      <Media
                        resource={image}
                        size="300px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                      />
                    )}
                  </div>

                  {showCategories && categories[0] && (
                    <span className="text-xs font-bold text-primary mb-2 block">
                      {categories[0]}
                    </span>
                  )}

                  <h4 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary mb-2">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h4>

                  {showExcerpt && post.meta?.description && (
                    <p className={`text-xs text-muted-foreground ${excerptClampClass(excerptLines)}`}>
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                  {showDate && date && <span>{date}</span>}
                  <Link
                    href={`/posts/${post.slug}`}
                    className="font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>اقرأ</span>
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
