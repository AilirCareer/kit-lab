'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Play, Film } from 'lucide-react'
import type { Video } from '@/payload-types'
import {
  getVideoHref,
  getVideoThumbnailUrl,
  formatDurationDisplay,
  formatVideoDualDate,
  getOccasionLabel,
} from '../helpers'
import type { WatchProgressEntry } from '../watchHistory'
import { cn } from '@/core/utilities/ui'

interface UpNextVideoListProps {
  videos: Video[]
  progressMap?: Record<number, WatchProgressEntry>
  variant?: 'stage' | 'card'
  className?: string
}

export const UpNextVideoList: React.FC<UpNextVideoListProps> = ({
  videos,
  progressMap = {},
  variant = 'stage',
  className,
}) => {
  if (!videos || videos.length === 0) return null

  const isStage = variant === 'stage'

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
          'flex items-center justify-between border-b px-4 py-3.5',
          isStage ? 'border-white/10 bg-white/[0.03]' : 'border-border/70 bg-muted/40',
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Film className={cn('h-4 w-4 shrink-0', isStage ? 'text-red-400' : 'text-primary')} />
          <h3 className="truncate text-sm font-bold sm:text-base">مرئيات مقترحة تالية</h3>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
            isStage ? 'bg-white/10 text-neutral-300' : 'bg-muted text-muted-foreground',
          )}
        >
          {videos.length}
        </span>
      </div>

      {/* Scrollable Items */}
      <div
        className={cn(
          'max-h-[420px] xl:max-h-[480px] overflow-y-auto custom-scrollbar divide-y',
          isStage ? 'divide-white/10' : 'divide-border/50',
        )}
      >
        {videos.map((vid) => {
          const thumbUrl = getVideoThumbnailUrl(vid)
          const duration = formatDurationDisplay(vid.duration, vid.durationFormatted)
          const occasion = getOccasionLabel(vid.occasion)
          const dates = formatVideoDualDate(vid)
          const progress = progressMap[vid.id]?.progress ?? 0

          return (
            <Link
              key={vid.id}
              href={getVideoHref(vid)}
              className={cn(
                'group flex items-start gap-3 p-3 transition-colors',
                isStage ? 'hover:bg-white/[0.06]' : 'hover:bg-muted/50',
              )}
            >
              {/* Thumbnail */}
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-neutral-900">
                {thumbUrl ? (
                  <Image
                    src={thumbUrl}
                    alt={vid.title}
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
                  <span className="absolute bottom-1 end-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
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

              {/* Metadata */}
              <div className="min-w-0 flex-1 space-y-1">
                <h4
                  className={cn(
                    'line-clamp-2 text-xs font-bold leading-snug transition-colors',
                    isStage
                      ? 'text-neutral-100 group-hover:text-red-400'
                      : 'text-foreground group-hover:text-primary',
                  )}
                >
                  {vid.title}
                </h4>

                <div
                  className={cn(
                    'flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]',
                    isStage ? 'text-neutral-400' : 'text-muted-foreground',
                  )}
                >
                  {occasion && <span className="truncate font-medium">{occasion}</span>}
                  {occasion && dates.combined && <span>•</span>}
                  {dates.combined && <span className="truncate">{dates.hijri || dates.combined}</span>}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </aside>
  )
}
