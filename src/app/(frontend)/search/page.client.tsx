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
import { tLabel } from '@/core/i18n'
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
  { value: 'all', label: tLabel('All', 'الكل') },
  { value: 'posts', label: tLabel('Posts', 'المقالات'), icon: FileText },
  { value: 'tweets', label: tLabel('Notes', 'التدوينات'), icon: MessageSquareQuote },
  { value: 'videos', label: tLabel('Videos', 'المرئيات'), icon: Film },
  { value: 'audio', label: tLabel('Audio', 'الصوتيات'), icon: Headphones },
  { value: 'galleries', label: tLabel('Galleries', 'التغطيات المصورة'), icon: Images },
  { value: 'books', label: tLabel('Books', 'الكتب'), icon: BookOpen },
  { value: 'pages', label: tLabel('Pages', 'الصفحات'), icon: ScrollText },
]

const TYPE_CHIP_LABELS: Record<string, string> = {
  posts: tLabel('Posts', 'المقالات'),
  tweets: tLabel('Notes', 'التدوينات'),
  videos: tLabel('Videos', 'المرئيات'),
  'video-series': tLabel('Series', 'السلاسل المرئية'),
  audio: tLabel('Audio', 'الصوتيات'),
  galleries: tLabel('Galleries', 'التغطيات المصورة'),
  books: tLabel('Books', 'الكتب'),
  pages: tLabel('Pages', 'الصفحات'),
}

const sortOptions = [
  { value: 'relevance', label: tLabel('Relevance', 'الأكثر صلة') },
  { value: 'newest', label: tLabel('Newest first', 'الأحدث تاريخاً') },
  { value: 'oldest', label: tLabel('Oldest first', 'الأقدم تاريخاً') },
]

