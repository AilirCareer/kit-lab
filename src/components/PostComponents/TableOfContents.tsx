'use client'

import React, { useState, useEffect } from 'react'
import { Bookmark, ListFilter, X } from 'lucide-react'
import { cn } from '@/core/utilities/ui'
import type { TOCItem } from '@/modules/arabic-editorial/lib/enhanceArabicTypography'

type Props = {
  items: TOCItem[]
  title?: string
  isEnglish?: boolean
  className?: string
}

function useActiveSection(items: TOCItem[]) {
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    if (!items || items.length === 0) return

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 160

      for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i]
        const element = document.getElementById(item.id)
        if (element) {
          const top = element.offsetTop
          if (scrollPosition >= top) {
            setActiveId(item.id)
            return
          }
        }
      }
      setActiveId(items[0]?.id || '')
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [items])

  return activeId
}

export function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (el) {
    const headerOffset = 90
    const elementPosition = el.getBoundingClientRect().top
    const offsetPosition = elementPosition + window.pageYOffset - headerOffset

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    })
  }
}

/**
 * Modern sticky Table of Contents for Desktop screens
 */
export const TableOfContents: React.FC<Props> = ({
  items,
  title = 'فهرس',
  isEnglish = false,
  className,
}) => {
  const activeId = useActiveSection(items)

  if (!items || items.length === 0) return null

  return (
    <nav
      aria-label={title}
      className={cn(
        'w-full rounded-2xl border border-border/70 bg-card/60 backdrop-blur-md p-5 shadow-xs transition-all',
        className,
      )}
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      <div className="flex items-center gap-2 pb-3 mb-3 border-b border-border/50 text-foreground font-bold text-sm">
        <Bookmark className="w-4 h-4 text-red-600 dark:text-red-400" />
        <span>{isEnglish ? 'Contents' : title}</span>
      </div>

      <ul className="space-y-1 text-xs">
        {items.map((item) => {
          const isActive = activeId === item.id
          const isH2 = item.level === 2

          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={cn(
                  'w-full text-right transition-all flex items-center gap-2 py-1.5 px-2.5 rounded-lg group text-[13px]',
                  isH2 ? 'font-bold text-foreground' : 'font-medium text-muted-foreground pr-5',
                  isActive
                    ? 'bg-red-500/10 text-red-600 dark:text-red-400 font-bold'
                    : 'hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full shrink-0 transition-all',
                    isActive
                      ? 'bg-red-600 dark:bg-red-400 scale-125'
                      : 'bg-muted-foreground/30 group-hover:bg-foreground/50',
                  )}
                />
                <span className="truncate">{item.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * Modern floating pill & drawer Table of Contents for Mobile / Tablet screens
 */
export const MobileTableOfContents: React.FC<Props> = ({
  items,
  title = 'فهرس',
  isEnglish = false,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const activeId = useActiveSection(items)

  if (!items || items.length === 0) return null

  const handleSelect = (id: string) => {
    scrollToSection(id)
    setIsOpen(false)
  }

  return (
    <>
      {/* Floating Pill Button */}
      <div className="xl:hidden fixed bottom-6 left-6 z-40" dir={isEnglish ? 'ltr' : 'rtl'}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-background/95 dark:bg-card/95 border border-border shadow-xl backdrop-blur-md text-foreground font-semibold text-xs hover:border-red-500/60 transition-all active:scale-95"
        >
          <ListFilter className="w-4 h-4 text-red-600 dark:text-red-400" />
          <span>{isEnglish ? 'Contents' : title}</span>
        </button>
      </div>

      {/* Slide-up Bottom Drawer */}
      {isOpen && (
        <div className="xl:hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg max-h-[80vh] flex flex-col bg-background rounded-t-3xl sm:rounded-2xl border border-border p-5 shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-200"
            dir={isEnglish ? 'ltr' : 'rtl'}
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-border/70">
              <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                <Bookmark className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span>{isEnglish ? 'Contents' : title}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-2 space-y-1 text-sm">
              {items.map((item) => {
                const isActive = activeId === item.id
                const isH2 = item.level === 2

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'w-full text-right transition-all flex items-center gap-2.5 py-2.5 px-3 rounded-xl',
                      isH2 ? 'font-bold text-foreground' : 'font-medium text-muted-foreground pr-6',
                      isActive
                        ? 'bg-red-500/10 text-red-600 dark:text-red-400 font-bold'
                        : 'hover:bg-muted/70 hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        isActive ? 'bg-red-600 dark:bg-red-400 scale-125' : 'bg-muted-foreground/30',
                      )}
                    />
                    <span className="truncate">{item.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
