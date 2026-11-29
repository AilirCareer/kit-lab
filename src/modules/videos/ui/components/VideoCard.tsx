'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Play, Layers, Calendar } from 'lucide-react'
import type { Video } from '@/payload-types'
import {
  getVideoHref,
  getVideoThumbnailUrl,
  getVideoMaxQualityBadge,
  formatDurationDisplay,
  formatVideoDualDate,
  getOccasionLabel,
} from '../helpers'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface VideoCardProps {
  video: Video
  priority?: boolean
  showSeriesBadge?: boolean
  watchProgress?: number | null
  className?: string
  layout?: 'grid' | 'horizontal'
}

export const VideoCard: React.FC<VideoCardProps> = ({
  video,
  priority = false,
  showSeriesBadge = true,
  watchProgress = null,
  className,
  layout = 'grid',
}) => {
  const [imgError, setImgError] = React.useState(false)
  const href = getVideoHref(video)
  const thumbUrl = getVideoThumbnailUrl(video)
  const maxQualityBadge = getVideoMaxQualityBadge(video)
  const durationText = formatDurationDisplay(video.duration, video.durationFormatted)
  const dates = formatVideoDualDate(video)
  const occasionLabel = getOccasionLabel(video.occasion)

  const seriesTitle =
    typeof video.series === 'object' && video.series !== null ? video.series.title : null

  const isHorizontal = layout === 'horizontal'
  const showEpisodeBadge = Boolean(showSeriesBadge && video.episodeNumber)
  const show4KBadge = maxQualityBadge === '4K'
  const hasProgress = typeof watchProgress === 'number' && watchProgress > 0

  return (
    <article
      className={cn(
        'group relative flex overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-colors duration-200 hover:border-foreground/30',
        isHorizontal ? 'flex-col sm:flex-row' : 'flex-col',
        className,
      )}
    >
      {/* Thumbnail Container (2-corner badge rule + centered hover Play affordance) */}
      <div
        className={cn(
          'relative aspect-video w-full shrink-0 overflow-hidden bg-muted',
          isHorizontal && 'sm:w-64 md:w-72',
        )}
      >
        <Link href={href} className="block h-full w-full" tabIndex={-1} aria-hidden="true">
          {!imgError && thumbUrl ? (
            <Image
              src={thumbUrl}
              alt={video.title}
              fill
              unoptimized
              priority={priority}
              sizes={
                isHorizontal
                  ? '(max-width: 640px) 100vw, 300px'
                  : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
              }
              onError={() => setImgError(true)}
              className="object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
              <Play className="h-10 w-10 opacity-40" />
            </div>
          )}

          {/* Subtle bottom scrim for duration legibility */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

          {/* Corner 1 (top-start): Episode & 4K cluster */}
          {(showEpisodeBadge || show4KBadge) && (
            <div className="pointer-events-none absolute start-2.5 top-2.5 flex items-center gap-1.5">
              {showEpisodeBadge && (
                <span className="inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                  <Layers className="h-3 w-3" />
                  <span>
                    {tLabel(`Ep. ${video.episodeNumber}`, `الحلقة ${video.episodeNumber}`)}
                  </span>
                </span>
              )}

              {show4KBadge && (
                <span className="rounded-md bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-primary-foreground">
                  4K
                </span>
              )}
            </div>
          )}

          {/* Centered Play Button on hover / focus */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-11 w-11 scale-95 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white opacity-0 transition-all duration-200 group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:bg-primary group-hover:text-primary-foreground group-hover:opacity-100">
              <Play className="ms-0.5 h-4 w-4 fill-current rtl:rotate-180" />
            </span>
          </div>

          {/* Corner 2 (bottom-end): Duration Badge */}
          {durationText && (
            <span className="pointer-events-none absolute bottom-2.5 end-2.5 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white">
              {durationText}
            </span>
          )}

          {/* Watch progress bar */}
          {hasProgress && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-black/30" dir="ltr">
              <div
                className="h-full bg-primary transition-[width] duration-300"
                style={{ width: `${Math.min(100, Math.max(2, watchProgress!))}%` }}
              />
            </div>
          )}
        </Link>
      </div>

      {/* Content Details */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          {/* Metadata Row: Occasion & Series */}
          {(occasionLabel || (showSeriesBadge && seriesTitle)) && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
              {occasionLabel && (
                <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 font-semibold text-foreground">
                  {occasionLabel}
                </span>
              )}

              {showSeriesBadge && seriesTitle && (
                <span className="truncate text-xs font-medium text-muted-foreground">
                  {tLabel(`In: ${seriesTitle}`, `ضمن: ${seriesTitle}`)}
                </span>
              )}
            </div>
          )}

          {/* Video Title */}
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary sm:text-lg">
            <Link
              href={href}
              className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {video.title}
            </Link>
          </h3>

          {/* Excerpt if present */}
          {video.excerpt && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {video.excerpt}
            </p>
          )}
        </div>

        {/* Date Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{dates.combined || tLabel('Archived', 'مؤرشف')}</span>
          </div>

          {video.views ? (
            <span className="shrink-0 font-mono text-[11px] tabular-nums">
              {tLabel(`${video.views} views`, `${video.views} مشاهدة`)}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}
