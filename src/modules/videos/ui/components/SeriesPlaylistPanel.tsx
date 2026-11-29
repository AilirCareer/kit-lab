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
import { tLabel } from '@/core/i18n'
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
        'flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground',
        className,
      )}
    >
      {/* Header */}
      <div className="border-b border-border bg-muted/40 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            <Link
              href={getSeriesHref(series)}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded-sm text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tLabel('Series playlist', 'قائمة تشغيل السلسلة')}</span>
              <ChevronRight className="h-3 w-3 shrink-0 rtl:rotate-180" />
            </Link>
            <h3 className="line-clamp-1 text-base font-bold text-card-foreground">
              {series.title}
            </h3>
            <p className="text-xs text-muted-foreground">
              {tLabel(
                <>
                  Episode <span className="font-semibold text-foreground">{currentEpNumber}</span> of{' '}
                  <span className="font-semibold text-foreground">{episodes.length}</span>
                </>,
                <>
                  الحلقة <span className="font-semibold text-foreground">{currentEpNumber}</span> من
                  أصل <span className="font-semibold text-foreground">{episodes.length}</span> حلقة
                </>,
              )}
            </p>
          </div>

          {/* Action buttons (Autoplay & Mobile Collapse) */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Mobile Expand / Collapse Button */}
            <button
              type="button"
              onClick={() => setIsMobileCollapsed((prev) => !prev)}
              aria-expanded={!isMobileCollapsed}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              aria-label={
                isMobileCollapsed
                  ? tLabel('Show series episodes', 'عرض حلقات السلسلة')
                  : tLabel('Collapse series episodes', 'طي حلقات السلسلة')
              }
            >
              <span>
                {isMobileCollapsed
                  ? tLabel('Episodes', 'عرض الحلقات')
                  : tLabel('Hide', 'إخفاء')}
              </span>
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
                  'flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  autoPlayNext
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted text-muted-foreground hover:text-foreground',
                )}
                title={
                  autoPlayNext
                    ? tLabel('Autoplay enabled', 'التشغيل التلقائي مفعل')
                    : tLabel('Autoplay disabled', 'التشغيل التلقائي متوقف')
                }
                aria-label={tLabel('Toggle autoplay next episode', 'تبديل التشغيل التتابعي')}
                aria-pressed={autoPlayNext}
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    autoPlayNext ? 'bg-primary-foreground' : 'bg-muted-foreground',
                  )}
                />
                <span className="hidden text-[11px] sm:inline">
                  {tLabel('Autoplay', 'تشغيل تتابعي')}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Episodes List */}
      <div
        ref={listContainerRef}
        className={cn(
          'custom-scrollbar divide-y divide-border overflow-y-auto transition-all duration-300',
          isStage
            ? 'max-h-[380px] xl:max-h-[440px]'
            : 'max-h-[360px] sm:max-h-[460px] lg:max-h-[540px]',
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
                'group relative flex items-center gap-3 p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                isCurrent ? 'bg-accent text-accent-foreground' : 'hover:bg-muted/60',
              )}
            >
              {/* Order index indicator */}
              <div className="flex w-6 shrink-0 items-center justify-center text-xs font-bold text-muted-foreground">
                {isCurrent ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Volume2 className="h-3 w-3 animate-pulse" />
                  </span>
                ) : (
                  <span className="font-mono text-xs tabular-nums opacity-75 group-hover:opacity-100">
                    {epNum}
                  </span>
                )}
              </div>

              {/* Small Thumbnail */}
              <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-28">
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
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <Play className="h-4 w-4 opacity-40" />
                  </div>
                )}
                {duration && (
                  <span className="absolute bottom-1 end-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[9px] font-semibold tabular-nums text-white">
                    {duration}
                  </span>
                )}
                {progress > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-0.5 bg-black/30" dir="ltr">
                    <div
                      className="h-full bg-primary"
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
                      ? 'text-foreground'
                      : 'text-card-foreground group-hover:text-primary',
                  )}
                >
                  {episode.title}
                </h4>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium">
                    {tLabel(`Episode ${epNum}`, `الحلقة ${epNum}`)}
                  </span>
                  {episode.views ? (
                    <>
                      <span>•</span>
                      <span className="font-mono text-[10px] tabular-nums">
                        {tLabel(`${episode.views} views`, `${episode.views} مشاهدة`)}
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
