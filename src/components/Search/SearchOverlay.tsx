'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPortal } from 'react-dom'
import {
  Search as SearchIcon,
  X,
  Clock,
  ArrowLeft,
  Loader2,
  BookOpen,
  FileText,
  Film,
  Headphones,
  Images,
  Trash2,
  ExternalLink,
  MessageSquareQuote,
  ScrollText,
} from 'lucide-react'
import { cn } from '@/core/utilities/ui'
import { useSearchResults, type SearchFilter, type SearchSort } from './useSearchResults'
import { SearchResultCard } from './SearchResultCard'

interface SearchOverlayProps {
  isOpen: boolean
  onClose: () => void
}

const filterOptions: {
  value: SearchFilter
  label: string
  icon?: React.FC<{ className?: string }>
}[] = [
  { value: 'all', label: 'الكل' },
  { value: 'posts', label: 'المقالات', icon: FileText },
  { value: 'tweets', label: 'التدوينات', icon: MessageSquareQuote },
  { value: 'videos', label: 'المرئيات', icon: Film },
  { value: 'audio', label: 'الصوتيات', icon: Headphones },
  { value: 'galleries', label: 'التغطيات المصورة', icon: Images },
  { value: 'books', label: 'الكتب', icon: BookOpen },
  { value: 'pages', label: 'الصفحات', icon: ScrollText },
]

