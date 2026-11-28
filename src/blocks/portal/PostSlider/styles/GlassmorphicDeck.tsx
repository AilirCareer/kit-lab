'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { BlockHeader } from '../shared/BlockHeader'
import {
  excerptClampClass,
  formatDate,
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import { useScrollNav } from '../shared/useScrollNav'
import type { StyleComponentProps } from '../shared/types'

export const GlassmorphicDeckStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts,
    showCategories = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    excerptLines = '2',
    dateStyle = 'long',
    ctaLabel = 'اقرأ',
  } = props

  const { scrollRef, scroll } = useScrollNav(380)

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-6 text-white shadow-2xl md:p-10"
      dir="rtl"
      lang="ar"
    >
      <div className="pointer-events-none absolute end-1/4 top-0 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 start-1/4 h-96 w-96 rounded-full bg-cyan-600/20 blur-3xl" />

      <BlockHeader
        {...props}
        dark
        onPrev={() => scroll('prev')}
        onNext={() => scroll('next')}
      />

      <div
        ref={scrollRef}
        className="relative z-10 flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {posts.map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const date = showDate
            ? formatDate(post.publishedAt || post.createdAt, dateStyle || 'long')
            : null

          return (
            <article
              key={post.id}
              className="group flex w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] hover:border-cyan-400/40 sm:w-[360px]"
            >
              <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-xl border border-white/5 bg-slate-900">
                {image ? (
                  <Media
                    fill
                    resource={image}
                    size="33vw"
                    imgClassName="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <CategoryFallbackCover
                    category={post.categories?.[0] as any}
                    title={post.title}
                  />
                )}

                {showCategories && categories[0] && (
                  <span className="absolute start-2.5 top-2.5 rounded-full border border-cyan-500/30 bg-black/60 px-3 py-1 text-[10px] font-bold text-cyan-400 backdrop-blur-md">
                    {categories[0]}
                  </span>
                )}
              </div>

              <div>
                {date && <p className="mb-1.5 text-xs text-slate-400">{date}</p>}
                <h3 className="mb-2 line-clamp-2 text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                  <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                </h3>
                {showExcerpt && post.meta?.description && (
                  <p
                    className={`text-xs leading-relaxed text-slate-300 ${excerptClampClass(excerptLines)}`}
                  >
                    {post.meta.description}
                  </p>
                )}
              </div>

              {showReadCta && (
                <div className="mt-6 flex items-center justify-end border-t border-white/10 pt-4 text-xs">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-cyan-400 hover:text-cyan-300"
                  >
                    {ctaLabel || 'اقرأ'}
                    <ArrowUpRight className="h-3.5 w-3.5 scale-x-[-1]" />
                  </Link>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
