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

export const TableOfContents: React.FC<Props> = ({
  items,
  title,
  isEnglish = true,
  className,
}) => {
  const activeId = useActiveSection(items)

  if (!items || items.length === 0) return null

  const resolvedTitle = title || (isEnglish ? 'Contents' : 'الفهرس')

  return (
    <nav
      aria-label={resolvedTitle}
      className={cn(
        'w-full rounded-xl border border-border bg-card p-5',
        className,
      )}
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      <div className="mb-3 flex items-center gap-2 border-b border-border pb-3 text-sm font-semibold text-foreground">
        <Bookmark className="h-4 w-4 text-muted-foreground" />
        <span>{resolvedTitle}</span>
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
                  'group flex min-h-[36px] w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-start text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isH2 ? 'font-semibold text-foreground' : 'ps-5 font-medium text-muted-foreground',
                  isActive
                    ? 'bg-accent font-semibold text-foreground'
                    : 'hover:bg-accent/60 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full transition-colors',
                    isActive
                      ? 'bg-primary'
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

export const MobileTableOfContents: React.FC<Props> = ({
  items,
  title,
  isEnglish = true,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const activeId = useActiveSection(items)

  if (!items || items.length === 0) return null

  const resolvedTitle = title || (isEnglish ? 'Contents' : 'الفهرس')

  const handleSelect = (id: string) => {
    scrollToSection(id)
    setIsOpen(false)
  }

  return (
    <>
      <div className="fixed bottom-6 start-6 z-40 xl:hidden" dir={isEnglish ? 'ltr' : 'rtl'}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground shadow-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ListFilter className="h-4 w-4 text-muted-foreground" />
          <span>{resolvedTitle}</span>
        </button>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4 xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={resolvedTitle}
        >
          <div
            className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-border bg-background p-5 shadow-md sm:rounded-xl"
            dir={isEnglish ? 'ltr' : 'rtl'}
          >
            <div className="mb-2 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Bookmark className="h-4 w-4 text-muted-foreground" />
                <span>{resolvedTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="grid h-10 w-10 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={isEnglish ? 'Close contents' : 'إغلاق الفهرس'}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1 overflow-y-auto py-2 text-sm">
              {items.map((item) => {
                const isActive = activeId === item.id
                const isH2 = item.level === 2

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-3 py-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isH2 ? 'font-semibold text-foreground' : 'ps-6 font-medium text-muted-foreground',
                      isActive
                        ? 'bg-accent font-semibold text-foreground'
                        : 'hover:bg-accent/60 hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        isActive ? 'bg-primary' : 'bg-muted-foreground/30',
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
