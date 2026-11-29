'use client'

import React, { useMemo, useState } from 'react'
import { Clock, Play, Volume2 } from 'lucide-react'
import { Media } from '@/components/Media'
import { VideoEmbed } from '../shared/VideoEmbed'
import { SectionHeader } from '../shared/SectionHeader'
import { youtubeThumbUrl } from '../shared/youtube'
import type { NormalizedVideo, VideoSectionDisplayProps } from '../shared/types'
import { tLabel } from '@/core/i18n'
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
        className={
          className ||
          'absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'
        }
      />
    )
  }

  if (video.youtubeId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={youtubeThumbUrl(video.youtubeId)}
        alt={video.title}
        className={
          className ||
          'absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105'
        }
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
    <section className="py-8">
      <SectionHeader
        {...props}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main Cinema Player */}
        <div className="lg:col-span-8">
          <div className={cn('relative overflow-hidden rounded-3xl border border-border bg-black', aspectClass)}>
            <VideoEmbed
              title={active.title}
              youtubeId={active.youtubeId}
              videoUrl={active.videoUrl}
            />
          </div>

          <div className="mt-5 text-start">
            <div className="flex items-center gap-2">
              {active.categoryBadge && (
                <span className="inline-block rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold tracking-wide text-foreground">
                  {active.categoryBadge}
                </span>
              )}
              {active.duration && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="font-mono tabular-nums">{active.duration}</span>
                </span>
              )}
            </div>
            <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {active.title}
            </h3>
            {active.description && (
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {active.description}
              </p>
            )}
          </div>
        </div>

        {/* Sidebar Playlist */}
        <div className="custom-scrollbar flex max-h-[600px] flex-col gap-3 overflow-y-auto pe-1 lg:col-span-4">
          {filteredVideos.map((video) => {
            const isActive = video.id === active.id
            return (
              <button
                key={video.id}
                type="button"
                onClick={() => setActiveId(video.id)}
                aria-pressed={isActive}
                className={cn(
                  'group flex min-h-[44px] gap-3 rounded-2xl border p-2.5 text-start transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-card text-card-foreground hover:border-foreground/30 hover:bg-muted/60',
                )}
              >
                <div className={cn('relative w-36 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-40', aspectClass)}>
                  <Thumb video={video} />

                  {/* Play / Active Overlay */}
                  <span
                    className={cn(
                      'absolute inset-0 flex items-center justify-center transition-opacity duration-200',
                      isActive ? 'bg-black/40' : 'bg-black/25 opacity-0 group-hover:opacity-100',
                    )}
                  >
                    {isActive ? (
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Volume2 className="h-4 w-4" />
                      </span>
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white transition-transform group-hover:scale-105">
                        <Play className="ms-0.5 h-4 w-4 fill-current rtl:rotate-180" />
                      </span>
                    )}
                  </span>

                  {video.duration && (
                    <span className="absolute bottom-1 end-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-white">
                      {video.duration}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 py-1">
                  {isActive && (
                    <span className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-primary">
                      <span className="inline-block h-2 w-2 rounded-full bg-primary" />
                      <span>{tLabel('Now Playing', 'جاري التشغيل')}</span>
                    </span>
                  )}
                  {!isActive && video.categoryBadge && (
                    <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                      {video.categoryBadge}
                    </span>
                  )}
                  <h4
                    className={cn(
                      'line-clamp-2 text-sm font-bold tracking-tight transition-colors',
                      isActive ? 'text-foreground' : 'text-card-foreground group-hover:text-primary',
                    )}
                  >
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
