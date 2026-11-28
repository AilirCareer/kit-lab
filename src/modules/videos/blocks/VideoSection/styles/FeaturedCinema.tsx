'use client'

import React, { useMemo, useState } from 'react'
import { Play, Volume2 } from 'lucide-react'
import { Media } from '@/components/Media'
import { VideoEmbed } from '../shared/VideoEmbed'
import { SectionHeader } from '../shared/SectionHeader'
import { youtubeThumbUrl } from '../shared/youtube'
import type { NormalizedVideo, VideoSectionDisplayProps } from '../shared/types'
import { cn } from '@/core/utilities/ui'

const Thumb: React.FC<{ video: NormalizedVideo; className?: string }> = ({ video, className }) => {
  if (video.thumbnailResource) {
    return (
      <Media
        fill
        resource={video.thumbnailResource}
        size="40vw"
        imgClassName={className || 'object-cover transition-transform duration-500 group-hover:scale-105'}
      />
    )
  }

  if (video.thumbnailUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={video.thumbnailUrl}
        alt={video.title}
        className={className || 'absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'}
      />
    )
  }

  if (video.youtubeId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={youtubeThumbUrl(video.youtubeId)}
        alt={video.title}
        className={className || 'absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'}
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

export const FeaturedCinemaStyle: React.FC<VideoSectionDisplayProps> = (props) => {
  const { videos, aspectRatio, enableCategoryFilter } = props

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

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

  const initialIndex = useMemo(() => {
    const featured = filteredVideos.findIndex((v) => v.isFeatured)
    return featured >= 0 ? featured : 0
  }, [filteredVideos])

  const [activeId, setActiveId] = useState<string | null>(null)

  const active = useMemo(() => {
    if (activeId) {
      const found = filteredVideos.find((v) => v.id === activeId)
      if (found) return found
    }
    return filteredVideos[initialIndex] || filteredVideos[0] || videos[0]
  }, [filteredVideos, activeId, initialIndex, videos])

  const aspectClass = getAspectClass(aspectRatio)

  if (!active) return null

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <SectionHeader
        {...props}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main Cinema Player */}
        <div className="lg:col-span-8">
          <div className="relative group">
            {/* Ambient Backlight Glow */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-primary/30 via-purple-600/20 to-primary/30 blur-2xl opacity-75 transition-opacity duration-500 group-hover:opacity-100 -z-10" />

            <div className={cn('relative overflow-hidden rounded-3xl border border-border/80 bg-slate-950 shadow-2xl', aspectClass)}>
              <VideoEmbed
                title={active.title}
                youtubeId={active.youtubeId}
                videoUrl={active.videoUrl}
              />
            </div>
          </div>

          <div className="mt-5 text-start">
            <div className="flex items-center gap-2">
              {active.categoryBadge && (
                <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary">
                  {active.categoryBadge}
                </span>
              )}
              {active.duration && (
                <span className="text-xs text-muted-foreground">⏱️ {active.duration}</span>
              )}
            </div>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {active.title}
            </h3>
            {active.description && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                {active.description}
              </p>
            )}
          </div>
        </div>

        {/* Sidebar Playlist */}
        <div className="flex flex-col gap-3 lg:col-span-4 max-h-[600px] overflow-y-auto pe-1">
          {filteredVideos.map((video) => {
            const isActive = video.id === active.id
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveId(video.id)}
                className={cn(
                  'group flex gap-3 rounded-2xl border p-2.5 text-start transition-all duration-300',
                  isActive
                    ? 'border-primary bg-primary/5 shadow-md ring-1 ring-primary/40'
                    : 'border-border bg-card hover:border-primary/40 hover:bg-accent/40'
                )}
              >
                <div className={cn('relative w-36 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40', aspectClass)}>
                  <Thumb video={video} />
                  
                  {/* Glassmorphism Play / Active Overlay */}
                  <span
                    className={cn(
                      'absolute inset-0 flex items-center justify-center transition-all duration-300',
                      isActive ? 'bg-black/40' : 'bg-black/25 opacity-0 group-hover:opacity-100'
                    )}
                  >
                    {isActive ? (
                      <span className="flex items-center justify-center h-9 w-9 rounded-full bg-primary text-primary-foreground shadow-lg animate-pulse">
                        <Volume2 className="h-5 w-5" />
                      </span>
                    ) : (
                      <span className="flex items-center justify-center h-9 w-9 rounded-full bg-white/30 backdrop-blur-md border border-white/50 text-white shadow-lg transition-transform group-hover:scale-110">
                        <Play className="h-4 w-4 fill-white ms-0.5" />
                      </span>
                    )}
                  </span>

                  {video.duration && (
                    <span className="absolute bottom-1 end-1 rounded bg-black/75 backdrop-blur-xs px-1.5 py-0.5 text-[10px] font-medium text-white">
                      {video.duration}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 py-1">
                  {isActive && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-bold text-primary animate-pulse">
                      <span className="h-2 w-2 rounded-full bg-primary inline-block" />
                      جاري التشغيل
                    </span>
                  )}
                  {!isActive && video.categoryBadge && (
                    <span className="mb-1 block text-[11px] font-semibold text-primary/80">
                      {video.categoryBadge}
                    </span>
                  )}
                  <h4 className={cn(
                    'line-clamp-2 text-sm font-bold tracking-tight transition-colors',
                    isActive ? 'text-primary' : 'text-foreground group-hover:text-primary'
                  )}>
                    {video.title}
                  </h4>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
