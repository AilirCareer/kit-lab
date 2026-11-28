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
import { cn } from '@/core/utilities/ui'

export type VideoSortOption = 'newest' | 'oldest' | 'duration-desc' | 'duration-asc'

const SORT_OPTIONS: { value: VideoSortOption; label: string }[] = [
  { value: 'newest', label: 'الأحدث نشراً' },
  { value: 'oldest', label: 'الأقدم نشراً' },
  { value: 'duration-desc', label: 'الأطول مدة' },
  { value: 'duration-asc', label: 'الأقصر مدة' },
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

  const selectedSeriesTitle = useMemo(() => {
    if (selectedSeries === 'all') return 'كل السلاسل'
    return availableSeries.find((s) => String(s.id) === selectedSeries)?.title || 'كل السلاسل'
  }, [selectedSeries, availableSeries])

  const selectedYearLabel = selectedYear === 'all' ? 'كل السنوات' : `عام ${selectedYear} م`
  const selectedSortLabel =
    SORT_OPTIONS.find((s) => s.value === sortBy)?.label || 'الأحدث نشراً'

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

  return (
    <div className={cn('space-y-3.5', className)} dir="rtl">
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
              placeholder="ابحث بالعنوان، الكلمات المفتاحية، أو الموضوع..."
              className="min-h-[44px] w-full rounded-xl border border-border/80 bg-card py-2.5 pe-11 ps-10 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute end-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="مسح البحث"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mobile "تصفية وترتيب" Sheet Trigger */}
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className={cn(
              'relative inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-colors sm:hidden',
              secondaryFilterCount > 0
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border/80 bg-card text-foreground hover:bg-muted',
            )}
            aria-label="تصفية وترتيب"
            aria-expanded={mobileSheetOpen}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>تصفية</span>
            {secondaryFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#6a0000] px-1.5 font-mono text-[10px] font-bold tabular-nums text-white">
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
                  selectedSeries !== 'all'
                    ? 'border-primary/45 bg-primary/10 text-primary'
                    : 'border-border/80 bg-card text-foreground hover:border-primary/40',
                )}
              >
                <Layers className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span className="truncate">{selectedSeriesTitle}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150',
                    openMenu === 'series' && 'rotate-180',
                  )}
                />
              </button>

              {openMenu === 'series' && (
                <div
                  role="listbox"
                  aria-label="تصفية حسب السلسلة"
                  className="custom-scrollbar absolute end-0 top-full z-30 mt-2 max-h-72 w-64 overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 shadow-xl"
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
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-right text-xs font-medium transition-colors',
                      selectedSeries === 'all'
                        ? 'bg-primary/10 font-bold text-primary'
                        : 'text-foreground hover:bg-muted',
                    )}
                  >
                    <span>كل السلاسل</span>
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
                          'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-right text-xs font-medium transition-colors',
                          isSelected
                            ? 'bg-primary/10 font-bold text-primary'
                            : 'text-foreground hover:bg-muted',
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

          {/* Gregorian (Miladi) Year Popover */}
          {availableYears.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((prev) => (prev === 'year' ? null : 'year'))}
                aria-expanded={openMenu === 'year'}
                aria-haspopup="listbox"
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                  selectedYear !== 'all'
                    ? 'border-primary/45 bg-primary/10 text-primary'
                    : 'border-border/80 bg-card text-foreground hover:border-primary/40',
                )}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span className="tabular-nums">{selectedYearLabel}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150',
                    openMenu === 'year' && 'rotate-180',
                  )}
                />
              </button>

              {openMenu === 'year' && (
                <div
                  role="listbox"
                  aria-label="تصفية حسب السنة الميلادية"
                  className="custom-scrollbar absolute end-0 top-full z-30 mt-2 max-h-72 w-48 overflow-y-auto rounded-2xl border border-border bg-popover p-1.5 shadow-xl"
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
                      'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right text-xs font-medium transition-colors',
                      selectedYear === 'all'
                        ? 'bg-primary/10 font-bold text-primary'
                        : 'text-foreground hover:bg-muted',
                    )}
                  >
                    <span>كل السنوات</span>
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
                          'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right text-xs font-medium tabular-nums transition-colors',
                          isSelected
                            ? 'bg-primary/10 font-bold text-primary'
                            : 'text-foreground hover:bg-muted',
                        )}
                      >
                        <span>عام {yr} م</span>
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
                sortBy !== 'newest'
                  ? 'border-primary/45 bg-primary/10 text-primary'
                  : 'border-border/80 bg-card text-foreground hover:border-primary/40',
              )}
            >
              <ArrowUpDown className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>{selectedSortLabel}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150',
                  openMenu === 'sort' && 'rotate-180',
                )}
              />
            </button>

            {openMenu === 'sort' && (
              <div
                role="listbox"
                aria-label="ترتيب النتائج"
                className="absolute end-0 top-full z-30 mt-2 w-48 rounded-2xl border border-border bg-popover p-1.5 shadow-xl"
              >
                {SORT_OPTIONS.map((opt) => {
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
                        'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right text-xs font-medium transition-colors',
                        isSelected
                          ? 'bg-primary/10 font-bold text-primary'
                          : 'text-foreground hover:bg-muted',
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border/80 bg-muted/50 px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="إعادة ضبط المرشحات"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Occasion / Category Chips Rail */}
      {sortedOccasions.length > 0 && (
        <div
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="التصنيفات والمناسبات السريعة"
        >
          <button
            type="button"
            onClick={() => onOccasionChange('all')}
            aria-pressed={selectedOccasion === 'all'}
            className={cn(
              'inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
              selectedOccasion === 'all'
                ? 'border-[#6a0000] bg-[#6a0000] text-white'
                : 'border-border/80 bg-card text-foreground hover:border-primary/40 hover:text-primary',
            )}
          >
            <span>الكل</span>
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
                  'inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  isSelected
                    ? 'border-[#6a0000] bg-[#6a0000] text-white'
                    : 'border-border/80 bg-card text-foreground hover:border-primary/40 hover:text-primary',
                )}
              >
                <span>{occ.label}</span>
                {typeof occ.count === 'number' && occ.count > 0 && (
                  <span
                    className={cn(
                      'font-mono text-[10px] tabular-nums',
                      isSelected ? 'text-white/80' : 'text-muted-foreground',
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
          <span>مادة مرئية</span>
          {isFiltered && <span className="font-medium text-primary">(مرشحة)</span>}
        </div>

        {isFiltered && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedOccasion !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <span>
                  {OCCASIONS_OPTIONS.find((o) => o.value === selectedOccasion)?.label ||
                    selectedOccasion}
                </span>
                <button
                  type="button"
                  onClick={() => onOccasionChange('all')}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                  aria-label="إلغاء تصفية التصنيف"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {selectedSeries !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <span className="max-w-[180px] truncate">{selectedSeriesTitle}</span>
                <button
                  type="button"
                  onClick={() => onSeriesChange('all')}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                  aria-label="إلغاء تصفية السلسلة"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {selectedYear !== 'all' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <span className="tabular-nums">عام {selectedYear} م</span>
                <button
                  type="button"
                  onClick={() => onYearChange('all')}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                  aria-label="إلغاء تصفية السنة"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {searchQuery.trim() && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <span>&ldquo;{searchQuery}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="rounded-full p-0.5 hover:bg-primary/20"
                  aria-label="مسح كلمة البحث"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="ms-1 text-[11px] font-semibold text-muted-foreground underline underline-offset-4 transition-colors hover:text-primary"
              >
                مسح الكل
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet for Secondary Filters & Sort */}
      {mobileSheetOpen && (
        <div className="sm:hidden" role="dialog" aria-modal="true" aria-label="تصفية وترتيب المرئيات">
          <div
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-2xs"
            onClick={() => setMobileSheetOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-border bg-popover p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />

            <div className="mb-4 flex items-center justify-between border-b border-border/70 pb-3">
              <h3 className="text-sm font-bold text-foreground">تصفية وترتيب النتائج</h3>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Sort Options */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground">ترتيب النتائج</p>
                <div className="grid grid-cols-2 gap-2">
                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = sortBy === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onSortChange(opt.value)}
                        className={cn(
                          'flex min-h-[42px] items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                          isSelected
                            ? 'border-[#6a0000] bg-[#6a0000] text-white'
                            : 'border-border/80 bg-card text-foreground hover:bg-muted',
                        )}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Miladi Years */}
              {availableYears.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-muted-foreground">السنة الميلادية</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onYearChange('all')}
                      className={cn(
                        'min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        selectedYear === 'all'
                          ? 'border-[#6a0000] bg-[#6a0000] text-white'
                          : 'border-border/80 bg-card text-foreground',
                      )}
                    >
                      كل السنوات
                    </button>
                    {availableYears.map((yr) => {
                      const isSelected = selectedYear === String(yr)
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => onYearChange(String(yr))}
                          className={cn(
                            'min-h-[38px] rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors',
                            isSelected
                              ? 'border-[#6a0000] bg-[#6a0000] text-white'
                              : 'border-border/80 bg-card text-foreground',
                          )}
                        >
                          {yr} م
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Series */}
              {availableSeries.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-muted-foreground">السلسلة</p>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-border/70 p-2">
                    <button
                      type="button"
                      onClick={() => onSeriesChange('all')}
                      className={cn(
                        'flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-right text-xs font-semibold transition-colors',
                        selectedSeries === 'all'
                          ? 'bg-primary/10 text-primary'
                          : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <span>كل السلاسل</span>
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
                            'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-right text-xs font-semibold transition-colors',
                            isSelected
                              ? 'bg-primary/10 text-primary'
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
            <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4">
              {isFiltered && onReset && (
                <button
                  type="button"
                  onClick={() => {
                    onReset()
                    setMobileSheetOpen(false)
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border px-4 text-xs font-bold text-foreground hover:bg-muted"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>إعادة ضبط</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[44px] flex-1 rounded-xl bg-[#6a0000] px-4 text-xs font-bold text-white transition-colors hover:bg-[#820000]"
              >
                عرض النتائج ({totalResults})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
