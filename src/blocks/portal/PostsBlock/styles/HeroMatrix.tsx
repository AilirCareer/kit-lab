'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpLeft, Clock, Calendar, User } from 'lucide-react'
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
    ctaLabel = 'تصفح المقال',
    fallbackAuthor = 'فريق التحرير',
  } = props

  if (!posts || posts.length === 0) return null

  const heroPost = posts[0]
  const matrixPosts = posts.slice(1)

  const heroImage = heroPost ? getPostImage(heroPost) : null
  const heroCategories = heroPost ? getCategoryTitles(heroPost) : []
  const heroDate = heroPost ? formatDate(heroPost.publishedAt || heroPost.createdAt, dateStyle || 'long') : null
  const heroAuthor = heroPost ? getAuthorName(heroPost, fallbackAuthor || 'فريق التحرير') : ''
  const heroReadTime = heroPost ? estimateReadTime(heroPost) : ''

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <BlockHeader {...props} />

      {/* Hero Feature Banner */}
      {heroPost && (
        <article className="group relative overflow-hidden rounded-3xl border border-border/80 bg-slate-950 mb-10 shadow-2xl transition-all duration-500 hover:shadow-primary/20">
          <div className="relative aspect-[21/9] min-h-[360px] sm:min-h-[420px] w-full overflow-hidden">
            {heroImage ? (
              <Media
                resource={heroImage}
                size="100vw"
                className="h-full w-full object-cover opacity-60 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-75"
              />
            ) : (
              <CategoryFallbackCover
                category={heroPost.categories?.[0] as any}
                title={heroPost.title}
                className="absolute inset-0"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
          </div>

          <div className="absolute bottom-0 inset-x-0 p-6 sm:p-10 text-white space-y-4 max-w-4xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                <span>الرئيسية والمفضلة</span>
              </span>
              {showCategories && heroCategories[0] && (
                <span className="rounded-full bg-white/10 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white/90 border border-white/20">
                  {heroCategories[0]}
                </span>
              )}
            </div>

            <h3 className="text-2xl sm:text-4xl font-extrabold leading-tight text-white transition-colors group-hover:text-primary-foreground">
              <Link href={`/posts/${heroPost.slug}`}>{heroPost.title}</Link>
            </h3>

            {showExcerpt && heroPost.meta?.description && (
              <p className="text-sm sm:text-base text-white/80 line-clamp-2 leading-relaxed font-light">
                {heroPost.meta.description}
              </p>
            )}

            <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 text-xs text-white/80">
              <div className="flex items-center gap-4">
                {showAuthor && <span>بقلم: {heroAuthor}</span>}
                {showDate && heroDate && <span>• {heroDate}</span>}
                {showReadTime && <span>• {heroReadTime}</span>}
              </div>

              {showReadCta && (
                <Link
                  href={`/posts/${heroPost.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-all hover:bg-primary/90 hover:scale-105"
                >
                  <span>{ctaLabel || 'تصفح المقال'}</span>
                  <ArrowUpLeft className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </article>
      )}

      {/* Secondary 3-Column Card Matrix */}
      {matrixPosts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {matrixPosts.map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const authorName = getAuthorName(post, fallbackAuthor || 'فريق التحرير')
            const date = formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')

            return (
              <article
                key={post.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-primary/40"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted mb-5">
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
                    <span className="text-xs font-bold text-primary tracking-wide mb-2 block">
                      {categories[0]}
                    </span>
                  )}

                  <h4 className="text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-primary mb-3">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h4>

                  {showExcerpt && post.meta?.description && (
                    <p className={`text-xs text-muted-foreground leading-relaxed ${excerptClampClass(excerptLines)}`}>
                      {post.meta.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
                  {showAuthor && (
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-primary" />
                      <span>{authorName}</span>
                    </div>
                  )}

                  {showReadCta && (
                    <Link
                      href={`/posts/${post.slug}`}
                      className="font-bold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>اقرأ</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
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
