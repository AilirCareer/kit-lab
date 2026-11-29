'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, User } from 'lucide-react'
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

export const HeroMatrixStyle: React.FC<StyleComponentProps> = (props) => {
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
    ctaLabel = tLabel('Read article', 'تصفح المقال'),
    fallbackAuthor = tLabel('Editorial Team', 'فريق التحرير'),
  } = props

  if (!posts || posts.length === 0) return null

  const heroPost = posts[0]
  const matrixPosts = posts.slice(1)

  const heroImage = heroPost ? getPostImage(heroPost) : null
  const heroCategories = heroPost ? getCategoryTitles(heroPost) : []
  const heroDate = heroPost
    ? formatDate(heroPost.publishedAt || heroPost.createdAt, dateStyle || 'long')
    : null
  const heroAuthor = heroPost
    ? getAuthorName(heroPost, fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'))
    : ''
  const heroReadTime = heroPost ? estimateReadTime(heroPost) : ''

  return (
    <section className="py-8">
      <BlockHeader {...props} />

      {/* Hero Feature Banner */}
      {heroPost && (
        <article className="group relative mb-10 overflow-hidden rounded-3xl border border-border bg-zinc-950 shadow-sm transition-shadow duration-300 hover:shadow-md">
          <div className="relative aspect-[21/9] min-h-[360px] w-full overflow-hidden sm:min-h-[420px]">
            {heroImage ? (
              <Media
                resource={heroImage}
                size="100vw"
                className="h-full w-full object-cover opacity-75 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-85"
              />
            ) : (
              <CategoryFallbackCover
                category={heroPost.categories?.[0] as any}
                title={heroPost.title}
                className="absolute inset-0"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          </div>

          <div className="absolute inset-x-0 bottom-0 max-w-4xl space-y-4 p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                <span>{tLabel('Featured', 'الرئيسية والمفضلة')}</span>
              </span>
              {showCategories && heroCategories[0] && (
                <span className="rounded-full border border-white/25 bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                  {heroCategories[0]}
                </span>
              )}
            </div>

            <h3 className="text-2xl font-extrabold leading-tight text-white transition-colors sm:text-4xl">
              <Link
                href={`/posts/${heroPost.slug}`}
                className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {heroPost.title}
              </Link>
            </h3>

            {showExcerpt && heroPost.meta?.description && (
              <p className="line-clamp-2 text-sm font-light leading-relaxed text-white/85 sm:text-base">
                {heroPost.meta.description}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-4 text-xs text-white/85">
              <div className="flex items-center gap-4">
                {showAuthor && (
                  <span>{tLabel(`By ${heroAuthor}`, `بقلم: ${heroAuthor}`)}</span>
                )}
                {showDate && heroDate && <span>• {heroDate}</span>}
                {showReadTime && <span>• {heroReadTime}</span>}
              </div>

              {showReadCta && (
                <Link
                  href={`/posts/${heroPost.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{ctaLabel || tLabel('Read article', 'تصفح المقال')}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              )}
            </div>
          </div>
        </article>
      )}

      {/* Secondary 3-Column Card Matrix */}
      {matrixPosts.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
          {matrixPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const authorName = getAuthorName(
              post,
              fallbackAuthor || tLabel('Editorial Team', 'فريق التحرير'),
            )

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="relative mb-5 aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
                    {image ? (
                      <Media
                        resource={image}
                        size="350px"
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
                    <span className="mb-2 block text-xs font-bold tracking-wide text-primary">
                      {categories[0]}
                    </span>
                  )}

                  <h4 className="mb-3 text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h4>

                  {showExcerpt && post.meta?.description && (
                    <p
                      className={`text-xs leading-relaxed text-muted-foreground ${excerptClampClass(
                        excerptLines,
                      )}`}
                    >
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  {showAuthor && (
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-primary" />
                      <span>{authorName}</span>
                    </div>
                  )}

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
