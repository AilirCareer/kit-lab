'use client'

import React, { useEffect, useState } from 'react'
import { ChevronUp } from 'lucide-react'

import { tLabel } from '@/core/i18n'
import { useAudio } from '@/modules/audio/provider'

export const ScrollToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false)
  const { dockHeight } = useAudio()

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 300)
    }

    window.addEventListener('scroll', toggleVisibility, { passive: true })
    return () => window.removeEventListener('scroll', toggleVisibility)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  if (!isVisible) return null

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={tLabel('Scroll to top', 'الرجوع إلى الأعلى')}
      className="fixed end-6 z-50 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-primary text-primary-foreground shadow-md transition-all duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      style={{
        bottom: `max(${dockHeight > 0 ? dockHeight + 16 : 24}px, calc(var(--book-sticky-bar-height, 0px) + 16px))`,
      }}
    >
      <ChevronUp className="h-5 w-5" />
    </button>
  )
}
