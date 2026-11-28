'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { Pause, Play } from 'lucide-react'

import { AudioSeek, useAudio } from '@/modules/audio/provider'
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
      title: title || 'تسجيل صوتي',
      href: href || pathname,
    })
  }

  return (
    <div
      dir="rtl"
      className={cn(
        'flex items-center gap-3 rounded-2xl border border-border/80 bg-card shadow-sm',
        compact ? 'p-3' : 'my-6 p-4 sm:p-5',
        active && 'border-[#6a0000]/35',
        className,
      )}
    >
      <button
        type="button"
        onClick={start}
        aria-label={isPlaying ? 'إيقاف' : 'تشغيل'}
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-[#6a0000] text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#990000]',
          compact ? 'h-10 w-10' : 'h-14 w-14',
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
