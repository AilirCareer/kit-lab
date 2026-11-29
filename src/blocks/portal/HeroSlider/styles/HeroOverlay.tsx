'use client'

import React from 'react'
import Link from 'next/link'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { getCategoryTitles, getPostImage, formatDate } from '@/blocks/portal/PostSlider/shared/helpers'
import { tLabel } from '@/core/i18n'
import { useHeroSlider } from '../shared/useHeroSlider'
import type { HeroStyleProps } from '../shared/types'

export const HeroOverlayStyle: React.FC<HeroStyleProps> = ({
  posts,
  showCategories = true,
}) => {
  const { activeIndex, goPrev, goNext, goTo, touchHandlers } = useHeroSlider(posts.length, {
    autoplay: true,
    autoplayInterval: 6500,
  })
  const activePost = posts[activeIndex] || posts[0]
  const activeImage = getPostImage(activePost)
  const activeCategories = getCategoryTitles(activePost)
  const primaryCategory = activeCategories[0]
  const formattedDate = formatDate(activePost.publishedAt || activePost.createdAt, 'long')

  return (
    <section className="py-3 sm:py-6">
      <div
        {...touchHandlers}
        className="group relative aspect-[16/10] min-h-[220px] max-h-[540px] w-full select-none overflow-hidden rounded-2xl border border-border bg-zinc-950 text-white sm:aspect-[16/9] md:aspect-[21/9]"
      >
        <Link
          href={`/posts/${activePost.slug}`}
          className="absolute inset-0 z-0 block cursor-pointer"
          aria-label={activePost.title || tLabel('View post', 'عرض المقال')}
        >
          {activeImage ? (
            <Media
              fill
              resource={activeImage}
              size="100vw"
              imgClassName="object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <CategoryFallbackCover
              category={
                activePost.categories?.[0] && typeof activePost.categories[0] === 'object'
                  ? activePost.categories[0]
                  : null
              }
              title={activePost.title}
              className="absolute inset-0"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        </Link>

        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex items-center justify-between px-3 sm:top-4 sm:px-6 md:px-8">
          {showCategories !== false && primaryCategory ? (
            <span className="pointer-events-auto inline-flex items-center rounded-md bg-black/75 px-3 py-1 text-xs font-medium text-white">
              <span>{primaryCategory}</span>
            </span>
          ) : (
            <div />
          )}

          {posts.length > 1 && (
            <div className="pointer-events-auto inline-flex select-none items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={tLabel('Previous slide', 'السابق')}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>

              <div className="flex items-center gap-0.5 px-1.5 font-mono text-xs font-medium text-white/90">
                <span className="text-white">{String(activeIndex + 1).padStart(2, '0')}</span>
                <span className="text-white/40">/</span>
                <span className="text-white/70">{String(posts.length).padStart(2, '0')}</span>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                aria-label={tLabel('Next slide', 'التالي')}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-start px-4 pb-8 pt-16 text-start sm:px-6 sm:pb-12 md:px-10 md:pb-14">
          {formattedDate && (
            <div className="pointer-events-auto mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-black/50 px-2.5 py-1 text-xs font-medium text-white/90">
                <Calendar className="h-3 w-3 text-white/80" />
                <span>{formattedDate}</span>
              </span>
            </div>
          )}

          <h2 className="pointer-events-auto max-w-4xl text-base font-bold leading-snug tracking-tight text-white sm:text-xl md:text-2xl lg:text-3xl">
            <Link
              href={`/posts/${activePost.slug}`}
              className="line-clamp-2 hover:underline underline-offset-4"
            >
              {activePost.title}
            </Link>
          </h2>
        </div>

        {posts.length > 1 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-3 z-20 flex items-center justify-start sm:inset-x-6 md:inset-x-10">
            <div className="pointer-events-auto flex items-center gap-1.5">
              {posts.map((post, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    className={`cursor-pointer rounded-full transition-all ${
                      isActive ? 'h-2 w-7 bg-white' : 'h-2 w-2 bg-white/40 hover:bg-white/70'
                    }`}
                    aria-label={tLabel(`Slide ${idx + 1}`, `الشريحة ${idx + 1}`)}
                    aria-current={isActive ? 'true' : undefined}
                  />
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
