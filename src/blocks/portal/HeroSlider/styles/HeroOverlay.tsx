'use client'

import React from 'react'
import Link from 'next/link'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { Media } from '@/components/Media'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { getCategoryTitles, getPostImage, formatDate } from '@/blocks/portal/PostSlider/shared/helpers'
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
    <section className="py-2.5 sm:py-6" dir="rtl" lang="ar">
      <div
        {...touchHandlers}
        className="group relative w-full aspect-[16/10] xs:aspect-[16/9] sm:aspect-[16/9] md:aspect-[21/9] min-h-[220px] max-h-[540px] overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0a0c10] text-white shadow-2xl transition-all border border-white/10 select-none"
      >
        {/* Background Image / Cover Link */}
        <Link
          href={`/posts/${activePost.slug}`}
          className="absolute inset-0 z-0 block cursor-pointer"
          aria-label={activePost.title || 'عرض المقال'}
        >
          {activeImage ? (
            <Media
              fill
              resource={activeImage}
              size="100vw"
              imgClassName="object-cover object-center transition-transform duration-1000 group-hover:scale-105"
            />
          ) : (
            <CategoryFallbackCover
              category={activePost.categories?.[0] as any}
              title={activePost.title}
              className="absolute inset-0"
            />
          )}

          {/* Deep Cinematic Multi-layer Gradient (Protects Text Legibility on all screens) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 via-45% to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(106,0,0,0.2),transparent_70%)]" />
        </Link>

        {/* Top Header Floating Bar: Category Badge + Unified Glass Pill Controls */}
        <div className="pointer-events-none absolute inset-x-0 top-2.5 sm:top-4 z-20 flex items-center justify-between px-3 sm:px-6 md:px-8">
          {/* Right Side (in RTL): Category Badge */}
          {showCategories !== false && primaryCategory ? (
            <span className="pointer-events-auto inline-flex items-center rounded-full bg-[#6a0000] hover:bg-[#850000] px-3 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-xs font-bold text-white shadow-lg backdrop-blur-md border border-white/15 transition-colors">
              <span>{primaryCategory}</span>
            </span>
          ) : (
            <div />
          )}

          {/* Left Side (in RTL): Unified Glass Capsule Controls (Prev + Counter + Next) */}
          {posts.length > 1 && (
            <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md p-0.5 sm:p-1 border border-white/15 shadow-xl select-none">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-white/90 hover:bg-[#6a0000] hover:text-white active:scale-90 transition-all cursor-pointer"
                aria-label="السابق"
              >
                <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
              </button>

              <div className="flex items-center gap-0.5 px-1 sm:px-1.5 text-[10px] sm:text-xs font-mono font-semibold text-white/90">
                <span className="text-white">{String(activeIndex + 1).padStart(2, '0')}</span>
                <span className="text-white/35">/</span>
                <span className="text-white/70">{String(posts.length).padStart(2, '0')}</span>
              </div>

              <button
                type="button"
                onClick={goNext}
                className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-white/90 hover:bg-[#6a0000] hover:text-white active:scale-90 transition-all cursor-pointer"
                aria-label="التالي"
              >
                <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
              </button>
            </div>
          )}
        </div>

        {/* Content Overlay (Bottom Area - 100% Free of Any Overlapping Controls) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-start px-3 pb-8 pt-16 sm:px-6 sm:pb-12 sm:pt-20 md:px-10 md:pb-14 md:pt-24 text-start">
          {/* Date Badge */}
          {formattedDate && (
            <div className="pointer-events-auto mb-1.5 sm:mb-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-medium text-white/95 backdrop-blur-md border border-white/15 shadow-xs">
                <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white/80" />
                <span>{formattedDate}</span>
              </span>
            </div>
          )}

          {/* Title */}
          <h2 className="pointer-events-auto max-w-4xl text-sm xs:text-base sm:text-xl md:text-2xl lg:text-3xl font-black leading-snug sm:leading-tight tracking-tight text-white drop-shadow-md">
            <Link
              href={`/posts/${activePost.slug}`}
              className="hover:text-red-300 transition-colors line-clamp-2"
            >
              {activePost.title}
            </Link>
          </h2>
        </div>

        {/* Bottom Bar: Progress Dots */}
        {posts.length > 1 && (
          <div className="absolute inset-x-3 sm:inset-x-6 md:inset-x-10 bottom-2.5 sm:bottom-3.5 z-20 flex items-center justify-start pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5">
              {posts.map((post, idx) => {
                const isActive = idx === activeIndex
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    className={`rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'h-1.5 sm:h-2 w-6 sm:w-8 bg-gradient-to-r from-red-600 to-[#6a0000] shadow-md'
                        : 'h-1.5 sm:h-2 w-1.5 sm:w-2 bg-white/35 hover:bg-white/60'
                    }`}
                    aria-label={`الشريحة ${idx + 1}`}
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
