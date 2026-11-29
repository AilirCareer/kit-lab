'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Share2, X, Check } from 'lucide-react'
import { Media } from '@/components/Media'
import { VideoEmbed } from '../shared/VideoEmbed'
import { SectionHeader } from '../shared/SectionHeader'
import { youtubeThumbUrl } from '../shared/youtube'
import type { NormalizedVideo, VideoSectionDisplayProps } from '../shared/types'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

const Thumb: React.FC<{ video: NormalizedVideo }> = ({ video }) => {
  if (video.thumbnailResource) {
    return (
      <Media
        fill
        resource={video.thumbnailResource}
        size="30vw"
        imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    )
  }

  const src = video.thumbnailUrl || (video.youtubeId ? youtubeThumbUrl(video.youtubeId) : null)
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={video.title}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    )
  }

  return <div className="absolute inset-0 bg-muted" />
}

const getAspectClass = (aspectRatio?: string | null) => {
  if (aspectRatio === '9:16') return 'aspect-[9/16]'
  if (aspectRatio === '4:3') return 'aspect-[4/3]'
  return 'aspect-video'
}

export const HorizontalShelfStyle: React.FC<VideoSectionDisplayProps> = (props) => {
  const { videos, aspectRatio, enableCategoryFilter } = props
  const scrollRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<NormalizedVideo | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const categories = useMemo(() => {
    if (enableCategoryFilter === false) return []
    const set = new Set<string>()
    videos.forEach((v) => {
      if (v.categoryBadge?.trim()) set.add(v.categoryBadge.trim())
    })
    return Array.from(set)
  }, [videos, enableCategoryFilter])

  const filteredVideos = useMemo(() => {
    if (!selectedCategory) return videos
    return videos.filter((v) => v.categoryBadge?.trim() === selectedCategory)
  }, [videos, selectedCategory])

  const aspectClass = getAspectClass(aspectRatio)

  const activeIndex = useMemo(() => {
    if (!active) return -1
    return filteredVideos.findIndex((v) => v.id === active.id)
  }, [active, filteredVideos])

  const handleNext = useCallback(() => {
    if (activeIndex === -1 || filteredVideos.length === 0) return
    const nextIdx = (activeIndex + 1) % filteredVideos.length
    setActive(filteredVideos[nextIdx])
  }, [activeIndex, filteredVideos])

  const handlePrev = useCallback(() => {
    if (activeIndex === -1 || filteredVideos.length === 0) return
    const prevIdx = (activeIndex - 1 + filteredVideos.length) % filteredVideos.length
    setActive(filteredVideos[prevIdx])
  }, [activeIndex, filteredVideos])

  const handleShare = useCallback(() => {
    if (typeof window !== 'undefined' && active) {
      const shareUrl =
        active.videoUrl ||
        (active.youtubeId ? `https://youtube.com/watch?v=${active.youtubeId}` : window.location.href)
      navigator.clipboard.writeText(shareUrl).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }, [active])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!active) return
      if (e.key === 'Escape') setActive(null)
      if (e.key === 'ArrowRight') handleNext()
      if (e.key === 'ArrowLeft') handlePrev()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [active, handleNext, handlePrev])

  const scroll = (direction: 'prev' | 'next') => {
    if (!scrollRef.current) return
    const isRTL =
      document.documentElement.dir === 'rtl' ||
      getComputedStyle(scrollRef.current).direction === 'rtl'
    let amount = direction === 'next' ? 340 : -340
    if (isRTL) amount = direction === 'next' ? -340 : 340
    scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' })
  }

  return (
    <section className="py-8">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeader
          {...props}
          className="mb-0"
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        <div className="flex shrink-0 items-center gap-2 self-end md:self-auto">
          <button
            type="button"
            onClick={() => scroll('prev')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={tLabel('Previous', 'السابق')}
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => scroll('next')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={tLabel('Next', 'التالي')}
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Horizontal Shelf */}
      <div
        ref={scrollRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth py-2 pb-4"
      >
        {filteredVideos.map((video) => (
          <button
            key={video.id}
            type="button"
            onClick={() => setActive(video)}
            className={cn(
              'group shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card text-start text-card-foreground transition-colors duration-200 hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              aspectRatio === '9:16' ? 'w-[200px] sm:w-[230px]' : 'w-[280px] sm:w-[320px]',
            )}
          >
            <div className={cn('relative overflow-hidden bg-muted', aspectClass)}>
              <Thumb video={video} />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white transition-transform duration-200 group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-foreground">
                  <Play className="ms-0.5 h-4 w-4 fill-current rtl:rotate-180" />
                </span>
              </span>
              {video.duration && (
                <span className="absolute bottom-2 end-2 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
                  {video.duration}
                </span>
              )}
            </div>
            <div className="p-4">
              {video.categoryBadge && (
                <span className="mb-1 block text-[11px] font-semibold text-primary">
                  {video.categoryBadge}
                </span>
              )}
              <h3 className="line-clamp-2 text-base font-bold text-card-foreground group-hover:text-primary">
                {video.title}
              </h3>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header / Actions Bar */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                {activeIndex + 1} / {filteredVideos.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-muted px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  title={tLabel('Share link', 'مشاركة الرابط')}
                >
                  {copied ? <Check className="h-4 w-4 text-primary" /> : <Share2 className="h-4 w-4" />}
                  <span>{copied ? tLabel('Copied', 'تم النسخ') : tLabel('Share', 'مشاركة')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={tLabel('Close', 'إغلاق')}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Video Player */}
            <div className={cn('relative w-full bg-black', aspectClass)}>
              <VideoEmbed
                title={active.title}
                youtubeId={active.youtubeId}
                videoUrl={active.videoUrl}
                autoPlay
              />

              {/* Prev / Next Modal Arrows */}
              {filteredVideos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute start-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/75 text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={tLabel('Previous', 'السابق')}
                  >
                    <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute end-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/75 text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={tLabel('Next', 'التالي')}
                  >
                    <ChevronRight className="h-6 w-6 rtl:rotate-180" />
                  </button>
                </>
              )}
            </div>

            {/* Video Details */}
            <div className="p-5 text-start">
              {active.categoryBadge && (
                <span className="mb-1 inline-block rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                  {active.categoryBadge}
                </span>
              )}
              <h3 className="text-xl font-bold tracking-tight text-card-foreground">
                {active.title}
              </h3>
              {active.description && (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {active.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
