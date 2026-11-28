'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Award } from 'lucide-react'

type StatItemWithIcon = {
  number: string
  suffix?: string
  label: string
  description?: string
  icon: React.ElementType
}

type Props = {
  stats: StatItemWithIcon[]
}

/**
 * Animated stat counter that types out Arabic numerals character by character
 * when the element scrolls into view.
 */
const AnimatedNumber: React.FC<{ value: string; isVisible: boolean }> = ({
  value,
  isVisible,
}) => {
  const [displayedChars, setDisplayedChars] = useState(0)

  useEffect(() => {
    if (!isVisible) return

    // Reveal characters one by one with a typing effect
    const totalChars = value.length
    const stepDuration = Math.max(40, 800 / totalChars) // 800ms total, min 40ms per char
    let frame = 0

    const interval = setInterval(() => {
      frame++
      if (frame >= totalChars) {
        setDisplayedChars(totalChars)
        clearInterval(interval)
      } else {
        setDisplayedChars(frame)
      }
    }, stepDuration)

    return () => clearInterval(interval)
  }, [isVisible, value])

  if (!isVisible) {
    return <span className="invisible">{value}</span>
  }

  return (
    <span>
      <span>{value.slice(0, displayedChars)}</span>
      <span className="invisible">{value.slice(displayedChars)}</span>
    </span>
  )
}

export const StatsGridClient: React.FC<Props> = ({ stats }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true)
            observer.disconnect()
          }
        })
      },
      { threshold: 0.25 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
    >
      {stats.map((stat, idx) => {
        const Icon = stat.icon || Award
        return (
          <div
            key={idx}
            className="group relative flex flex-col items-center text-center rounded-2xl border border-border/80 bg-background/60 p-6 backdrop-blur-xs transition-all duration-300 hover:border-[#6a0000]/40 hover:bg-background/90 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#6a0000]/5"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(16px)',
              transition: `opacity 0.5s ease ${idx * 0.1}s, transform 0.5s ease ${idx * 0.1}s`,
            }}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#6a0000]/10 text-[#6a0000] dark:text-red-400 transition-transform group-hover:scale-110">
              <Icon className="h-6 w-6" />
            </div>

            <div className="flex items-baseline gap-1 text-3xl sm:text-4xl font-black text-foreground font-sans tracking-tight">
              <AnimatedNumber value={stat.number} isVisible={isVisible} />
              {stat.suffix && (
                <span className="text-xl sm:text-2xl font-bold text-[#6a0000] dark:text-red-400">
                  {stat.suffix}
                </span>
              )}
            </div>

            <h3 className="mt-2 text-base font-bold text-foreground">
              {stat.label}
            </h3>

            {stat.description && (
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {stat.description}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
