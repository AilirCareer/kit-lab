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
import { tLabel } from '@/core/i18n'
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
        'flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground',
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <Film className="h-4 w-4 shrink-0 text-primary" />
          <h3 className="truncate text-sm font-bold sm:text-base">
            {tLabel('Up Next', 'مرئيات مقترحة تالية')}
          </h3>
        </div>
        <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
          {videos.length}
        </span>
      </div>

      {/* Scrollable Items */}
      <div
        className={cn(
          'custom-scrollbar divide-y divide-border overflow-y-auto',
          isStage ? 'max-h-[420px] xl:max-h-[480px]' : 'max-h-[480px]',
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
              className="group flex items-start gap-3 p-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {/* Thumbnail */}
              <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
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
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <Play className="h-4 w-4 opacity-40" />
                  </div>
                )}

                {duration && (
                  <span className="absolute bottom-1 end-1 rounded bg-black/85 px-1 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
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

              {/* Metadata */}
              <div className="min-w-0 flex-1 space-y-1">
                <h4 className="line-clamp-2 text-xs font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary">
                  {vid.title}
                </h4>

                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                  {occasion && <span className="truncate font-medium">{occasion}</span>}
                  {occasion && dates.combined && <span>•</span>}
                  {dates.combined && (
                    <span className="truncate">{dates.hijri || dates.combined}</span>
                  )}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </aside>
  )
}
