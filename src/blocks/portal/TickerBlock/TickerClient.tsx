'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { Radio, Volume2, ChevronRight, ChevronLeft } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

export type TickerItem = {
  id?: string | number
  text: string
  url?: string
  time?: string
}

type Props = {
  badgeText?: string
  items: TickerItem[]
  showAudioBrief?: boolean
}

export const TickerClient: React.FC<Props> = ({
  badgeText,
  items,
  showAudioBrief = true,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [slideDirection, setSlideDirection] = useState<'up' | 'down'>('up')
  const [isAnimating, setIsAnimating] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const resolvedBadge = badgeText || tLabel('Latest', 'عاجل')

  const goToIndex = useCallback(
    (newIndex: number, direction: 'up' | 'down' = 'up') => {
      if (isAnimating) return
      setSlideDirection(direction)
      setIsAnimating(true)
      setTimeout(() => {
        setCurrentIndex(newIndex)
        setTimeout(() => setIsAnimating(false), 50)
      }, 200)
    },
    [isAnimating],
  )

  useEffect(() => {
    if (items.length <= 1 || isPaused) return

    intervalRef.current = setInterval(() => {
      const nextIdx = (currentIndex + 1) % items.length
      goToIndex(nextIdx, 'up')
    }, 4500)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [items.length, isPaused, currentIndex, goToIndex])

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % items.length
    goToIndex(nextIdx, 'up')
  }

  const handlePrev = () => {
    const prevIdx = (currentIndex - 1 + items.length) % items.length
    goToIndex(prevIdx, 'down')
  }

  if (!items || items.length === 0) return null

  const currentItem = items[currentIndex]

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-border bg-card"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:flex-nowrap">
        <div className="flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
          <Radio className="h-3.5 w-3.5" />
          <span>{resolvedBadge}</span>
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden py-0.5" style={{ height: '28px' }}>
          <div
            key={currentIndex}
            className={cn(
              'absolute inset-0 flex items-center gap-3 transition-all duration-200 ease-out',
              isAnimating
                ? slideDirection === 'up'
                  ? 'translate-y-full opacity-0'
                  : '-translate-y-full opacity-0'
                : 'translate-y-0 opacity-100',
            )}
          >
            {currentItem.time && (
              <span className="shrink-0 rounded border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {currentItem.time}
              </span>
            )}

            {currentItem.url ? (
              <Link
                href={currentItem.url}
                className="truncate text-sm font-medium text-foreground hover:underline underline-offset-4"
              >
                {currentItem.text}
              </Link>
            ) : (
              <span className="truncate text-sm font-medium text-foreground">
                {currentItem.text}
              </span>
            )}
          </div>
        </div>

        <div className="ms-auto flex shrink-0 items-center gap-1.5">
          {showAudioBrief && (
            <button
              type="button"
              onClick={() => setIsPlayingAudio(!isPlayingAudio)}
              title={
                isPlayingAudio
                  ? tLabel('Stop audio brief', 'إيقاف الإيجاز الصوتي')
                  : tLabel('Listen to audio brief', 'استمع للإيجاز الصوتي')
              }
              className={cn(
                'flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isPlayingAudio
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isPlayingAudio ? tLabel('Playing...', 'جارٍ البث...') : tLabel('Audio', 'إيجاز صوتي')}
              </span>
            </button>
          )}

          <div className="flex items-center rounded-md border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={tLabel('Previous item', 'السابق')}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
            <span className="px-1.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground">
              {currentIndex + 1}/{items.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              aria-label={tLabel('Next item', 'التالي')}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
