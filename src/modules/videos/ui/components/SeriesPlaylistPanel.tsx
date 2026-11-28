'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Play, Layers, ChevronRight, ChevronDown, Volume2 } from 'lucide-react'
import type { Video, VideoSeries } from '@/payload-types'
import {
  getVideoHref,
  getSeriesHref,
  getVideoThumbnailUrl,
  formatDurationDisplay,
} from '../helpers'
import type { WatchProgressEntry } from '../watchHistory'
import { cn } from '@/core/utilities/ui'

interface SeriesPlaylistPanelProps {
  series: VideoSeries
  episodes: Video[]
  currentVideoId: number
  autoPlayNext?: boolean
  onToggleAutoPlayNext?: (nextVal: boolean) => void
  variant?: 'stage' | 'card'
  defaultMobileCollapsed?: boolean
  progressMap?: Record<number, WatchProgressEntry>
  className?: string
}

export const SeriesPlaylistPanel: React.FC<SeriesPlaylistPanelProps> = ({
  series,
  episodes,
  currentVideoId,
  autoPlayNext = true,
  onToggleAutoPlayNext,
  variant = 'card',
  defaultMobileCollapsed = true,
  progressMap = {},
  className,
}) => {
  const [isMobileCollapsed, setIsMobileCollapsed] = useState(defaultMobileCollapsed)
  const activeItemRef = useRef<HTMLAnchorElement | null>(null)
  const listContainerRef = useRef<HTMLDivElement | null>(null)

  const currentIndex = episodes.findIndex((ep) => ep.id === currentVideoId)
  const currentEpNumber =
    currentIndex >= 0 ? episodes[currentIndex].episodeNumber ?? currentIndex + 1 : 1

  const isStage = variant === 'stage'

  // Scroll active item into view when expanded or when currentVideoId changes
  useEffect(() => {
    if (isMobileCollapsed) return
    if (activeItemRef.current && listContainerRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    }
  }, [currentVideoId, isMobileCollapsed])

  return (
    <aside
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border',
        isStage
          ? 'border-white/10 bg-neutral-900/90 text-neutral-100'
          : 'border-border/80 bg-card text-foreground',
        className,
      )}
      dir="rtl"
    >
      {/* Header */}
      <div
        className={cn(
          'border-b p-4',
          isStage ? 'border-white/10 bg-white/[0.03]' : 'border-border/70 bg-muted/40',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <Link
              href={getSeriesHref(series)}
              className={cn(
                'inline-flex items-center gap-1.5 text-xs font-semibold hover:underline',
                isStage ? 'text-red-400' : 'text-primary',
              )}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">قائمة تشغيل السلسلة</span>
              <ChevronRight className="h-3 w-3 shrink-0 rotate-180" />
            </Link>
            <h3
              className={cn(
                'line-clamp-1 text-base font-bold',
                isStage ? 'text-white' : 'text-foreground',
              )}
            >
              {series.title}
            </h3>
            <p className={cn('text-xs', isStage ? 'text-neutral-400' : 'text-muted-foreground')}>
              الحلقة{' '}
              <span className={cn('font-semibold', isStage ? 'text-white' : 'text-foreground')}>
                {currentEpNumber}
              </span>{' '}
              من أصل{' '}
              <span className={cn('font-semibold', isStage ? 'text-white' : 'text-foreground')}>
                {episodes.length}
              </span>{' '}
              حلقة
            </p>
          </div>

          {/* Action buttons (Autoplay & Mobile Collapse) */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Mobile Expand / Collapse Button */}
            <button
              type="button"
              onClick={() => setIsMobileCollapsed((prev) => !prev)}
              aria-expanded={!isMobileCollapsed}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors lg:hidden',
                isStage
                  ? 'border-white/15 bg-white/10 text-white hover:bg-white/15'
                  : 'border-border/80 bg-background text-foreground hover:bg-muted',
              )}
              aria-label={isMobileCollapsed ? 'عرض حلقات السلسلة' : 'طي حلقات السلسلة'}
            >
              <span>{isMobileCollapsed ? 'عرض الحلقات' : 'إخفاء'}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-200',
                  !isMobileCollapsed && 'rotate-180',
                )}
              />
            </button>

            {/* Autoplay Toggle */}
            {onToggleAutoPlayNext && (
              <button
                type="button"
                onClick={() => onToggleAutoPlayNext(!autoPlayNext)}
                className={cn(
                  'flex min-h-[32px] items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                  autoPlayNext
                    ? isStage
                      ? 'bg-[#6a0000]/35 text-red-300 ring-1 ring-inset ring-red-500/30'
                      : 'bg-primary/10 text-primary'
                    : isStage
                      ? 'bg-white/10 text-neutral-400 hover:text-white'
                      : 'bg-muted text-muted-foreground hover:text-foreground',
                )}
                title={autoPlayNext ? 'التشغيل التلقائي مفعل' : 'التشغيل التلقائي متوقف'}
                aria-pressed={autoPlayNext}
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    autoPlayNext
                      ? isStage
                        ? 'bg-red-400'
                        : 'bg-primary'
                      : 'bg-neutral-400',
                  )}
                />
                <span className="hidden text-[11px] sm:inline">تشغيل تتابعي</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Episodes List */}
      <div
        ref={listContainerRef}
        className={cn(
          'custom-scrollbar divide-y overflow-y-auto transition-all duration-300',
          isStage
            ? 'divide-white/10 max-h-[380px] xl:max-h-[440px]'
            : 'divide-border/50 max-h-[360px] sm:max-h-[460px] lg:max-h-[540px]',
          isMobileCollapsed ? 'hidden lg:block' : 'block',
        )}
      >
        {episodes.map((episode, idx) => {
          const isCurrent = episode.id === currentVideoId
          const thumbUrl = getVideoThumbnailUrl(episode)
          const duration = formatDurationDisplay(episode.duration, episode.durationFormatted)
          const epNum = episode.episodeNumber ?? idx + 1
          const progress = progressMap[episode.id]?.progress ?? 0

          return (
            <Link
              key={episode.id}
              ref={isCurrent ? activeItemRef : undefined}
              href={getVideoHref(episode)}
              aria-current={isCurrent ? 'page' : undefined}
              className={cn(
                'group relative flex items-center gap-3 p-3 transition-colors',
                isCurrent
                  ? isStage
                    ? 'bg-[#6a0000]/25 ring-1 ring-inset ring-red-500/35'
                    : 'bg-primary/10 ring-1 ring-inset ring-primary/25'
                  : isStage
                    ? 'hover:bg-white/[0.06]'
                    : 'hover:bg-muted/50',
              )}
            >
              {/* Order index indicator */}
              <div
                className={cn(
                  'flex w-6 shrink-0 items-center justify-center text-xs font-bold',
                  isStage ? 'text-neutral-400' : 'text-muted-foreground',
                )}
              >
                {isCurrent ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#6a0000] text-white">
                    <Volume2 className="h-3 w-3 animate-pulse" />
                  </span>
                ) : (
                  <span className="font-mono text-xs tabular-nums opacity-70 group-hover:opacity-100">
                    {epNum}
                  </span>
                )}
              </div>

              {/* Small Thumbnail */}
              <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-900 sm:w-28">
                {thumbUrl ? (
                  <Image
                    src={thumbUrl}
                    alt={episode.title}
                    fill
                    unoptimized
                    sizes="120px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-500">
                    <Play className="h-4 w-4 opacity-40" />
                  </div>
                )}
                {duration && (
                  <span className="absolute bottom-1 end-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[9px] font-semibold tabular-nums text-white">
                    {duration}
                  </span>
                )}
                {progress > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/25" dir="ltr">
                    <div
                      className="h-full bg-[#dc2626]"
                      style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="min-w-0 flex-1">
                <h4
                  className={cn(
                    'line-clamp-2 text-xs font-semibold leading-snug transition-colors',
                    isCurrent
                      ? isStage
                        ? 'text-red-300'
                        : 'text-primary'
                      : isStage
                        ? 'text-neutral-100 group-hover:text-red-300'
                        : 'text-foreground group-hover:text-primary',
                  )}
                >
                  {episode.title}
                </h4>
                <div
                  className={cn(
                    'mt-1 flex items-center gap-2 text-[11px]',
                    isStage ? 'text-neutral-400' : 'text-muted-foreground',
                  )}
                >
                  <span className="font-medium">الحلقة {epNum}</span>
                  {episode.views ? (
                    <>
                      <span>•</span>
                      <span className="font-mono text-[10px] tabular-nums">
                        {episode.views} مشاهدة
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </aside>
  )
}
