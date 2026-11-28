'use client'

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Play, Layers, Calendar } from 'lucide-react'
import type { VideoSeries } from '@/payload-types'
import { getSeriesHref, getSeriesCoverUrl } from '../helpers'
import { cn } from '@/core/utilities/ui'

interface SeriesCardProps {
  series: VideoSeries
  episodeCount?: number
  className?: string
}

export const SeriesCard: React.FC<SeriesCardProps> = ({
  series,
  episodeCount,
  className,
}) => {
  const [imgError, setImgError] = React.useState(false)
  const href = getSeriesHref(series)
  const coverUrl = getSeriesCoverUrl(series)
  const total = episodeCount ?? series.totalEpisodes ?? 0

  const yearDisplay = [
    series.hijriYear ? `${series.hijriYear} هـ` : null,
    series.year ? `${series.year} م` : null,
  ]
    .filter(Boolean)
    .join(' • ')

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-visible transition-all duration-200',
        className,
      )}
      dir="rtl"
    >
      {/* Decorative Stacked Playlist Layers */}
      <div className="pointer-events-none absolute -top-2 inset-x-4 h-4 rounded-t-2xl border border-border/70 bg-card/40 transition-transform duration-200 group-hover:-top-2.5" />
      <div className="pointer-events-none absolute -top-1 inset-x-2 h-3 rounded-t-2xl border border-border/80 bg-card/75 transition-transform duration-200 group-hover:-top-1.5" />

      {/* Main Card Body */}
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/45">
        {/* Cover Thumbnail (2-corner badge rule + centered hover Play affordance) */}
        <div className="relative aspect-video w-full overflow-hidden bg-muted/60">
          <Link href={href} className="block h-full w-full" tabIndex={-1} aria-hidden="true">
            {!imgError && coverUrl ? (
              <Image
                src={coverUrl}
                alt={series.title}
                fill
                unoptimized
                sizes="(max-width: 640px) 84vw, (max-width: 1024px) 340px, 360px"
                onError={() => setImgError(true)}
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-neutral-900 to-neutral-800 text-neutral-500">
                <Layers className="h-10 w-10 opacity-30" />
              </div>
            )}

            {/* Subtle bottom scrim */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

            {/* Corner 1 (top-start): Series Pill */}
            <div className="pointer-events-none absolute start-2.5 top-2.5">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#6a0000]/95 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                <Layers className="h-3 w-3" />
                <span>سلسلة</span>
              </span>
            </div>

            {/* Centered Play Button on hover / focus */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="flex h-11 w-11 scale-95 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white opacity-0 backdrop-blur-xs transition-all duration-200 group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:bg-[#6a0000] group-hover:opacity-100">
                <Play className="ms-0.5 h-4 w-4 fill-current" />
              </span>
            </div>

            {/* Corner 2 (bottom-end): Episode Count Badge */}
            <span className="pointer-events-none absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white backdrop-blur-xs">
              <span>{total}</span>
              <span className="font-sans text-[10px] font-normal text-neutral-300">حلقة</span>
            </span>
          </Link>
        </div>

        {/* Content Info */}
        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            {yearDisplay && (
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>{yearDisplay}</span>
              </div>
            )}

            <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
              <Link href={href} className="focus-visible:outline-none focus-visible:underline">
                {series.title}
              </Link>
            </h3>

            {series.description && (
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {series.description}
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-border/50 pt-3">
            <Link
              href={href}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border/80 bg-muted/40 py-2.5 text-xs font-bold text-foreground transition-colors duration-200 hover:border-[#6a0000] hover:bg-[#6a0000] hover:text-white"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>استعراض جميع الحلقات</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
