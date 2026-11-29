'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPortal } from 'react-dom'
import {
  Search as SearchIcon,
  X,
  Clock,
  ArrowRight,
  Loader2,
  BookOpen,
  FileText,
  Film,
  Headphones,
  Images,
  Trash2,
  MessageSquareQuote,
  ScrollText,
} from 'lucide-react'
import { tLabel } from '@/core/i18n'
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
  { value: 'all', label: tLabel('All', 'الكل') },
  { value: 'posts', label: tLabel('Posts', 'المقالات'), icon: FileText },
  { value: 'tweets', label: tLabel('Notes', 'التدوينات'), icon: MessageSquareQuote },
  { value: 'videos', label: tLabel('Videos', 'المرئيات'), icon: Film },
  { value: 'audio', label: tLabel('Audio', 'الصوتيات'), icon: Headphones },
  { value: 'galleries', label: tLabel('Galleries', 'الصور'), icon: Images },
  { value: 'books', label: tLabel('Books', 'الكتب'), icon: BookOpen },
  { value: 'pages', label: tLabel('Pages', 'الصفحات'), icon: ScrollText },
]

const sortOptions: { value: SearchSort; label: string }[] = [
  { value: 'relevance', label: tLabel('Relevance', 'الأكثر صلة') },
  { value: 'newest', label: tLabel('Newest first', 'الأحدث أولاً') },
  { value: 'oldest', label: tLabel('Oldest first', 'الأقدم أولاً') },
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

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  useEffect(() => {
    setActiveIndex(-1)
  }, [results])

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

  const searchRecent = useCallback(
    (q: string) => {
      setQuery(q)
      inputRef.current?.focus()
    },
    [setQuery],
  )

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
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1))
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        if (activeIndex >= 0 && results[activeIndex]) {
          navigateToResult(results[activeIndex].href)
        } else if (query.trim()) {
          addRecentSearch(query.trim())
          onClose()
          router.push(`/search?q=${encodeURIComponent(query.trim())}&type=${filter}&sort=${sort}`)
        }
      }
    },
    [activeIndex, results, query, filter, sort, navigateToResult, addRecentSearch, onClose, router],
  )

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
      aria-label={tLabel('Search dialog', 'نافذة البحث الفوري')}
    >
      <button
        type="button"
        className="fixed inset-0 cursor-default bg-black/50"
        onClick={onClose}
        aria-label={tLabel('Close search', 'إغلاق البحث')}
        tabIndex={-1}
      />

      <div
        className="relative z-10 mt-[4vh] w-full max-w-2xl sm:mt-[8vh]"
        onKeyDown={onKeyDown}
      >
        <div className="flex max-h-[82vh] flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md">
          {/* Header Input */}
          <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 sm:px-5">
            <SearchIcon className="h-5 w-5 shrink-0 text-muted-foreground" />

            <div className="relative flex flex-1 items-center">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tLabel('Search articles, media, books, and pages...', 'ابحث في المقالات والوسائط والكتب والصفحات...')}
                className="w-full appearance-none border-none bg-transparent text-base font-normal text-foreground outline-none ring-0 placeholder:text-muted-foreground focus:outline-none focus:ring-0 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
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
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={tLabel('Clear search', 'مسح نص البحث')}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {isLoading && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted-foreground" />}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={tLabel('Close search dialog', 'إغلاق نافذة البحث')}
            >
              <span>{tLabel('Close', 'إغلاق')}</span>
              <kbd className="hidden rounded border border-border bg-background px-1 py-0.5 font-mono text-[10px] sm:inline-flex">
                Esc
              </kbd>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col gap-2 border-b border-border bg-muted/30 px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterOptions.map((opt) => {
                const Icon = opt.icon
                const isSelected = filter === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilter(opt.value)}
                    className={cn(
                      'inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="flex w-full items-center justify-between gap-2">
              {showResults && !isLoading && totalDocs > 0 ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {totalDocs} {tLabel('results', 'نتيجة')}
                </span>
              ) : (
                <span />
              )}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SearchSort)}
                className="min-h-[32px] rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tLabel('Sort results', 'ترتيب النتائج')}
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Results */}
          <div
            ref={resultsRef}
            className="flex-1 divide-y divide-border overflow-y-auto overscroll-contain p-3 sm:p-4"
            id="search-results-list"
            role="listbox"
          >
            {isLoading && results.length === 0 && (
              <div className="space-y-3 p-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex animate-pulse items-start gap-3 rounded-lg bg-muted/50 p-3">
                    <div className="h-12 w-12 shrink-0 rounded-md bg-muted" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 w-3/4 rounded bg-muted" />
                      <div className="h-3 w-full rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showResults && !isLoading && results.length > 0 && (
              <div className="space-y-1">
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

            {showEmptyState && (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-3 grid h-12 w-12 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
                  <SearchIcon className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold text-foreground">
                  {tLabel('No results found', 'لم يتم العثور على نتائج')}
                </h3>
                <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                  {tLabel(
                    `Nothing matched "${query}". Try a different keyword or broaden your filters.`,
                    `لم نعثر على محتوى يطابق «${query}». جرب كلمات أخرى أو قلل التصفية.`,
                  )}
                </p>
              </div>
            )}

            {error && (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <p className="text-sm font-medium text-destructive">{error}</p>
              </div>
            )}

            {showRecentSearches && (
              <div className="p-2">
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {tLabel('Recent searches', 'عمليات البحث الأخيرة')}
                  </span>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                    {tLabel('Clear history', 'مسح السجل')}
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {recentSearches.map((q) => (
                    <div
                      key={q}
                      className="flex items-center justify-between rounded-md border border-border bg-muted/30 px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-accent"
                    >
                      <button
                        type="button"
                        onClick={() => searchRecent(q)}
                        className="flex min-h-[32px] flex-1 items-center gap-2 text-start text-xs font-medium"
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="line-clamp-1">{q}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecentSearch(q)}
                        className="grid h-7 w-7 place-items-center rounded text-muted-foreground transition-colors hover:text-destructive"
                        aria-label={tLabel(`Remove "${q}" from history`, `إزالة "${q}" من السجل`)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!query.trim() && recentSearches.length === 0 && (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-3 grid h-12 w-12 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
                  <SearchIcon className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold text-foreground">
                  {tLabel('Search site content', 'البحث في المحتوى')}
                </h3>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {tLabel(
                    'Type a keyword to search across posts, videos, audio, galleries, books, and pages.',
                    'اكتب أي كلمة للبحث في المقالات والمرئيات والصوتيات والكتب والصفحات.',
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border bg-muted/30 px-4 py-2.5 sm:px-5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <div className="hidden items-center gap-4 sm:flex">
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px]">
                    ↑
                  </kbd>
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px]">
                    ↓
                  </kbd>
                  <span>{tLabel('Navigate', 'للتنقل')}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px]">
                    ↵
                  </kbd>
                  <span>{tLabel('Open', 'للفتح')}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[10px]">
                    Esc
                  </kbd>
                  <span>{tLabel('Close', 'للإغلاق')}</span>
                </span>
              </div>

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
                  className="ms-auto flex items-center gap-1.5 font-medium text-foreground hover:underline"
                >
                  <span>{tLabel('View all results', 'عرض صفحة النتائج الكاملة')}</span>
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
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
