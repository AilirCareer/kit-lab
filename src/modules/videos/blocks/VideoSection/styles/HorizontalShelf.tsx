'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Share2, X, Check } from 'lucide-react'
import { Media } from '@/components/Media'
import { VideoEmbed } from '../shared/VideoEmbed'
import { SectionHeader } from '../shared/SectionHeader'
import { youtubeThumbUrl } from '../shared/youtube'
import type { NormalizedVideo, VideoSectionDisplayProps } from '../shared/types'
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

  return <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-950" />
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
      const shareUrl = active.videoUrl || (active.youtubeId ? `https://youtube.com/watch?v=${active.youtubeId}` : window.location.href)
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
    const isRTL = document.documentElement.dir === 'rtl'
    let amount = direction === 'next' ? 340 : -340
    if (isRTL) amount = direction === 'next' ? -340 : 340
    scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' })
  }

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeader
          {...props}
          className="mb-0"
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => scroll('prev')}
            className="rounded-full border border-border bg-background/90 p-2.5 text-foreground transition-all hover:bg-accent hover:scale-105 shadow-sm"
            aria-label="السابق"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scroll('next')}
            className="rounded-full border border-border bg-background/90 p-2.5 text-foreground transition-all hover:bg-accent hover:scale-105 shadow-sm"
            aria-label="التالي"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Horizontal Shelf with Edge Fade Mask */}
      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto snap-x snap-mandatory py-2 pb-4 scroll-smooth"
        style={{
          scrollbarWidth: 'none',
          maskImage: 'linear-gradient(to right, transparent, black 3%, black 97%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 3%, black 97%, transparent)',
        }}
      >
        {filteredVideos.map((video) => (
          <button
            key={video.id}
            type="button"
            onClick={() => setActive(video)}
            className={cn(
              'group shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card text-start transition-all duration-300 hover:border-primary/50 hover:shadow-2xl hover:-translate-y-1',
              aspectRatio === '9:16' ? 'w-[200px] sm:w-[230px]' : 'w-[280px] sm:w-[320px]'
            )}
          >
            <div className={cn('relative overflow-hidden bg-muted', aspectClass)}>
              <Thumb video={video} />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                  <span className="absolute inset-0 rounded-full bg-white/50 animate-ping opacity-75 group-hover:opacity-100" />
                  <Play className="relative ms-0.5 h-4 w-4 fill-current" />
                </span>
              </span>
              {video.duration && (
                <span className="absolute bottom-2 end-2 rounded-md bg-black/75 backdrop-blur-xs px-2 py-0.5 text-[11px] font-semibold text-white">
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
              <h3 className="line-clamp-2 text-base font-bold text-foreground group-hover:text-primary">
                {video.title}
              </h3>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md transition-all duration-300"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-3xl bg-slate-950 shadow-2xl border border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header / Actions Bar */}
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-white">
              <span className="text-xs font-semibold text-white/70">
                {activeIndex + 1} / {filteredVideos.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white hover:bg-white/20 transition-all"
                  title="مشاركة الرابط"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4" />}
                  <span>{copied ? 'تم النسخ' : 'مشاركة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-all"
                  aria-label="إغلاق"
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
                    className="absolute start-3 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/60 p-3 text-white backdrop-blur-md transition-transform hover:scale-110 hover:bg-black/90"
                    aria-label="السابق"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute end-3 top-1/2 -translate-y-1/2 z-20 rounded-full bg-black/60 p-3 text-white backdrop-blur-md transition-transform hover:scale-110 hover:bg-black/90"
                    aria-label="التالي"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            {/* Video Details */}
            <div className="p-5 text-start text-white">
              {active.categoryBadge && (
                <span className="mb-1 inline-block rounded-full bg-primary/20 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {active.categoryBadge}
                </span>
              )}
              <h3 className="text-xl font-bold tracking-tight">{active.title}</h3>
              {active.description && (
                <p className="mt-2 text-sm text-white/75 leading-relaxed">{active.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
