'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { Flame, Volume2, ChevronRight, ChevronLeft } from 'lucide-react'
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
  badgeText = 'عاجل',
  items,
  showAudioBrief = true,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [slideDirection, setSlideDirection] = useState<'up' | 'down'>('up')
  const [isAnimating, setIsAnimating] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const goToIndex = useCallback(
    (newIndex: number, direction: 'up' | 'down' = 'up') => {
      if (isAnimating) return
      setSlideDirection(direction)
      setIsAnimating(true)
      setTimeout(() => {
        setCurrentIndex(newIndex)
        setTimeout(() => setIsAnimating(false), 50)
      }, 250)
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
      className="relative overflow-hidden rounded-xl border border-red-500/20 bg-linear-to-r from-red-950/20 via-background to-card shadow-xs backdrop-blur-md transition-all hover:border-red-500/40"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Subtle animated shine sweep on the top edge */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />

      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:flex-nowrap">
        {/* Live Badge — no pulse, just the live ping dot */}
        <div className="flex shrink-0 items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm shadow-red-600/20">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white"></span>
          </span>
          <Flame className="h-3.5 w-3.5" />
          <span>{badgeText}</span>
        </div>

        {/* Ticker Content — smooth slide-up/down transitions */}
        <div className="relative min-w-0 flex-1 overflow-hidden py-0.5" style={{ height: '28px' }}>
          <div
            key={currentIndex}
            className={cn(
              'flex items-center gap-3 transition-all duration-300 ease-out absolute inset-0',
              isAnimating
                ? slideDirection === 'up'
                  ? 'translate-y-full opacity-0'
                  : '-translate-y-full opacity-0'
                : 'translate-y-0 opacity-100',
            )}
          >
            {currentItem.time && (
              <span className="shrink-0 rounded bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:text-red-400">
                {currentItem.time}
              </span>
            )}

            {currentItem.url ? (
              <Link
                href={currentItem.url}
                className="truncate text-sm font-medium text-foreground transition-colors hover:text-red-600 dark:hover:text-red-400 hover:underline"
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

        {/* Action Controls & Navigation */}
        <div className="flex shrink-0 items-center gap-1.5 mr-auto">
          {showAudioBrief && (
            <button
              onClick={() => setIsPlayingAudio(!isPlayingAudio)}
              title={isPlayingAudio ? 'إيقاف الإيجاز الصوتي' : 'استمع للإيجاز الإخباري'}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer',
                isPlayingAudio
                  ? 'bg-red-600 text-white shadow-sm shadow-red-600/20'
                  : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground',
              )}
            >
              <Volume2 className={cn('h-3.5 w-3.5', isPlayingAudio && 'animate-pulse')} />
              <span className="hidden sm:inline">
                {isPlayingAudio ? 'جارٍ البث...' : 'إيجاز صوتي'}
              </span>
            </button>
          )}

          <div className="flex items-center rounded-lg border border-border bg-background/50 p-0.5">
            <button
              onClick={handlePrev}
              title="الخبر السابق"
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 text-[10px] font-medium text-muted-foreground tabular-nums">
              {currentIndex + 1}/{items.length}
            </span>
            <button
              onClick={handleNext}
              title="الخبر التالي"
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
