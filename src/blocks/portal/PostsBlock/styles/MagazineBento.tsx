'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, Clock, Calendar, Flame } from 'lucide-react'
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
    ctaLabel = tLabel('Read article', 'اقرأ المقال'),
    fallbackAuthor = tLabel('Editorial Team', 'فريق التحرير'),
  } = props

  if (!posts || posts.length === 0) return null

  const leadPost = posts[0]
  const secondaryPosts = posts.slice(1, 4)
  const remainingPosts = posts.slice(4)

  const leadImage = leadPost ? getPostImage(leadPost) : null
  const leadCategories = leadPost ? getCategoryTitles(leadPost) : []
  const leadDate = leadPost
    ? formatDate(leadPost.publishedAt || leadPost.createdAt, dateStyle || 'long')
    : null
  const leadAuthor = leadPost
    ? getAuthorName(leadPost, fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'))
    : ''
  const leadReadTime = leadPost ? estimateReadTime(leadPost) : ''

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      {/* Main Bento Layout Grid */}
      <div className="mb-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Lead Feature Post (7 Columns) */}
        {leadPost && (
          <article className="group relative flex min-h-[440px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-zinc-950 shadow-sm transition-shadow duration-300 hover:shadow-md sm:min-h-[520px] lg:col-span-7">
            {leadImage ? (
              <Media
                resource={leadImage}
                size="(max-width: 1024px) 100vw, 60vw"
                className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-90"
              />
            ) : (
              <CategoryFallbackCover
                category={leadPost.categories?.[0] as any}
                title={leadPost.title}
                className="absolute inset-0"
              />
            )}

            {/* Scrim Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

            {/* Top Pill / Badge */}
            <div className="absolute start-6 top-6 z-10 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-sm">
                <Flame className="h-3.5 w-3.5" />
                <span>{tLabel('Featured story', 'قصة بارزة')}</span>
              </span>
              {showCategories && leadCategories[0] && (
                <span className="rounded-full border border-white/25 bg-black/60 px-3 py-1 text-xs font-bold text-white">
                  {leadCategories[0]}
                </span>
              )}
            </div>

            {/* Content Container */}
            <div className="relative z-10 space-y-4 p-7 text-white sm:p-10">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-white/85">
                {showDate && leadDate && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <time dateTime={leadPost.publishedAt || leadPost.createdAt}>{leadDate}</time>
                  </div>
                )}
                {showReadTime && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{leadReadTime}</span>
                  </div>
                )}
              </div>

              <h3 className="text-2xl font-extrabold leading-tight text-white transition-colors sm:text-4xl">
                <Link
                  href={`/posts/${leadPost.slug}`}
                  className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {leadPost.title}
                </Link>
              </h3>

              {showExcerpt && leadPost.meta?.description && (
                <p className="line-clamp-2 max-w-2xl text-sm font-light leading-relaxed text-white/85 sm:text-base">
                  {leadPost.meta.description}
                </p>
              )}

              <div className="flex items-center justify-between border-t border-white/20 pt-4 text-xs">
                {showAuthor && (
                  <span className="font-semibold text-white/90">
                    {tLabel(`By ${leadAuthor}`, `بقلم: ${leadAuthor}`)}
                  </span>
                )}
                {showReadCta && (
                  <Link
                    href={`/posts/${leadPost.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-bold text-zinc-950 transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{ctaLabel || tLabel('Read article', 'اقرأ المقال')}</span>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        )}

        {/* Secondary Stacked List (5 Columns) */}
        {secondaryPosts.length > 0 && (
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            {secondaryPosts.map((post) => {
              const image = getPostImage(post)
              const categories = getCategoryTitles(post)
              const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

              return (
                <article
                  key={post.id}
                  className="group relative flex items-center gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-28">
                    {image ? (
                      <Media
                        resource={image}
                        size="120px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                        size="sm"
                      />
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-center space-y-1.5">
                    {showCategories && categories[0] && (
                      <span className="truncate text-xs font-bold text-primary">
                        {categories[0]}
                      </span>
                    )}

                    <h4 className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                      <Link
                        href={`/posts/${post.slug}`}
                        className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {post.title}
                      </Link>
                    </h4>

                    {showDate && date && (
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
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
        <div className="grid grid-cols-1 gap-6 pt-4 md:grid-cols-2 lg:grid-cols-3">
          {remainingPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-5 text-card-foreground transition-all duration-300 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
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
                    <span className="mb-2 block text-xs font-bold text-primary">
                      {categories[0]}
                    </span>
                  )}

                  <h4 className="mb-2 text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h4>

                  {showExcerpt && post.meta?.description && (
                    <p className={`text-xs text-muted-foreground ${excerptClampClass(excerptLines)}`}>
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  {showDate && date && <span>{date}</span>}
                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2 font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{tLabel('Read', 'اقرأ')}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
