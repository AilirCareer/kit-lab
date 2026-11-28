'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export const useHeroSlider = (
  postCount: number,
  options?: {
    autoplay?: boolean
    autoplayInterval?: number
  },
) => {
  const { autoplay = true, autoplayInterval = 6500 } = options || {}
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const touchEndX = useRef<number | null>(null)

  const goTo = useCallback(
    (index: number) => {
      if (postCount <= 0) return
      const next = ((index % postCount) + postCount) % postCount
      setActiveIndex(next)
    },
    [postCount],
  )

  // In RTL layouts: ChevronRight / Swipe Right = prev, ChevronLeft / Swipe Left = next
  const goPrev = useCallback(() => {
    goTo(activeIndex - 1)
  }, [activeIndex, goTo])

  const goNext = useCallback(() => {
    goTo(activeIndex + 1)
  }, [activeIndex, goTo])

  // Autoplay
  useEffect(() => {
    if (!autoplay || postCount <= 1 || isPaused) return

    const timer = setInterval(() => {
      goTo(activeIndex + 1)
    }, autoplayInterval)

    return () => clearInterval(timer)
  }, [autoplay, autoplayInterval, postCount, isPaused, activeIndex, goTo])

  // Touch Swipe Handlers for mobile
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX
    touchEndX.current = null
    setIsPaused(true)
  }, [])

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX
  }, [])

  const onTouchEnd = useCallback(() => {
    if (touchStartX.current === null || touchEndX.current === null) {
      setIsPaused(false)
      return
    }

    const distance = touchStartX.current - touchEndX.current
    const minSwipeDistance = 45

    // In RTL: dragging right-to-left (positive distance) moves to NEXT slide
    if (distance > minSwipeDistance) {
      goNext()
    } else if (distance < -minSwipeDistance) {
      goPrev()
    }

    touchStartX.current = null
    touchEndX.current = null
    setIsPaused(false)
  }, [goNext, goPrev])

  return {
    activeIndex,
    goPrev,
    goNext,
    goTo,
    setIsPaused,
    touchHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onMouseEnter: () => setIsPaused(true),
      onMouseLeave: () => setIsPaused(false),
    },
  }
}
