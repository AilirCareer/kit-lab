'use client'

import React, { useEffect, useState } from 'react'
import { tLabel } from '@/core/i18n'

export const ReadingProgressBar: React.FC<{ title?: string }> = () => {
  const [progress, setProgress] = useState(0)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight
      if (totalHeight <= 0) return

      const currentScroll = window.scrollY
      const scrollPercent = (currentScroll / totalHeight) * 100
      setProgress(Math.min(100, Math.max(0, scrollPercent)))
      setIsVisible(currentScroll > 250)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div
      className={`fixed inset-x-0 top-0 z-50 transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label={tLabel('Reading progress', 'تقدم القراءة')}
    >
      <div className="h-0.5 w-full overflow-hidden bg-border">
        <div
          className="h-full bg-primary transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}
