'use client'

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ChevronUp, ChevronDown, X, Search } from 'lucide-react'
import { buildArabicHighlightRegex } from '@/core/search/sanitizeText'
import { cn } from '@/core/utilities/ui'

interface ArticleSearchHighlighterProps {
  isEnglish?: boolean
  targetSelectors?: string[]
}

const DEFAULT_TARGET_SELECTORS = ['[data-search-highlight-area]', '.article-body']

const PASSIVE_MARK_CLASS =
  'inline [box-decoration-break:clone] rounded-md px-1 py-0.5 font-bold not-italic transition-colors duration-200 bg-amber-300/40 text-foreground underline decoration-[#6a0000]/45 underline-offset-4 dark:bg-amber-400/20 dark:text-amber-100 dark:decoration-red-400/50'

const ACTIVE_MARK_CLASS =
  'inline [box-decoration-break:clone] rounded-md px-1 py-0.5 font-bold not-italic transition-colors duration-200 bg-[#6a0000] text-white shadow-md ring-4 ring-[#6a0000]/35 dark:bg-red-500 dark:text-white dark:ring-red-400/40 animate-pulse'

const IGNORED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'MARK',
  'BUTTON',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'SVG',
  'CODE',
  'PRE',
])

function clearAllHighlights() {
  if (typeof document === 'undefined') return
  const marks = document.querySelectorAll('mark[data-article-search-mark="true"]')
  const parentsToNormalize = new Set<Node>()

  marks.forEach((mark) => {
    const parent = mark.parentNode
    if (parent) {
      parentsToNormalize.add(parent)
      const textNode = document.createTextNode(mark.textContent || '')
      parent.replaceChild(textNode, mark)
    }
  })

  parentsToNormalize.forEach((parent) => {
    try {
      parent.normalize()
    } catch {
      // ignore normalize errors
    }
  })
}

