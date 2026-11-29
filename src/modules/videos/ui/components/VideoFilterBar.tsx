'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Search,
  X,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown,
  RotateCcw,
  Check,
  Layers,
  Calendar,
} from 'lucide-react'
import { OCCASIONS_OPTIONS } from '@/modules/videos/Collections/Videos/constants'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

export type VideoSortOption = 'newest' | 'oldest' | 'duration-desc' | 'duration-asc'

const getSortOptions = (): { value: VideoSortOption; label: string }[] => [
  { value: 'newest', label: tLabel('Newest', 'الأحدث نشراً') },
  { value: 'oldest', label: tLabel('Oldest', 'الأقدم نشراً') },
  { value: 'duration-desc', label: tLabel('Longest duration', 'الأطول مدة') },
  { value: 'duration-asc', label: tLabel('Shortest duration', 'الأقصر مدة') },
]

interface VideoFilterBarProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  selectedOccasion: string
  onOccasionChange: (occasion: string) => void
  selectedSeries: string
  onSeriesChange: (seriesId: string) => void
  selectedYear: string
  onYearChange: (year: string) => void
  sortBy: VideoSortOption
  onSortChange: (sort: VideoSortOption) => void
  availableSeries?: { id: number; title: string }[]
  availableYears?: number[]
  availableOccasions?: { value: string; label: string; count?: number }[]
  totalResults: number
  onReset?: () => void
  className?: string
}

type DesktopMenuKey = 'series' | 'year' | 'sort' | null

