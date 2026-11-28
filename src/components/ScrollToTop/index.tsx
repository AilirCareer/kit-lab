'use client'

import React, { useEffect, useState } from 'react'
import { ChevronUp } from 'lucide-react'

import { useAudio } from '@/modules/audio/provider'

export const ScrollToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false)
  const { dockHeight } = useAudio()

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true)
      } else {
        setIsVisible(false)
      }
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
      aria-label="الرجوع إلى الأعلى"
      className="fixed start-6 z-50 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#6a0000] to-[#990000] text-white shadow-[0_10px_25px_rgba(106,0,0,0.35)] backdrop-blur-md transition-all duration-300 hover:scale-110 hover:shadow-[0_15px_30px_rgba(106,0,0,0.45)] focus:outline-none focus:ring-2 focus:ring-[#6a0000]/50 active:scale-95 border border-white/20"
      style={{ bottom: dockHeight > 0 ? dockHeight + 16 : 24 }}
    >
      <ChevronUp className="h-6 w-6 stroke-[2.5]" />
    </button>
  )
}