const sortOptions: { value: SearchSort; label: string }[] = [
  { value: 'relevance', label: 'الأكثر صلة' },
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'oldest', label: 'الأقدم أولاً' },
]

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [mounted, setMounted] = useState(false)

  const {
    query,
    setQuery,
    results,
    totalDocs,
    isLoading,
    error,
    filter,
    setFilter,
    sort,
    setSort,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    removeRecentSearch,
  } = useSearchResults()

  useEffect(() => {
    setMounted(true)
  }, [])

  // Auto-focus input on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 70)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Lock body scroll when overlay is active
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  // Reset active item on results update
  useEffect(() => {
    setActiveIndex(-1)
  }, [results])

  // Action: Navigate to specific result
  const navigateToResult = useCallback(
    (href?: string) => {
      if (!href) return
      const trimmed = query.trim()
      if (trimmed) {
        addRecentSearch(trimmed)
      }
      onClose()
      const targetHref = trimmed
        ? `${href}${href.includes('?') ? '&' : '?'}highlight=${encodeURIComponent(trimmed)}`
        : href
      router.push(targetHref)
    },
    [query, addRecentSearch, onClose, router],
  )

  // Action: Pick a recent query
  const searchRecent = useCallback(
    (q: string) => {
      setQuery(q)
      inputRef.current?.focus()
    },
    [setQuery],
  )

  // Keyboard navigation inside modal
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => {
          const max = results.length - 1
          return prev < max ? prev + 1 : 0
        })
        return
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => {
          return prev > 0 ? prev - 1 : results.length - 1
        })
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        if (activeIndex >= 0 && results[activeIndex]) {
          navigateToResult(results[activeIndex].href)
        } else if (query.trim()) {
          // Open full search results page
          addRecentSearch(query.trim())
          onClose()
          router.push(`/search?q=${encodeURIComponent(query.trim())}&type=${filter}&sort=${sort}`)
        }
        return
      }
    },
    [activeIndex, results, query, filter, sort, navigateToResult, addRecentSearch, onClose, router],
  )

  // Scroll active item into view
  useEffect(() => {
    if (activeIndex >= 0 && resultsRef.current) {
      const activeEl = resultsRef.current.querySelector(`[data-result-index="${activeIndex}"]`)
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }
    }
  }, [activeIndex])

  if (!mounted || !isOpen) return null

  const showRecentSearches = !query.trim() && recentSearches.length > 0
  const showResults = query.trim().length > 0
  const showEmptyState = showResults && !isLoading && results.length === 0 && !error

  const overlayContent = (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center p-3 sm:p-6 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="نافذة البحث الفوري"
    >
      {/* Backdrop */}
      <button
        type="button"
        className="fixed inset-0 bg-black/60 backdrop-blur-md transition-opacity animate-in fade-in duration-200 cursor-default"
        onClick={onClose}
        aria-label="إغلاق البحث"
        tabIndex={-1}
      />

      {/* Search Modal Dialog */}
      <div
        className="relative z-10 w-full max-w-3xl mt-[4vh] sm:mt-[6vh] animate-in fade-in zoom-in-95 duration-250 ease-out"
        onKeyDown={onKeyDown}
        dir="rtl"
      >
        <div className="overflow-hidden rounded-3xl border border-black/10 bg-white/95 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#0e1117]/95 dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] flex flex-col max-h-[85vh]">
          
          {/* Header Search Input */}
          <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.02]">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#6a0000]/[0.08] text-[#6a0000] dark:bg-red-400/15 dark:text-red-400">
              <SearchIcon className="w-5 h-5" />
            </div>

            <div className="relative flex-1 flex items-center">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث في المقالات، التدوينات، المرئيات، الصوتيات، التغطيات، الكتب، والصفحات..."
                className="w-full bg-transparent text-base sm:text-lg font-medium text-foreground outline-none placeholder:text-muted-foreground/60 border-none ring-0 focus:ring-0 focus:outline-none appearance-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                dir="rtl"
                autoComplete="off"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls="search-results-list"
                aria-activedescendant={activeIndex >= 0 ? `search-result-${activeIndex}` : undefined}
              />

              {query && !isLoading && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    inputRef.current?.focus()
                  }}
                  className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground/70 hover:bg-muted hover:text-foreground transition-colors shrink-0"
                  aria-label="مسح نص البحث"
                  title="مسح البحث"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {isLoading && (
              <Loader2 className="w-5 h-5 text-[#6a0000] dark:text-red-400 animate-spin shrink-0" />
            )}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-black/[0.03] px-3 py-1.5 text-xs font-bold text-muted-foreground transition-all hover:bg-black/[0.08] hover:text-foreground dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/10 shrink-0"
              aria-label="إغلاق نافذة البحث"
            >
              <span>إغلاق</span>
              <kbd className="hidden sm:inline-flex rounded bg-black/5 px-1 py-0.5 font-mono text-[10px] dark:bg-white/10">Esc</kbd>
            </button>
          </div>

          {/* Filter Bar (Visible always to refine results immediately) */}
          <div className="flex flex-col gap-2 border-b border-black/[0.05] px-4 sm:px-6 py-2.5 bg-[#faf8f6]/80 dark:border-white/[0.06] dark:bg-[#12151d]/70">
            {/* Type filter pills (wraps cleanly without clipping) */}
            <div className="flex flex-wrap items-center gap-1.5 py-0.5">
              {filterOptions.map((opt) => {
                const Icon = opt.icon
                const isSelected = filter === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilter(opt.value)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 shadow-2xs shrink-0 cursor-pointer',
                      isSelected
                        ? 'bg-[#6a0000] text-white shadow-sm dark:bg-red-500'
                        : 'border border-black/[0.06] bg-white text-muted-foreground hover:border-[#6a0000]/30 hover:text-foreground dark:border-white/[0.08] dark:bg-white/[0.04]',
                    )}
                  >
                    {Icon ? (
                      <Icon className={cn('w-3.5 h-3.5', isSelected ? 'text-white' : 'opacity-70')} />
                    ) : null}
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Sort & Count */}
            <div className="flex items-center justify-between gap-2 w-full sm:w-auto sm:mr-auto shrink-0">
              {showResults && !isLoading && totalDocs > 0 && (
                <span className="text-xs font-medium text-muted-foreground/80 tabular-nums">
                  {totalDocs} نتيجة
                </span>
              )}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SearchSort)}
                className="rounded-xl border border-black/[0.06] bg-white px-2.5 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-[#6a0000]/30 focus:border-[#6a0000] dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-red-400/40 mr-auto sm:mr-0"
                dir="rtl"
                aria-label="ترتيب النتائج"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-background text-foreground">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Results Container */}
          <div
            ref={resultsRef}
            className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 divide-y divide-border/40"
            id="search-results-list"
            role="listbox"
          >
            {/* Loading Skeleton */}
            {isLoading && results.length === 0 && (
              <div className="space-y-3 p-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-start gap-3.5 p-3 rounded-2xl animate-pulse bg-muted/40">
                    <div className="w-14 h-14 rounded-xl bg-muted shrink-0" />
                    <div className="flex-1 space-y-2.5 py-1">
                      <div className="h-4 w-3/4 rounded-lg bg-muted" />
                      <div className="h-3 w-full rounded-md bg-muted/70" />
                      <div className="h-2.5 w-1/3 rounded-md bg-muted/50" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Results List */}
            {showResults && !isLoading && results.length > 0 && (
              <div className="space-y-1.5">
                {results.map((result, idx) => (
                  <div key={result.id} data-result-index={idx} id={`search-result-${idx}`}>
                    <SearchResultCard
                      result={result}
                      query={query}
                      isActive={idx === activeIndex}
                      onClick={() => navigateToResult(result.href)}
                      variant="overlay"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Empty State */}
            {showEmptyState && (
              <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                <div className="w-16 h-16 rounded-3xl bg-[#6a0000]/[0.06] dark:bg-red-400/10 grid place-items-center mb-4 text-[#6a0000] dark:text-red-400">
                  <SearchIcon className="w-8 h-8 opacity-70" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-1.5">
                  لم يتم العثور على أي نتائج
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
                  لم نعثر على محتوى يطابق «<span className="font-semibold text-foreground">{query}</span>». جرب استخدام كلمات مرادفة أو تقليل شروط التصفية.
                </p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <p className="text-sm font-medium text-red-500 dark:text-red-400">{error}</p>
              </div>
            )}

            {/* Recent Searches */}
            {showRecentSearches && (
              <div className="p-2 sm:p-3">
                <div className="flex items-center justify-between px-2 mb-3">
                  <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#6a0000] dark:text-red-400" />
                    عمليات البحث الأخيرة
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-[11px] font-medium text-muted-foreground/70 hover:text-red-500 transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    مسح السجل
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {recentSearches.map((q) => (
                    <div
                      key={q}
                      className="group flex items-center justify-between rounded-xl border border-black/[0.05] bg-muted/40 px-3 py-2 text-sm text-foreground/90 transition-all hover:border-[#6a0000]/25 hover:bg-muted dark:border-white/[0.06]"
                    >
                      <button
                        type="button"
                        onClick={() => searchRecent(q)}
                        className="flex-1 flex items-center gap-2 text-right text-xs font-medium"
                      >
                        <Clock className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
                        <span className="line-clamp-1">{q}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecentSearch(q)}
                        className="p-1 text-muted-foreground/40 hover:text-red-500 transition-colors rounded-lg"
                        aria-label={`إزالة "${q}" من السجل`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Initial Blank State (No Query & No History) */}
            {!query.trim() && recentSearches.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-16 h-16 rounded-3xl bg-[#6a0000]/[0.06] dark:bg-red-400/10 grid place-items-center mb-4 text-[#6a0000] dark:text-red-400">
                  <SearchIcon className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-1">
                  البحث في المحتوى الشامل
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
                  اكتب أي كلمة للبحث في المقالات، التدوينات، المرئيات، الصوتيات، التغطيات المصورة، الكتب، وصفحات الموقع.
                </p>
              </div>
            )}
          </div>

          {/* Modal Footer: Keyboard Hints & Full Search Page Link */}
          <div className="border-t border-black/[0.06] px-4 sm:px-6 py-3 bg-[#faf8f6] dark:border-white/[0.08] dark:bg-[#12151d]">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              {/* Keyboard shortcuts */}
              <div className="hidden sm:flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-black/10 bg-white px-1.5 font-mono text-[10px] shadow-2xs dark:border-white/10 dark:bg-white/[0.05]">
                    ↑
                  </kbd>
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-black/10 bg-white px-1.5 font-mono text-[10px] shadow-2xs dark:border-white/10 dark:bg-white/[0.05]">
                    ↓
                  </kbd>
                  <span>للتنقل</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-black/10 bg-white px-1.5 font-mono text-[10px] shadow-2xs dark:border-white/10 dark:bg-white/[0.05]">
                    ↵
                  </kbd>
                  <span>للفتح</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-black/10 bg-white px-1.5 font-mono text-[10px] shadow-2xs dark:border-white/10 dark:bg-white/[0.05]">
                    Esc
                  </kbd>
                  <span>للإغلاق</span>
                </span>
              </div>

              {/* View all results button */}
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    addRecentSearch(query.trim())
                    onClose()
                    router.push(
                      `/search?q=${encodeURIComponent(query.trim())}&type=${filter}&sort=${sort}`,
                    )
                  }}
                  className="flex items-center gap-1.5 font-bold text-[#6a0000] dark:text-red-400 hover:underline mr-auto"
                >
                  <span>عرض صفحة النتائج الكاملة</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(overlayContent, document.body)
}