const ArticleSearchHighlighterInner: React.FC<ArticleSearchHighlighterProps> = ({
  isEnglish = false,
  targetSelectors = DEFAULT_TARGET_SELECTORS,
}) => {
  const searchParams = useSearchParams()
  const rawQuery = searchParams.get('highlight') || searchParams.get('q') || ''
  const query = rawQuery.trim()

  const [dismissedQuery, setDismissedQuery] = useState<string | null>(null)
  const [totalMatches, setTotalMatches] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const marksRef = useRef<HTMLElement[]>([])

  const isDismissed = dismissedQuery === query
  const selectorsKey = (targetSelectors || DEFAULT_TARGET_SELECTORS).join(',')

  // Update visual styling of active vs passive marks and smoothly center active match
  const applyActiveMarkStyle = useCallback((index: number, shouldScroll = true) => {
    const marks = marksRef.current
    if (!marks.length || index < 0 || index >= marks.length) return

    marks.forEach((mark, idx) => {
      if (idx === index) {
        mark.className = ACTIVE_MARK_CLASS
        mark.setAttribute('data-active-match', 'true')
      } else {
        mark.className = PASSIVE_MARK_CLASS
        mark.removeAttribute('data-active-match')
      }
    })

    const target = marks[index]
    if (shouldScroll && target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      })
    }
  }, [])

  // Perform DOM TreeWalker highlighting when query is active
  useEffect(() => {
    clearAllHighlights()
    marksRef.current = []

    if (!query || isDismissed) {
      setTotalMatches(0)
      setActiveIndex(0)
      return
    }

    const regex = buildArabicHighlightRegex(query)
    if (!regex) {
      setTotalMatches(0)
      return
    }

    // Small delay to ensure article DOM and any expandable containers are mounted
    const timer = setTimeout(() => {
      clearAllHighlights()
      const createdMarks: HTMLElement[] = []
      const visitedContainers = new Set<Element>()

      const containers = Array.from(document.querySelectorAll(selectorsKey))

      for (const container of containers) {
        // Avoid processing a container that is nested inside an already-processed container
        let isNested = false
        for (const seen of visitedContainers) {
          if (seen.contains(container)) {
            isNested = true
            break
          }
        }
        if (isNested) continue
        visitedContainers.add(container)

        const textNodes: Text[] = []
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            const parent = node.parentElement
            if (!parent) return NodeFilter.FILTER_REJECT
            if (IGNORED_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT
            if (parent.closest('[data-search-ignore="true"], mark[data-article-search-mark="true"]')) {
              return NodeFilter.FILTER_REJECT
            }
            if (!node.nodeValue || !node.nodeValue.trim()) {
              return NodeFilter.FILTER_SKIP
            }
            return NodeFilter.FILTER_ACCEPT
          },
        })

        let currentNode = walker.nextNode()
        while (currentNode) {
          textNodes.push(currentNode as Text)
          currentNode = walker.nextNode()
        }

        for (const textNode of textNodes) {
          const text = textNode.nodeValue || ''
          regex.lastIndex = 0
          const parts = text.split(regex)
          if (parts.length <= 1) continue

          const fragment = document.createDocumentFragment()
          for (let i = 0; i < parts.length; i++) {
            const part = parts[i]
            if (!part) continue

            if (i % 2 === 1) {
              const mark = document.createElement('mark')
              mark.setAttribute('data-article-search-mark', 'true')
              mark.setAttribute('data-match-index', String(createdMarks.length))
              mark.className = PASSIVE_MARK_CLASS
              mark.textContent = part
              createdMarks.push(mark)
              fragment.appendChild(mark)
            } else {
              fragment.appendChild(document.createTextNode(part))
            }
          }

          textNode.parentNode?.replaceChild(fragment, textNode)
        }
      }

      marksRef.current = createdMarks
      setTotalMatches(createdMarks.length)
      setActiveIndex(0)

      if (createdMarks.length > 0) {
        applyActiveMarkStyle(0, true)
      }
    }, 120)

    return () => {
      clearTimeout(timer)
      clearAllHighlights()
    }
  }, [query, isDismissed, selectorsKey, applyActiveMarkStyle])

  const handleNext = useCallback(() => {
    const marks = marksRef.current
    if (!marks.length) return

    setActiveIndex((prev) => {
      const next = (prev + 1) % marks.length
      applyActiveMarkStyle(next, true)
      return next
    })
  }, [applyActiveMarkStyle])

  const handlePrev = useCallback(() => {
    const marks = marksRef.current
    if (!marks.length) return

    setActiveIndex((prev) => {
      const prevIdx = (prev - 1 + marks.length) % marks.length
      applyActiveMarkStyle(prevIdx, true)
      return prevIdx
    })
  }, [applyActiveMarkStyle])

  const handleDismiss = useCallback(() => {
    clearAllHighlights()
    marksRef.current = []
    setTotalMatches(0)
    setDismissedQuery(query)

    // Strip ?highlight=... from URL cleanly without page reload
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href)
        url.searchParams.delete('highlight')
        window.history.replaceState({}, '', url.pathname + url.search + url.hash)
      } catch {
        // ignore URL errors
      }
    }
  }, [query])

  // Keyboard shortcuts: Enter (Next), Shift+Enter (Prev), Escape (Dismiss)
  useEffect(() => {
    if (!query || isDismissed || totalMatches === 0) return

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.key === 'Escape') {
        e.preventDefault()
        handleDismiss()
      } else if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault()
        handlePrev()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        handleNext()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [query, isDismissed, totalMatches, handleDismiss, handleNext, handlePrev])

  if (!query || isDismissed || totalMatches === 0) return null

  return (
    <div
      data-search-ignore="true"
      dir={isEnglish ? 'ltr' : 'rtl'}
      className="fixed bottom-5 sm:bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none animate-in fade-in slide-in-from-bottom-4 duration-300"
      role="region"
      aria-label={isEnglish ? 'Search matches in article' : 'نتائج البحث داخل المقال'}
    >
      <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-2xl border border-[#6a0000]/25 bg-white/95 dark:bg-[#12151d]/95 dark:border-red-400/25 px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.28)] backdrop-blur-xl max-w-full">
        {/* Search Badge & Term */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-[#6a0000]/10 text-[#6a0000] dark:bg-red-400/15 dark:text-red-400">
            <Search className="h-3.5 w-3.5" />
          </div>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
            <span className="hidden sm:inline text-muted-foreground font-medium">
              {isEnglish ? 'Highlighting:' : 'البحث:'}
            </span>
            <span className="font-bold text-[#6a0000] dark:text-red-400 truncate max-w-[8rem] sm:max-w-[13rem]">
              «{query}»
            </span>
          </div>
        </div>

        <div className="h-4 w-px bg-border/80 shrink-0" />

        {/* Match Counter */}
        <span
          aria-live="polite"
          className="text-xs font-bold tabular-nums text-foreground whitespace-nowrap px-1"
        >
          {isEnglish
            ? `${activeIndex + 1} of ${totalMatches}`
            : `${activeIndex + 1} من ${totalMatches}`}
        </span>

        {/* Prev / Next Navigation Buttons */}
        {totalMatches > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              className="grid h-7 w-7 place-items-center rounded-lg border border-border/70 bg-muted/50 text-foreground hover:bg-[#6a0000] hover:text-white hover:border-[#6a0000] dark:hover:bg-red-500 dark:hover:border-red-500 transition-colors cursor-pointer"
              title={isEnglish ? 'Previous match (Shift+Enter)' : 'المطابقة السابقة (Shift+Enter)'}
              aria-label={isEnglish ? 'Previous match' : 'المطابقة السابقة'}
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="grid h-7 w-7 place-items-center rounded-lg border border-border/70 bg-muted/50 text-foreground hover:bg-[#6a0000] hover:text-white hover:border-[#6a0000] dark:hover:bg-red-500 dark:hover:border-red-500 transition-colors cursor-pointer"
              title={isEnglish ? 'Next match (Enter)' : 'المطابقة التالية (Enter)'}
              aria-label={isEnglish ? 'Next match' : 'المطابقة التالية'}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="h-4 w-px bg-border/80 shrink-0" />

        {/* Clear / Dismiss Highlights Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className={cn(
            'inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold text-muted-foreground hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0 cursor-pointer',
          )}
          title={isEnglish ? 'Clear highlights (Esc)' : 'إخفاء التحديد (Esc)'}
          aria-label={isEnglish ? 'Clear search highlights' : 'إخفاء تحديد البحث'}
        >
          <X className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isEnglish ? 'Clear' : 'إخفاء'}</span>
        </button>
      </div>
    </div>
  )
}

export const ArticleSearchHighlighter: React.FC<ArticleSearchHighlighterProps> = (props) => {
  return (
    <Suspense fallback={null}>
      <ArticleSearchHighlighterInner {...props} />
    </Suspense>
  )
}