export const VideoFilterBar: React.FC<VideoFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedOccasion,
  onOccasionChange,
  selectedSeries,
  onSeriesChange,
  selectedYear,
  onYearChange,
  sortBy,
  onSortChange,
  availableSeries = [],
  availableYears = [],
  availableOccasions,
  totalResults,
  onReset,
  className,
}) => {
  const [openMenu, setOpenMenu] = useState<DesktopMenuKey>(null)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const desktopMenusRef = useRef<HTMLDivElement | null>(null)
  const sortOptions = useMemo(() => getSortOptions(), [])

  const isFiltered =
    Boolean(searchQuery.trim()) ||
    selectedOccasion !== 'all' ||
    selectedSeries !== 'all' ||
    selectedYear !== 'all' ||
    sortBy !== 'newest'

  const secondaryFilterCount =
    (selectedSeries !== 'all' ? 1 : 0) +
    (selectedYear !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0)

  const sortedOccasions = useMemo(() => {
    const list = availableOccasions || OCCASIONS_OPTIONS.map((o) => ({ ...o, count: undefined }))
    return [...list].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))
  }, [availableOccasions])

  const allSeriesLabel = tLabel('All series', 'كل السلاسل')
  const selectedSeriesTitle = useMemo(() => {
    if (selectedSeries === 'all') return allSeriesLabel
    return availableSeries.find((s) => String(s.id) === selectedSeries)?.title || allSeriesLabel
  }, [selectedSeries, availableSeries, allSeriesLabel])

  const selectedYearLabel =
    selectedYear === 'all'
      ? tLabel('All years', 'كل السنوات')
      : tLabel(`${selectedYear}`, `عام ${selectedYear} م`)
  const selectedSortLabel =
    sortOptions.find((s) => s.value === sortBy)?.label || sortOptions[0]!.label

  // Close desktop popovers on outside pointer or Escape
  useEffect(() => {
    if (!openMenu) return

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (desktopMenusRef.current && !desktopMenusRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openMenu])

  // Lock body scroll & listen for Escape when mobile bottom sheet is open
  useEffect(() => {
    if (!mobileSheetOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileSheetOpen])

  const focusRingClass =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <div className={cn('space-y-3.5', className)}>
      {/* Top Row: Search Input + Desktop Popover Controls / Mobile Filter Trigger */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2">
          {/* Search Field */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={tLabel(
                'Search by title, tags, or topic...',
                'ابحث بالعنوان، الكلمات المفتاحية، أو الموضوع...',
              )}
              aria-label={tLabel('Search videos', 'البحث في المرئيات')}
              className={cn(
                'min-h-[44px] w-full rounded-xl border border-border bg-card py-2.5 pe-12 ps-10 text-sm text-card-foreground placeholder:text-muted-foreground transition-colors focus:border-ring',
                focusRingClass,
              )}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className={cn(
                  'absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  focusRingClass,
                )}
                aria-label={tLabel('Clear search', 'مسح البحث')}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mobile Filter & Sort Sheet Trigger */}
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className={cn(
              'relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors sm:hidden',
              focusRingClass,
              secondaryFilterCount > 0
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted',
            )}
            aria-label={tLabel('Filter and sort', 'تصفية وترتيب')}
            aria-expanded={mobileSheetOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{tLabel('Filter', 'تصفية')}</span>
            {secondaryFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[10px] font-bold tabular-nums text-primary-foreground">
                {secondaryFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Desktop Custom Popover Dropdowns */}
        <div
          ref={desktopMenusRef}
          className="hidden sm:flex sm:flex-wrap sm:items-center sm:gap-2"
        >
          {/* Series Popover */}
          {availableSeries.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((prev) => (prev === 'series' ? null : 'series'))}
                aria-expanded={openMenu === 'series'}
                aria-haspopup="listbox"
                className={cn(
                  'inline-flex min-h-[44px] max-w-[220px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                  focusRingClass,
                  selectedSeries !== 'all'
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-card text-card-foreground hover:bg-accent',
                )}
              >
                <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{selectedSeriesTitle}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
                    openMenu === 'series' && 'rotate-180',
                  )}
                />
              </button>

              {openMenu === 'series' && (
                <div
                  role="listbox"
                  aria-label={tLabel('Filter by series', 'تصفية حسب السلسلة')}
                  className="custom-scrollbar absolute end-0 top-full z-30 mt-2 max-h-72 w-64 overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedSeries === 'all'}
                    onClick={() => {
                      onSeriesChange('all')
                      setOpenMenu(null)
                    }}
                    className={cn(
                      'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-medium transition-colors',
                      focusRingClass,
                      selectedSeries === 'all'
                        ? 'bg-accent font-semibold text-accent-foreground'
                        : 'text-popover-foreground hover:bg-muted',
                    )}
                  >
                    <span>{allSeriesLabel}</span>
                    {selectedSeries === 'all' && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                  {availableSeries.map((s) => {
                    const isSelected = selectedSeries === String(s.id)
                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSeriesChange(String(s.id))
                          setOpenMenu(null)
                        }}
                        className={cn(
                          'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-medium transition-colors',
                          focusRingClass,
                          isSelected
                            ? 'bg-accent font-semibold text-accent-foreground'
                            : 'text-popover-foreground hover:bg-muted',
                        )}
                      >
                        <span className="line-clamp-2">{s.title}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Year Popover */}
          {availableYears.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((prev) => (prev === 'year' ? null : 'year'))}
                aria-expanded={openMenu === 'year'}
                aria-haspopup="listbox"
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                  focusRingClass,
                  selectedYear !== 'all'
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-card text-card-foreground hover:bg-accent',
                )}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="tabular-nums">{selectedYearLabel}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
                    openMenu === 'year' && 'rotate-180',
                  )}
                />
              </button>

              {openMenu === 'year' && (
                <div
                  role="listbox"
                  aria-label={tLabel('Filter by year', 'تصفية حسب السنة الميلادية')}
                  className="custom-scrollbar absolute end-0 top-full z-30 mt-2 max-h-72 w-48 overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedYear === 'all'}
                    onClick={() => {
                      onYearChange('all')
                      setOpenMenu(null)
                    }}
                    className={cn(
                      'flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-medium transition-colors',
                      focusRingClass,
                      selectedYear === 'all'
                        ? 'bg-accent font-semibold text-accent-foreground'
                        : 'text-popover-foreground hover:bg-muted',
                    )}
                  >
                    <span>{tLabel('All years', 'كل السنوات')}</span>
                    {selectedYear === 'all' && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                  {availableYears.map((yr) => {
                    const isSelected = selectedYear === String(yr)
                    return (
                      <button
                        key={yr}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onYearChange(String(yr))
                          setOpenMenu(null)
                        }}
                        className={cn(
                          'flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-medium tabular-nums transition-colors',
                          focusRingClass,
                          isSelected
                            ? 'bg-accent font-semibold text-accent-foreground'
                            : 'text-popover-foreground hover:bg-muted',
                        )}
                      >
                        <span>{tLabel(`${yr}`, `عام ${yr} م`)}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sort Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))}
              aria-expanded={openMenu === 'sort'}
              aria-haspopup="listbox"
              className={cn(
                'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                focusRingClass,
                sortBy !== 'newest'
                  ? 'border-primary bg-accent text-accent-foreground'
                  : 'border-border bg-card text-card-foreground hover:bg-accent',
              )}
            >
              <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span>{selectedSortLabel}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
                  openMenu === 'sort' && 'rotate-180',
                )}
              />
            </button>

            {openMenu === 'sort' && (
              <div
                role="listbox"
                aria-label={tLabel('Sort results', 'ترتيب النتائج')}
                className="absolute end-0 top-full z-30 mt-2 w-48 rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
              >
                {sortOptions.map((opt) => {
                  const isSelected = sortBy === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSortChange(opt.value)
                        setOpenMenu(null)
                      }}
                      className={cn(
                        'flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-medium transition-colors',
                        focusRingClass,
                        isSelected
                          ? 'bg-accent font-semibold text-accent-foreground'
                          : 'text-popover-foreground hover:bg-muted',
                      )}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Desktop Reset Button */}
          {isFiltered && onReset && (
            <button
              type="button"
              onClick={onReset}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                focusRingClass,
              )}
              title={tLabel('Reset filters', 'إعادة ضبط المرشحات')}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{tLabel('Reset', 'إعادة ضبط')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Occasion / Category Chips Rail */}
      {sortedOccasions.length > 0 && (
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label={tLabel('Quick categories', 'التصنيفات والمناسبات السريعة')}
        >
          <button
            type="button"
            onClick={() => onOccasionChange('all')}
            aria-pressed={selectedOccasion === 'all'}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
              focusRingClass,
              selectedOccasion === 'all'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            <span>{tLabel('All', 'الكل')}</span>
          </button>

          {sortedOccasions.map((occ) => {
            const isSelected = selectedOccasion === occ.value
            return (
              <button
                key={occ.value}
                type="button"
                onClick={() => onOccasionChange(isSelected ? 'all' : occ.value)}
                aria-pressed={isSelected}
                className={cn(
                  'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors',
                  focusRingClass,
                  isSelected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-card-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                <span>{occ.label}</span>
                {typeof occ.count === 'number' && occ.count > 0 && (
                  <span
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground',
                    )}
                  >
                    {occ.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Active Filter Badges & Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold tabular-nums text-foreground">
            {totalResults}
          </span>
          <span>{tLabel('videos', 'مادة مرئية')}</span>
          {isFiltered && (
            <span className="font-medium text-foreground">
              {tLabel('(filtered)', '(مرشحة)')}
            </span>
          )}
        </div>

        {isFiltered && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedOccasion !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground">
                <span>
                  {OCCASIONS_OPTIONS.find((o) => o.value === selectedOccasion)?.label ||
                    selectedOccasion}
                </span>
                <button
                  type="button"
                  onClick={() => onOccasionChange('all')}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    focusRingClass,
                  )}
                  aria-label={tLabel('Clear category filter', 'إلغاء تصفية التصنيف')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {selectedSeries !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground">
                <span className="max-w-[180px] truncate">{selectedSeriesTitle}</span>
                <button
                  type="button"
                  onClick={() => onSeriesChange('all')}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    focusRingClass,
                  )}
                  aria-label={tLabel('Clear series filter', 'إلغاء تصفية السلسلة')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {selectedYear !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground">
                <span className="tabular-nums">
                  {tLabel(selectedYear, `عام ${selectedYear} م`)}
                </span>
                <button
                  type="button"
                  onClick={() => onYearChange('all')}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    focusRingClass,
                  )}
                  aria-label={tLabel('Clear year filter', 'إلغاء تصفية السنة')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {searchQuery.trim() && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground">
                <span>&ldquo;{searchQuery}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className={cn(
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    focusRingClass,
                  )}
                  aria-label={tLabel('Clear search term', 'مسح كلمة البحث')}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className={cn(
                  'ms-1 min-h-[40px] rounded-md px-2 text-[11px] font-semibold text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground',
                  focusRingClass,
                )}
              >
                {tLabel('Clear all', 'مسح الكل')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet for Secondary Filters & Sort */}
      {mobileSheetOpen && (
        <div
          className="sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={tLabel('Filter and sort videos', 'تصفية وترتيب المرئيات')}
        >
          <div
            className="fixed inset-0 z-40 bg-black/55"
            onClick={() => setMobileSheetOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-border bg-popover p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-popover-foreground shadow-md">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">
                {tLabel('Filter & Sort', 'تصفية وترتيب النتائج')}
              </h3>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground',
                  focusRingClass,
                )}
                aria-label={tLabel('Close', 'إغلاق')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Sort Options */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground">
                  {tLabel('Sort by', 'ترتيب النتائج')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {sortOptions.map((opt) => {
                    const isSelected = sortBy === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onSortChange(opt.value)}
                        className={cn(
                          'flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                          focusRingClass,
                          isSelected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-card-foreground hover:bg-muted',
                        )}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Years */}
              {availableYears.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-muted-foreground">
                    {tLabel('Year', 'السنة الميلادية')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onYearChange('all')}
                      className={cn(
                        'min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        focusRingClass,
                        selectedYear === 'all'
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-card-foreground hover:bg-muted',
                      )}
                    >
                      {tLabel('All years', 'كل السنوات')}
                    </button>
                    {availableYears.map((yr) => {
                      const isSelected = selectedYear === String(yr)
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => onYearChange(String(yr))}
                          className={cn(
                            'min-h-[40px] rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors',
                            focusRingClass,
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-card text-card-foreground hover:bg-muted',
                          )}
                        >
                          {tLabel(`${yr}`, `${yr} م`)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Series */}
              {availableSeries.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-muted-foreground">
                    {tLabel('Series', 'السلسلة')}
                  </p>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-border p-2">
                    <button
                      type="button"
                      onClick={() => onSeriesChange('all')}
                      className={cn(
                        'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-start text-xs font-semibold transition-colors',
                        focusRingClass,
                        selectedSeries === 'all'
                          ? 'bg-accent text-accent-foreground'
                          : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <span>{allSeriesLabel}</span>
                      {selectedSeries === 'all' && <Check className="h-3.5 w-3.5" />}
                    </button>
                    {availableSeries.map((s) => {
                      const isSelected = selectedSeries === String(s.id)
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onSeriesChange(String(s.id))}
                          className={cn(
                            'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs font-semibold transition-colors',
                            focusRingClass,
                            isSelected
                              ? 'bg-accent text-accent-foreground'
                              : 'text-foreground hover:bg-muted',
                          )}
                        >
                          <span className="line-clamp-1">{s.title}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sheet Footer */}
            <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
              {isFiltered && onReset && (
                <button
                  type="button"
                  onClick={() => {
                    onReset()
                    setMobileSheetOpen(false)
                  }}
                  className={cn(
                    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-bold text-card-foreground hover:bg-muted',
                    focusRingClass,
                  )}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{tLabel('Reset', 'إعادة ضبط')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className={cn(
                  'min-h-[44px] flex-1 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90',
                  focusRingClass,
                )}
              >
                {tLabel(`Show results (${totalResults})`, `عرض النتائج (${totalResults})`)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
