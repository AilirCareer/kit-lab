'use client'

import React, { useEffect, useState } from 'react'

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
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label="تقدم القراءة"
    >
      <div className="h-1 w-full bg-muted overflow-hidden">
        <div
          className="h-full bg-linear-to-r from-[#6a0000] via-[#990000] to-[#c70000] transition-all duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}