const timeOptions = [
  { value: 'all', label: tLabel('All dates', 'كل التواريخ') },
  { value: 'week', label: tLabel('Past week', 'آخر أسبوع') },
  { value: 'month', label: tLabel('Past month', 'آخر شهر') },
  { value: 'year', label: tLabel('Past year', 'آخر سنة') },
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
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [searchInput, setSearchInput] = useState(query)
  const [isPending, startTransition] = useTransition()

  const [activeType, setActiveType] = useState(type)
  const [activeSort, setActiveSort] = useState(sort)
  const [activeTime, setActiveTime] = useState(time)
  const [activeCategory, setActiveCategory] = useState(category)
  const [activePage, setActivePage] = useState(currentPage)

  const resultsTopRef = useRef<HTMLDivElement>(null)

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
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title))
  }, [hasCandidates, allCandidates, availableCategories, activeType, activeTime])

  const visibleCategories = useMemo(() => {
    if (showAllCategories || dynamicFacets.length <= 8) {
      return dynamicFacets
    }
    const primary = dynamicFacets.slice(0, 7)
    if (activeCategory && !primary.some((c) => c.categoryID === activeCategory)) {
      const activeCat = dynamicFacets.find((c) => c.categoryID === activeCategory)
      if (activeCat) {
        return [...primary, activeCat]
      }
    }
    return primary
  }, [dynamicFacets, showAllCategories, activeCategory])

  const filteredCandidates = useMemo(() => {
    if (!hasCandidates || !allCandidates) {
      return results
    }

    let list = allCandidates

    if (activeType !== 'all') {
      list = list.filter((item) => matchesSearchTypeFilter(item.collectionType, activeType))
    }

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

    if (activeCategory) {
      list = list.filter((item) =>
        item.categories?.some((c) => String(c.categoryID) === activeCategory),
      )
    }

    const sorted = [...list]
    if (activeSort === 'relevance') {
      sorted.sort((a, b) => (b._relevanceScore || 0) - (a._relevanceScore || 0))
    } else if (activeSort === 'oldest') {
      sorted.sort((a, b) => {
        const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
        const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
        return dateA - dateB
      })
    } else {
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
      window.history.replaceState(null, '', `/search${qs ? `?${qs}` : ''}`)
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
      <div className="mx-auto mb-6 w-full max-w-3xl">
        <form onSubmit={handleSearchSubmit} className="relative w-full">
          <div className="relative flex w-full items-center rounded-xl border border-border bg-card p-1.5 transition-colors focus-within:border-foreground/40 sm:p-2">
            <div className="me-1 grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
              {isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <SearchIcon className="h-5 w-5" />
              )}
            </div>

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={tLabel('Search articles, videos, audio, galleries, books, and pages...', 'ابحث في المقالات والمرئيات والصوتيات والتغطيات والكتب والصفحات...')}
              className="w-full bg-transparent px-3 py-2 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-base"
              aria-label={tLabel('Search keywords', 'كلمات البحث')}
            />

            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="ms-1 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={tLabel('Clear search', 'مسح البحث')}
                aria-label={tLabel('Clear search', 'مسح البحث')}
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={openSearch}
              className="ms-1.5 hidden min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-muted px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
              title={tLabel('Quick search (Ctrl+K)', 'فتح البحث السريع (Ctrl+K)')}
            >
              <span>{tLabel('Quick', 'سريع')}</span>
              <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="ms-1.5 inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5 sm:text-sm"
            >
              <span>{tLabel('Search', 'بحث')}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="mx-auto mb-8 w-full max-w-5xl" ref={resultsTopRef}>
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:p-4">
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
                    'inline-flex min-h-[36px] shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <Clock className="hidden h-3.5 w-3.5 text-muted-foreground sm:inline" />
                <select
                  value={activeTime}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="min-h-[36px] cursor-pointer rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={tLabel('Filter by date', 'تصفية حسب التاريخ')}
                >
                  {timeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="hidden h-3.5 w-3.5 text-muted-foreground sm:inline" />
                <select
                  value={activeSort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="min-h-[36px] cursor-pointer rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

            <div className="ms-auto flex items-center gap-1 rounded-md border border-border bg-background p-1">
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'grid h-8 w-8 cursor-pointer place-items-center rounded text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  viewMode === 'grid'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
                title={tLabel('Grid view', 'عرض شبكة')}
                aria-label={tLabel('Grid view', 'عرض شبكة')}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setView('list')}
                className={cn(
                  'grid h-8 w-8 cursor-pointer place-items-center rounded text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  viewMode === 'list'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
                title={tLabel('List view', 'عرض قائمة')}
                aria-label={tLabel('List view', 'عرض قائمة')}
              >
                <ListIcon className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setView('compact')}
                className={cn(
                  'grid h-8 w-8 cursor-pointer place-items-center rounded text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  viewMode === 'compact'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
                title={tLabel('Compact view', 'عرض مدمج')}
                aria-label={tLabel('Compact view', 'عرض مدمج')}
              >
                <AlignJustify className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {dynamicFacets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5 sm:gap-2">
              <span className="inline-flex shrink-0 select-none items-center gap-1.5 py-1 pe-1 text-xs font-medium text-muted-foreground">
                <Layers className="h-3.5 w-3.5" />
                <span>{tLabel('Categories:', 'التصنيفات:')}</span>
              </span>

              <button
                type="button"
                onClick={() => handleCategoryClick('')}
                className={cn(
                  'inline-flex min-h-[32px] shrink-0 cursor-pointer select-none items-center rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  !activeCategory
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
                aria-pressed={!activeCategory}
              >
                {tLabel('All', 'الكل')}
              </button>

              {visibleCategories.map((cat) => {
                const isSelected = activeCategory === cat.categoryID
                return (
                  <button
                    key={cat.categoryID}
                    type="button"
                    onClick={() => handleCategoryClick(cat.categoryID)}
                    className={cn(
                      'group inline-flex min-h-[32px] shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                    aria-pressed={isSelected}
                  >
                    <span>{cat.title}</span>
                    {cat.count != null && cat.count > 0 && (
                      <span
                        className={cn(
                          'inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums leading-none',
                          isSelected
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {cat.count}
                      </span>
                    )}
                    {isSelected && <X className="h-3 w-3 opacity-80 group-hover:opacity-100" />}
                  </button>
                )
              })}

              {dynamicFacets.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((prev) => !prev)}
                  className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={showAllCategories}
                >
                  {showAllCategories ? (
                    <>
                      <span>{tLabel('Show less', 'عرض أقل')}</span>
                      <ChevronUp className="h-3 w-3" />
                    </>
                  ) : (
                    <>
                      <span>+{dynamicFacets.length - visibleCategories.length}</span>
                      <ChevronDown className="h-3 w-3" />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-1 pt-3 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              {tLabel('Showing', 'عرض')} <strong>{displayedResults.length}</strong>{' '}
              {tLabel('of', 'من')} <strong className="text-foreground">{computedTotalDocs}</strong>{' '}
              {tLabel('results', 'نتيجة')}
            </span>
            {activeType !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                <span>{TYPE_CHIP_LABELS[activeType] || activeType}</span>
                <button
                  type="button"
                  onClick={() => handleTypeClick('all')}
                  className="cursor-pointer hover:opacity-75"
                  aria-label={tLabel('Clear type filter', 'إلغاء التصفية')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {activeCategory && (
              <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                <span>{selectedCategoryTitle || tLabel('Category', 'تصنيف')}</span>
                <button
                  type="button"
                  onClick={() => handleCategoryClick('')}
                  className="cursor-pointer hover:opacity-75"
                  aria-label={tLabel('Clear category filter', 'إلغاء تصفية التصنيف')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {activeTime !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                <span>{timeOptions.find((t) => t.value === activeTime)?.label}</span>
                <button
                  type="button"
                  onClick={() => handleTimeChange('all')}
                  className="cursor-pointer hover:opacity-75"
                  aria-label={tLabel('Clear date filter', 'إلغاء تصفية التاريخ')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>

          <div className="hidden items-center gap-1 text-[11px] sm:flex">
            <span>{tLabel('View:', 'العرض:')}</span>
            <strong className="text-foreground">
              {viewMode === 'grid'
                ? tLabel('Grid', 'شبكة')
                : viewMode === 'list'
                  ? tLabel('List', 'قائمة')
                  : tLabel('Compact', 'مدمج')}
            </strong>
          </div>
        </div>
      </div>

      {displayedResults.length > 0 ? (
        <div className="mx-auto w-full max-w-5xl">
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
            <div className="flex flex-col gap-4">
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
            <div className="flex flex-col gap-2 divide-y divide-border rounded-xl border border-border bg-card p-2 sm:p-3">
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

          {computedTotalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-3">
              {canGoPrev ? (
                <button
                  type="button"
                  onClick={() => handlePageChange(activePage - 1)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                  <span>{tLabel('Previous', 'السابق')}</span>
                </button>
              ) : (
                <span className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1.5 rounded-md border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground opacity-50">
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                  <span>{tLabel('Previous', 'السابق')}</span>
                </span>
              )}

              <span className="px-3 text-xs font-medium tabular-nums text-muted-foreground sm:text-sm">
                {tLabel('Page', 'صفحة')} <strong className="text-foreground">{activePage}</strong>{' '}
                {tLabel('of', 'من')} <strong className="text-foreground">{computedTotalPages}</strong>
              </span>

              {canGoNext ? (
                <button
                  type="button"
                  onClick={() => handlePageChange(activePage + 1)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{tLabel('Next', 'التالي')}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              ) : (
                <span className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1.5 rounded-md border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground opacity-50">
                  <span>{tLabel('Next', 'التالي')}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </span>
              )}
            </div>
          )}
        </div>
      ) : query ? (
        <div className="mx-auto w-full max-w-md py-16 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
            <SearchIcon className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-xl font-semibold text-foreground">
            {tLabel('No matching results', 'لا توجد نتائج مطابقة')}
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
            {tLabel(
              'Nothing matched your current query and filters. Try different terms or reset your filters.',
              'لم نتمكن من العثور على أي مادة تطابق كلمات البحث المحددة. جرب مصطلحات أخرى أو أعد ضبط الفلاتر.',
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              handleCategoryClick('')
              handleTypeClick('all')
            }}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{tLabel('Reset all filters', 'إعادة ضبط الفلاتر')}</span>
          </button>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-md py-16 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
            <SearchIcon className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-xl font-semibold text-foreground">
            {tLabel('Start searching', 'ابدأ بالبحث الآن')}
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
            {tLabel(
              'Use the search bar above to find articles, videos, audio, books, and pages.',
              'استخدم شريط البحث بالأعلى للوصول إلى كامل المحتوى والمقالات والكتب.',
            )}
          </p>
        </div>
      )}
    </div>
  )
}
