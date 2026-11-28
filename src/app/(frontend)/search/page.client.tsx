'use client'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import { useSearch } from '@/components/Search/SearchProvider'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import {
  Search as SearchIcon,
  FileText,
  Film,
  Headphones,
  Images,
  BookOpen,
  LayoutGrid,
  List as ListIcon,
  AlignJustify,
  Clock,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  X,
  Layers,
  Loader2,
  MessageSquareQuote,
  ScrollText,
} from 'lucide-react'
import { cn } from '@/core/utilities/ui'
import { SearchResultCard, type SearchResultItem, type SearchCardVariant } from '@/components/Search/SearchResultCard'
import { isIgnoredCategory, matchesSearchTypeFilter } from '@/core/search/searchUtils'

export type SearchCategoryFacet = {
  categoryID: string
  title: string
  count?: number
}

interface SearchPageClientProps {
  query: string
  type: string
  sort: string
  time?: string
  category?: string
  availableCategories?: SearchCategoryFacet[]
  totalDocs: number
  totalPages: number
  currentPage: number
  hasNextPage: boolean
  hasPrevPage: boolean
  results: SearchResultItem[]
  allCandidates?: SearchResultItem[]
}

const filterOptions: {
  value: string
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

const TYPE_CHIP_LABELS: Record<string, string> = {
  posts: 'المقالات',
  tweets: 'التدوينات',
  videos: 'المرئيات',
  'video-series': 'السلاسل المرئية',
  audio: 'الصوتيات',
  galleries: 'التغطيات المصورة',
  books: 'الكتب',
  pages: 'الصفحات',
}

const sortOptions = [
  { value: 'relevance', label: 'الأكثر صلة' },
  { value: 'newest', label: 'الأحدث تاريخاً' },
  { value: 'oldest', label: 'الأقدم تاريخاً' },
]

const timeOptions = [
  { value: 'all', label: 'كل التواريخ' },
  { value: 'week', label: 'آخر أسبوع' },
  { value: 'month', label: 'آخر شهر' },
  { value: 'year', label: 'آخر سنة' },
]

const VIEW_STORAGE_KEY = 'site_search_view_mode'
const PAGE_SIZE = 12

export default function SearchPageClient({
  query,
  type,
  sort,
  time = 'all',
  category = '',
  availableCategories = [],
  totalDocs,
  totalPages,
  currentPage,
  hasNextPage,
  hasPrevPage,
  results,
  allCandidates,
}: SearchPageClientProps) {
  const { setHeaderTheme } = useHeaderTheme()
  const { open: openSearch } = useSearch()
  const router = useRouter()

  const [viewMode, setViewMode] = useState<SearchCardVariant>('grid')
  const [mounted, setMounted] = useState(false)
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [searchInput, setSearchInput] = useState(query)
  const [isPending, startTransition] = useTransition()

  // In-memory filter states for instant 0ms response
  const [activeType, setActiveType] = useState(type)
  const [activeSort, setActiveSort] = useState(sort)
  const [activeTime, setActiveTime] = useState(time)
  const [activeCategory, setActiveCategory] = useState(category)
  const [activePage, setActivePage] = useState(currentPage)

  const resultsTopRef = useRef<HTMLDivElement>(null)

  // Sync state if server props change (e.g. after a keyword search navigation)
  useEffect(() => {
    setActiveType(type)
    setActiveSort(sort)
    setActiveTime(time)
    setActiveCategory(category)
    setActivePage(currentPage)
    setSearchInput(query)
  }, [type, sort, time, category, currentPage, query])

  useEffect(() => {
    setHeaderTheme('light')
    setMounted(true)
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY) as SearchCardVariant
      if (saved && (saved === 'grid' || saved === 'list' || saved === 'compact')) {
        setViewMode(saved)
      }
    } catch {
      // ignore
    }
  }, [setHeaderTheme])

  const setView = useCallback((mode: SearchCardVariant) => {
    setViewMode(mode)
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, mode)
    } catch {
      // ignore
    }
  }, [])

  const hasCandidates = Boolean(allCandidates && allCandidates.length > 0)

  // Dynamic category facets computed in real-time from candidate items matching active type & time
  const dynamicFacets = useMemo(() => {
    if (!hasCandidates || !allCandidates) {
      return availableCategories
    }

    let pool = allCandidates
    if (activeType !== 'all') {
      pool = pool.filter((item) => matchesSearchTypeFilter(item.collectionType, activeType))
    }

    if (activeTime !== 'all') {
      const now = Date.now()
      let minDate = 0
      if (activeTime === 'week') minDate = now - 7 * 86400000
      else if (activeTime === 'month') minDate = now - 30 * 86400000
      else if (activeTime === 'year') minDate = now - 365 * 86400000

      if (minDate > 0) {
        pool = pool.filter((item) => {
          if (!item.publishedAt) return false
          return new Date(item.publishedAt).getTime() >= minDate
        })
      }
    }

    const countsById = new Map<string, { categoryID: string; title: string; count: number }>()

    for (const item of pool) {
      for (const cat of item.categories || []) {
        if (isIgnoredCategory(cat)) continue
        const catId = String(cat.categoryID || '').trim()
        const title = String(cat.title || '').trim()
        if (!catId || !title) continue

        const existing = countsById.get(catId)
        if (existing) {
          existing.count++
        } else {
          countsById.set(catId, { categoryID: catId, title, count: 1 })
        }
      }
    }

    return Array.from(countsById.values())
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'ar'))
  }, [hasCandidates, allCandidates, availableCategories, activeType, activeTime])

  // Visible category pills with progressive disclosure (+X أخرى)
  const visibleCategories = useMemo(() => {
    if (showAllCategories || dynamicFacets.length <= 8) {
      return dynamicFacets
    }
    const primary = dynamicFacets.slice(0, 7)
    // If an active category is chosen that sits beyond the first 7, include it so it stays visible
    if (activeCategory && !primary.some((c) => c.categoryID === activeCategory)) {
      const activeCat = dynamicFacets.find((c) => c.categoryID === activeCategory)
      if (activeCat) {
        return [...primary, activeCat]
      }
    }
    return primary
  }, [dynamicFacets, showAllCategories, activeCategory])

  // Instant in-memory filtering and sorting across all candidate results
  const filteredCandidates = useMemo(() => {
    if (!hasCandidates || !allCandidates) {
      return results
    }

    let list = allCandidates

    // 1. Type filter
    if (activeType !== 'all') {
      list = list.filter((item) => matchesSearchTypeFilter(item.collectionType, activeType))
    }

    // 2. Time filter
    if (activeTime !== 'all') {
      const now = Date.now()
      let minDate = 0
      if (activeTime === 'week') minDate = now - 7 * 86400000
      else if (activeTime === 'month') minDate = now - 30 * 86400000
      else if (activeTime === 'year') minDate = now - 365 * 86400000

      if (minDate > 0) {
        list = list.filter((item) => {
          if (!item.publishedAt) return false
          return new Date(item.publishedAt).getTime() >= minDate
        })
      }
    }

    // 3. Category filter
    if (activeCategory) {
      list = list.filter((item) =>
        item.categories?.some((c) => String(c.categoryID) === activeCategory),
      )
    }

    // 4. Sort
    const sorted = [...list]
    if (activeSort === 'relevance') {
      sorted.sort((a, b) => ((b as any)._relevanceScore || 0) - ((a as any)._relevanceScore || 0))
    } else if (activeSort === 'oldest') {
      sorted.sort((a, b) => {
        const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
        const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
        return dateA - dateB
      })
    } else {
      // newest
      sorted.sort((a, b) => {
        const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
        const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
        return dateB - dateA
      })
    }

    return sorted
  }, [hasCandidates, allCandidates, results, activeType, activeTime, activeCategory, activeSort])

  const computedTotalDocs = hasCandidates ? filteredCandidates.length : totalDocs
  const computedTotalPages = hasCandidates
    ? Math.max(Math.ceil(computedTotalDocs / PAGE_SIZE), 1)
    : totalPages

  const displayedResults = useMemo(() => {
    if (!hasCandidates) return results
    const startIndex = (activePage - 1) * PAGE_SIZE
    return filteredCandidates.slice(startIndex, startIndex + PAGE_SIZE)
  }, [hasCandidates, results, filteredCandidates, activePage])

  const canGoPrev = hasCandidates ? activePage > 1 : hasPrevPage
  const canGoNext = hasCandidates ? activePage < computedTotalPages : hasNextPage

  const selectedCategoryTitle =
    dynamicFacets.find((c) => c.categoryID === activeCategory)?.title || ''

  // Sync browser URL silently (0ms network cost)
  const syncUrl = useCallback(
    (overrides: {
      type?: string
      sort?: string
      time?: string
      category?: string
      page?: number
    }) => {
      const nextType = overrides.type !== undefined ? overrides.type : activeType
      const nextSort = overrides.sort !== undefined ? overrides.sort : activeSort
      const nextTime = overrides.time !== undefined ? overrides.time : activeTime
      const nextCategory = overrides.category !== undefined ? overrides.category : activeCategory
      const nextPage = overrides.page !== undefined ? overrides.page : activePage

      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (nextType && nextType !== 'all') params.set('type', nextType)
      if (nextSort && nextSort !== 'relevance') params.set('sort', nextSort)
      if (nextTime && nextTime !== 'all') params.set('time', nextTime)
      if (nextCategory) params.set('category', nextCategory)
      if (nextPage > 1) params.set('page', String(nextPage))

      const qs = params.toString()
      const url = `/search${qs ? `?${qs}` : ''}`
      window.history.replaceState(null, '', url)
    },
    [query, activeType, activeSort, activeTime, activeCategory, activePage],
  )

  const navigateWithParams = useCallback(
    (overrides: Record<string, string | number | undefined>) => {
      const next = {
        q: query,
        type: activeType,
        sort: activeSort,
        time: activeTime,
        category: activeCategory,
        page: activePage,
        ...overrides,
      }
      const params = new URLSearchParams()
      if (next.q) params.set('q', String(next.q))
      if (next.type && next.type !== 'all') params.set('type', String(next.type))
      if (next.sort && next.sort !== 'relevance') params.set('sort', String(next.sort))
      if (next.time && next.time !== 'all') params.set('time', String(next.time))
      if (next.category) params.set('category', String(next.category))
      if (Number(next.page) > 1) params.set('page', String(next.page))

      const qs = params.toString()
      router.push(`/search${qs ? `?${qs}` : ''}`, { scroll: false })
    },
    [query, activeType, activeSort, activeTime, activeCategory, activePage, router],
  )

  const handleCategoryClick = useCallback(
    (catId: string) => {
      const nextCat = activeCategory === catId ? '' : catId
      setActiveCategory(nextCat)
      setActivePage(1)
      if (hasCandidates) {
        syncUrl({ category: nextCat, page: 1 })
      } else {
        startTransition(() => {
          navigateWithParams({ category: nextCat, page: 1 })
        })
      }
    },
    [activeCategory, hasCandidates, syncUrl, navigateWithParams],
  )

  const handleTypeClick = useCallback(
    (newType: string) => {
      setActiveType(newType)
      setActiveCategory('')
      setActivePage(1)
      if (hasCandidates) {
        syncUrl({ type: newType, category: '', page: 1 })
      } else {
        startTransition(() => {
          navigateWithParams({ type: newType, category: '', page: 1 })
        })
      }
    },
    [hasCandidates, syncUrl, navigateWithParams],
  )

  const handleSortChange = useCallback(
    (newSort: string) => {
      setActiveSort(newSort)
      setActivePage(1)
      if (hasCandidates) {
        syncUrl({ sort: newSort, page: 1 })
      } else {
        startTransition(() => {
          navigateWithParams({ sort: newSort, page: 1 })
        })
      }
    },
    [hasCandidates, syncUrl, navigateWithParams],
  )

  const handleTimeChange = useCallback(
    (newTime: string) => {
      setActiveTime(newTime)
      setActivePage(1)
      if (hasCandidates) {
        syncUrl({ time: newTime, page: 1 })
      } else {
        startTransition(() => {
          navigateWithParams({ time: newTime, page: 1 })
        })
      }
    },
    [hasCandidates, syncUrl, navigateWithParams],
  )

  const handlePageChange = useCallback(
    (newPage: number) => {
      setActivePage(newPage)
      if (hasCandidates) {
        syncUrl({ page: newPage })
        resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        startTransition(() => {
          navigateWithParams({ page: newPage })
          resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        })
      }
    },
    [hasCandidates, syncUrl, navigateWithParams],
  )

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchInput.trim()
    if (trimmed === query && hasCandidates) return

    startTransition(() => {
      const params = new URLSearchParams()
      if (trimmed) params.set('q', trimmed)
      if (activeType !== 'all') params.set('type', activeType)
      const qs = params.toString()
      router.push(`/search${qs ? `?${qs}` : ''}`, { scroll: false })
    })
  }

  const handleClearSearch = () => {
    setSearchInput('')
    startTransition(() => {
      router.push('/search', { scroll: false })
    })
  }

  return (
    <div className="w-full">
      {/* Search Input Banner: Responsive Inline Search Form */}
      <div className="w-full max-w-3xl mx-auto mb-6">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <div className="relative flex items-center w-full rounded-2xl border border-black/10 bg-white/95 shadow-xs transition-all duration-200 focus-within:border-[#6a0000]/50 focus-within:bg-white focus-within:shadow-md focus-within:shadow-[#6a0000]/5 dark:border-white/10 dark:bg-card/95 dark:focus-within:border-red-400/50 p-1.5 sm:p-2">
            {/* Search Icon / Loading Spinner */}
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#6a0000]/[0.08] text-[#6a0000] dark:bg-red-400/15 dark:text-red-400 shrink-0 mr-1">
              {isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <SearchIcon className="w-5 h-5" />
              )}
            </div>

            {/* Direct Input */}
            <input
              type="text"
              dir="rtl"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث في المقالات، التدوينات، المرئيات، الصوتيات، التغطيات، الكتب، والصفحات..."
              className="w-full bg-transparent px-3 py-2 text-sm sm:text-base font-bold text-foreground placeholder:text-muted-foreground/50 placeholder:font-normal focus:outline-none"
              aria-label="كلمات البحث"
            />

            {/* Clear Button */}
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors shrink-0 cursor-pointer ml-1"
                title="مسح البحث"
                aria-label="مسح البحث"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Command Palette Quick Modal Shortcut */}
            <button
              type="button"
              onClick={openSearch}
              className="hidden md:inline-flex items-center gap-1 rounded-xl border border-black/10 bg-muted/60 px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 ml-1.5 cursor-pointer dark:border-white/10"
              title="فتح نافذة البحث السريع (Ctrl+K)"
            >
              <span>سريع</span>
              <kbd className="font-mono text-[10px] bg-background/80 px-1 py-0.5 rounded border border-border">Ctrl+K</kbd>
            </button>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center rounded-xl bg-[#6a0000] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#800000] active:scale-[0.98] transition-all dark:bg-red-500 dark:hover:bg-red-600 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <span>بحث</span>
            </button>
          </div>
        </form>
      </div>

      {/* Advanced Filter, Sort & View-Mode Toolbar */}
      <div className="w-full max-w-5xl mx-auto mb-8" ref={resultsTopRef}>
        <div className="flex flex-col gap-3 p-3 sm:p-3.5 rounded-2xl border border-black/[0.06] bg-[#faf8f6] dark:border-white/[0.06] dark:bg-muted/30 shadow-2xs">
          {/* Top Row: Type Filter Pills (wraps cleanly on all screen widths without clipping) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((opt) => {
              const Icon = opt.icon
              const isSelected = activeType === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleTypeClick(opt.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all duration-150 shadow-2xs shrink-0 cursor-pointer select-none active:scale-[0.98]',
                    isSelected
                      ? 'bg-[#6a0000] text-white shadow-xs dark:bg-red-500'
                      : 'border border-black/[0.06] bg-white text-muted-foreground hover:border-[#6a0000]/30 hover:text-foreground dark:border-white/[0.08] dark:bg-card',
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

          {/* Secondary Row: Time Filter + Sort Dropdown + View Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Time Filter */}
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground opacity-70 hidden sm:inline" />
                <select
                  value={activeTime}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="rounded-xl border border-black/[0.08] bg-white px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none transition-colors hover:border-[#6a0000]/30 focus:border-[#6a0000] dark:border-white/[0.08] dark:bg-card cursor-pointer"
                  dir="rtl"
                  aria-label="تصفية حسب التاريخ"
                >
                  {timeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-background text-foreground">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground opacity-70 hidden sm:inline" />
                <select
                  value={activeSort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="rounded-xl border border-black/[0.08] bg-white px-3 py-1.5 text-xs font-semibold text-foreground outline-none transition-colors hover:border-[#6a0000]/30 focus:border-[#6a0000] dark:border-white/[0.08] dark:bg-card cursor-pointer"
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

            {/* View Mode Toggle Buttons (Grid / List / Compact) */}
            <div className="flex items-center gap-1 rounded-xl border border-black/[0.08] bg-white p-1 dark:border-white/[0.08] dark:bg-card shadow-2xs mr-auto">
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-lg text-xs transition-all cursor-pointer',
                  viewMode === 'grid'
                    ? 'bg-[#6a0000] text-white shadow-2xs dark:bg-red-500'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                )}
                title="عرض شبكة بطاقات (Grid)"
                aria-label="عرض شبكة بطاقات"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setView('list')}
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-lg text-xs transition-all cursor-pointer',
                  viewMode === 'list'
                    ? 'bg-[#6a0000] text-white shadow-2xs dark:bg-red-500'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                )}
                title="عرض قائمة مفصلة (Detailed List)"
                aria-label="عرض قائمة مفصلة"
              >
                <ListIcon className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setView('compact')}
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-lg text-xs transition-all cursor-pointer',
                  viewMode === 'compact'
                    ? 'bg-[#6a0000] text-white shadow-2xs dark:bg-red-500'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                )}
                title="عرض قائمة مدمجة (Compact Rows)"
                aria-label="عرض قائمة مدمجة"
              >
                <AlignJustify className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Category facets from current search result set: responsive wrapped cloud */}
          {dynamicFacets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06]">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground shrink-0 select-none py-1 pl-1">
                <Layers className="w-3.5 h-3.5 opacity-70" />
                <span>التصنيفات:</span>
              </span>

              {/* All / Clear filter pill */}
              <button
                type="button"
                onClick={() => handleCategoryClick('')}
                className={cn(
                  'inline-flex items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-150 shadow-2xs shrink-0 cursor-pointer select-none active:scale-[0.98]',
                  !activeCategory
                    ? 'bg-[#6a0000] text-white shadow-xs dark:bg-red-500 font-bold'
                    : 'border border-black/[0.08] bg-white text-muted-foreground hover:border-[#6a0000]/30 hover:text-foreground hover:bg-black/[0.02] dark:border-white/[0.08] dark:bg-card dark:hover:border-red-400/30 dark:hover:text-foreground',
                )}
                aria-pressed={!activeCategory}
              >
                الكل
              </button>

              {/* Visible category pills */}
              {visibleCategories.map((cat) => {
                const isSelected = activeCategory === cat.categoryID
                return (
                  <button
                    key={cat.categoryID}
                    type="button"
                    onClick={() => handleCategoryClick(cat.categoryID)}
                    className={cn(
                      'group inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs transition-all duration-150 shadow-2xs shrink-0 cursor-pointer select-none active:scale-[0.98]',
                      isSelected
                        ? 'bg-[#6a0000] text-white shadow-xs dark:bg-red-500 font-bold'
                        : 'border border-black/[0.08] bg-white font-medium text-muted-foreground hover:border-[#6a0000]/30 hover:text-foreground hover:bg-black/[0.02] dark:border-white/[0.08] dark:bg-card dark:hover:border-red-400/30 dark:hover:text-foreground',
                    )}
                    aria-pressed={isSelected}
                    title={isSelected ? 'انقر لإلغاء تصفية هذا القسم' : `تصفية حسب: ${cat.title}`}
                  >
                    <span>{cat.title}</span>
                    {cat.count != null && cat.count > 0 && (
                      <span
                        className={cn(
                          'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none',
                          isSelected
                            ? 'bg-white/25 text-white'
                            : 'bg-black/[0.06] dark:bg-white/[0.1] text-muted-foreground',
                        )}
                      >
                        {cat.count}
                      </span>
                    )}
                    {isSelected && (
                      <X className="w-3 h-3 text-white/80 group-hover:text-white transition-opacity" />
                    )}
                  </button>
                )
              })}

              {/* Progressive disclosure toggle button if many categories exist */}
              {dynamicFacets.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-xl border border-dashed border-black/20 bg-black/[0.02] px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:border-[#6a0000]/40 hover:text-[#6a0000] dark:border-white/20 dark:bg-white/[0.02] dark:hover:border-red-400/40 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
                  aria-expanded={showAllCategories}
                  title={showAllCategories ? 'عرض أقل' : 'عرض باقي الأقسام والتصنيفات'}
                >
                  {showAllCategories ? (
                    <>
                      <span>عرض أقل</span>
                      <ChevronUp className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      <span>+{dynamicFacets.length - visibleCategories.length} أخرى</span>
                      <ChevronDown className="w-3 h-3" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Active Filters Bar / Results Count */}
        <div className="flex items-center justify-between px-2 pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 flex-wrap">
            <span>
              عرض <strong>{displayedResults.length}</strong> من إجمالي{' '}
              <strong className="text-foreground">{computedTotalDocs}</strong> نتيجة
            </span>
            {activeType !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#6a0000]/10 px-2 py-0.5 text-[#6a0000] dark:bg-red-400/15 dark:text-red-300 font-semibold text-[11px]">
                <span>{TYPE_CHIP_LABELS[activeType] || activeType}</span>
                <button
                  type="button"
                  onClick={() => handleTypeClick('all')}
                  className="hover:opacity-75 cursor-pointer"
                  aria-label="إلغاء التصفية"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {activeCategory && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#6a0000]/10 px-2 py-0.5 text-[#6a0000] dark:bg-red-400/15 dark:text-red-300 font-semibold text-[11px]">
                <span>{selectedCategoryTitle || 'تصنيف'}</span>
                <button
                  type="button"
                  onClick={() => handleCategoryClick('')}
                  className="hover:opacity-75 cursor-pointer"
                  aria-label="إلغاء تصفية التصنيف"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {activeTime !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-semibold text-[11px]">
                <span>{timeOptions.find((t) => t.value === activeTime)?.label}</span>
                <button
                  type="button"
                  onClick={() => handleTimeChange('all')}
                  className="hover:opacity-75 cursor-pointer"
                  aria-label="إلغاء تصفية التاريخ"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px]">
            <span>نمط العرض:</span>
            <strong className="text-foreground">
              {viewMode === 'grid' ? 'شبكة' : viewMode === 'list' ? 'قائمة مفصلة' : 'مدمجة'}
            </strong>
          </div>
        </div>
      </div>

      {/* Dynamic Results Rendering with Highlights & Layout Modes */}
      {displayedResults.length > 0 ? (
        <div className="w-full max-w-5xl mx-auto">
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
              {displayedResults.map((result) => (
                <SearchResultCard
                  key={result.id}
                  result={result}
                  query={query}
                  variant="grid"
                />
              ))}
            </div>
          )}

          {viewMode === 'list' && (
            <div className="flex flex-col gap-4 animate-in fade-in duration-200">
              {displayedResults.map((result) => (
                <SearchResultCard
                  key={result.id}
                  result={result}
                  query={query}
                  variant="list"
                />
              ))}
            </div>
          )}

          {viewMode === 'compact' && (
            <div className="flex flex-col gap-2 rounded-2xl border border-black/10 bg-card p-2 sm:p-3 dark:border-white/10 divide-y divide-border/30 animate-in fade-in duration-200">
              {displayedResults.map((result) => (
                <SearchResultCard
                  key={result.id}
                  result={result}
                  query={query}
                  variant="compact"
                />
              ))}
            </div>
          )}

          {/* Numbered Pagination Controls */}
          {computedTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-14">
              {canGoPrev ? (
                <button
                  type="button"
                  onClick={() => handlePageChange(activePage - 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:border-[#6a0000]/40 hover:bg-muted shadow-2xs cursor-pointer active:scale-[0.98]"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>الصفحة السابقة</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/40 bg-muted/40 px-4 py-2.5 text-sm font-semibold text-muted-foreground opacity-50 cursor-not-allowed">
                  <ChevronRight className="w-4 h-4" />
                  <span>الصفحة السابقة</span>
                </span>
              )}

              <span className="text-xs sm:text-sm font-medium text-muted-foreground px-3 tabular-nums">
                صفحة <strong className="text-foreground">{activePage}</strong> من{' '}
                <strong className="text-foreground">{computedTotalPages}</strong>
              </span>

              {canGoNext ? (
                <button
                  type="button"
                  onClick={() => handlePageChange(activePage + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-all hover:border-[#6a0000]/40 hover:bg-muted shadow-2xs cursor-pointer active:scale-[0.98]"
                >
                  <span>الصفحة التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-border/40 bg-muted/40 px-4 py-2.5 text-sm font-semibold text-muted-foreground opacity-50 cursor-not-allowed">
                  <span>الصفحة التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </span>
              )}
            </div>
          )}
        </div>
      ) : query ? (
        <div className="w-full max-w-md mx-auto text-center py-16">
          <div className="w-20 h-20 rounded-3xl bg-[#6a0000]/[0.06] dark:bg-red-400/10 grid place-items-center mx-auto mb-4 text-[#6a0000] dark:text-red-400">
            <SearchIcon className="w-9 h-9 opacity-70" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">لا توجد نتائج مطابقة</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-6">
            لم نتمكن من العثور على أي مادة تطابق كلمات البحث المحددة في هذا القسم. جرب استخدام مصطلحات أخرى أو إلغاء قيود التصفية.
          </p>
          <button
            type="button"
            onClick={() => {
              handleCategoryClick('')
              handleTypeClick('all')
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6a0000] px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[#800000] dark:bg-red-500 dark:hover:bg-red-600 cursor-pointer"
          >
            <span>إعادة ضبط كافة الفلاتر</span>
          </button>
        </div>
      ) : (
        <div className="w-full max-w-md mx-auto text-center py-16">
          <div className="w-20 h-20 rounded-3xl bg-[#6a0000]/[0.06] dark:bg-red-400/10 grid place-items-center mx-auto mb-4 text-[#6a0000] dark:text-red-400">
            <SearchIcon className="w-9 h-9 opacity-70" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">ابدأ بالبحث الآن</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-6">
            استخدم شريط البحث بالأعلى للوصول إلى كامل الأرشيف والبيانات والمقالات والمكتبة.
          </p>
        </div>
      )}
    </div>
  )
}
