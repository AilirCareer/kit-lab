'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Award, BookOpen, FileText, Users, Video } from 'lucide-react'

export type StatIconName = 'fileText' | 'bookOpen' | 'video' | 'users' | 'award'

const STAT_ICON_MAP: Record<StatIconName, React.ElementType> = {
  fileText: FileText,
  bookOpen: BookOpen,
  video: Video,
  users: Users,
  award: Award,
}

type StatItemWithIcon = {
  number: string
  suffix?: string
  label: string
  description?: string
  iconName?: StatIconName
}

type Props = {
  stats: StatItemWithIcon[]
}

const AnimatedNumber: React.FC<{ value: string; isVisible: boolean }> = ({
  value,
  isVisible,
}) => {
  const [displayedChars, setDisplayedChars] = useState(0)

  useEffect(() => {
    if (!isVisible) return

    const totalChars = value.length
    const stepDuration = Math.max(40, 600 / totalChars)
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
    <div ref={containerRef} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, idx) => {
        const Icon = (stat.iconName && STAT_ICON_MAP[stat.iconName]) || Award
        return (
          <div
            key={idx}
            className="flex flex-col items-center rounded-xl border border-border bg-background p-6 text-center transition-colors hover:border-foreground/25"
            style={{
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(12px)',
              transition: `opacity 0.35s ease ${idx * 0.08}s, transform 0.35s ease ${idx * 0.08}s`,
            }}
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              <Icon className="h-5 w-5" />
            </div>

            <div className="flex items-baseline gap-1 font-sans text-3xl font-bold tracking-tight tabular-nums text-foreground">
              <AnimatedNumber value={stat.number} isVisible={isVisible} />
              {stat.suffix && (
                <span className="text-xl font-semibold text-muted-foreground">{stat.suffix}</span>
              )}
            </div>

            <h3 className="mt-2 text-sm font-semibold text-foreground">{stat.label}</h3>

            {stat.description && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {stat.description}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
