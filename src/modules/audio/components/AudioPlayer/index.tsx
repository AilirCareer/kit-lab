'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { Pause, Play } from 'lucide-react'

import { AudioSeek, useAudio } from '@/modules/audio/provider'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

type Props = {
  src: string
  title?: string | null
  href?: string | null
  compact?: boolean
  showTitle?: boolean
  className?: string
}

export const AudioPlayer: React.FC<Props> = ({
  src,
  title,
  href,
  compact = false,
  showTitle = true,
  className,
}) => {
  const pathname = usePathname()
  const { track, playing, current, duration, play, seek } = useAudio()
  const active = track?.src === src
  const isPlaying = active && playing

  const start = () => {
    play({
      src,
      title: title || tLabel('Audio recording', 'تسجيل صوتي'),
      href: href || pathname,
    })
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-border bg-card text-card-foreground shadow-sm',
        compact ? 'p-3' : 'my-6 p-4 sm:p-5',
        active && 'border-primary/40',
        className,
      )}
    >
      <button
        type="button"
        onClick={start}
        aria-label={isPlaying ? tLabel('Pause', 'إيقاف') : tLabel('Play', 'تشغيل')}
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          compact ? 'h-11 w-11' : 'h-14 w-14',
        )}
      >
        {isPlaying ? (
          <Pause className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
        ) : (
          <Play className={cn(compact ? 'h-4 w-4' : 'h-5 w-5', 'ms-0.5 fill-current')} />
        )}
      </button>

      <div className="min-w-0 flex-1">
        {showTitle && title ? (
          <p
            className={cn(
              'font-bold leading-snug text-foreground',
              compact ? 'text-xs' : 'text-sm sm:text-base',
            )}
          >
            {title}
          </p>
        ) : null}

        <div className={cn(showTitle && title ? 'mt-2' : '')}>
          <AudioSeek
            current={active ? current : 0}
            duration={active ? duration : 0}
            onSeek={seek}
            disabled={!active}
          />
        </div>
      </div>
    </div>
  )
}
