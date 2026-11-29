'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, Images, Loader2, Plus, X } from 'lucide-react'
import { Media } from '@/components/Media'
import { PaginationControls } from '@/blocks/portal/PostsBlock/shared/PaginationControls'
import { isRtlLocale, tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'
import type { Post } from '@/payload-types'
import {
  filmstripAspectClass,
  filmstripCardWidthClass,
  filmstripLoadMoreClass,
  galleryGridAspectClass,
  galleryGridColumnsClass,
  galleryMasonryColumnsClass,
  normalizePostToGalleryItem,
} from './shared/helpers'
import type { GalleryOrientation, GalleryViewProps, NormalizedGalleryItem } from './shared/types'

const GalleryHeader: React.FC<{
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  count: number
}> = ({ showHeader, eyebrow, title, subtitle, count }) => {
  if (showHeader === false) return null
  if (!eyebrow && !title && !subtitle) return null

  return (
    <div className="mb-8 flex flex-col gap-5 sm:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-3">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-primary">
            <Images className="h-3.5 w-3.5" />
            <span>{eyebrow}</span>
          </div>
        )}
        {title && (
          <h2 className="text-3xl font-black leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">{subtitle}</p>
        )}
      </div>

      {count > 0 && (
        <span className="w-fit rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold tabular-nums text-muted-foreground">
          {tLabel(`${count} photos`, `${count} صورة`)}
        </span>
      )}
    </div>
  )
}

const GalleryCard: React.FC<{
  item: NormalizedGalleryItem
  onOpen: (item: NormalizedGalleryItem) => void
  variant: 'masonry' | 'photoGrid' | 'filmstrip'
  orientation?: GalleryOrientation | null
  className?: string
  size?: string
}> = ({ item, onOpen, variant, orientation, className, size = '33vw' }) => {
  const isMasonry = variant === 'masonry'

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={
        item.title
          ? tLabel(`View ${item.title}`, `عرض ${item.title}`)
          : tLabel('View image', 'عرض الصورة')
      }
      className={cn(
        'group relative block w-full overflow-hidden rounded-2xl border border-border bg-muted text-start transition-colors',
        'hover:border-foreground/30',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden',
          !isMasonry && galleryGridAspectClass(orientation),
        )}
      >
        <Media
          resource={item.image}
          fill={!isMasonry}
          size={size}
          imgClassName={cn(
            'object-cover transition-transform duration-700 ease-out group-hover:scale-105',
            isMasonry && 'h-auto w-full',
          )}
          className={isMasonry ? 'block w-full' : 'absolute inset-0 h-full w-full'}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-90" />

        <span className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <Expand className="h-4 w-4" />
        </span>

        {item.title && (
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug tracking-tight text-white sm:text-base">
              {item.title}
            </h3>
          </div>
        )}
      </div>
    </button>
  )
}

const FilmstripCard: React.FC<{
  item: NormalizedGalleryItem
  index: number
  orientation?: GalleryOrientation | null
  onOpen: (item: NormalizedGalleryItem) => void
}> = ({ item, index, orientation, onOpen }) => (
  <button
    type="button"
    data-film-card
    onClick={() => onOpen(item)}
    aria-label={
      item.title
        ? tLabel(`View ${item.title}`, `عرض ${item.title}`)
        : tLabel('View image', 'عرض الصورة')
    }
    className={cn(
      'group relative shrink-0 snap-center overflow-hidden rounded-2xl border border-border bg-muted text-start transition-colors',
      filmstripCardWidthClass(orientation),
      'hover:border-foreground/30',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    )}
  >
    <div className={cn('relative overflow-hidden', filmstripAspectClass(orientation))}>
      <Media
        resource={item.image}
        fill
        size="50vw"
        imgClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        className="absolute inset-0 h-full w-full"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />

      <span className="absolute start-4 top-4 rounded-full border border-white/20 bg-black/60 px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-white">
        {String(index + 1).padStart(2, '0')}
      </span>

      <span className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <Expand className="h-4 w-4" />
      </span>

      {item.title && (
        <div className="absolute inset-x-0 bottom-0 p-5">
          <h3 className="line-clamp-2 text-base font-bold leading-snug tracking-tight text-white sm:text-lg">
            {item.title}
          </h3>
        </div>
      )}
    </div>
  </button>
)

const FilmstripTrack: React.FC<{
  items: NormalizedGalleryItem[]
  orientation?: GalleryOrientation | null
  onOpen: (item: NormalizedGalleryItem) => void
  enablePagination?: boolean
  hasNext?: boolean
  isLoadingMore?: boolean
  remaining?: number
  onLoadMore?: () => void
}> = ({
  items,
  orientation,
  onOpen,
  enablePagination,
  hasNext,
  isLoadingMore,
  remaining = 0,
  onLoadMore,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)
  const [progress, setProgress] = useState(0)
  const [activeIndex, setActiveIndex] = useState(1)

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    const current = Math.abs(el.scrollLeft)
    setProgress(maxScroll > 1 ? Math.min(1, current / maxScroll) : 0)
    setCanPrev(current > 12)
    setCanNext(current < maxScroll - 12)

    const card = el.querySelector('[data-film-card]') as HTMLElement | null
    if (card) {
      const gap = 20
      const step = card.offsetWidth + gap
      setActiveIndex(Math.min(items.length, Math.round(current / step) + 1))
    }
  }, [items.length])

  const scrollByCard = useCallback((direction: 'prev' | 'next') => {
    const el = scrollerRef.current
    if (!el) return
    const card = el.querySelector('[data-film-card]') as HTMLElement | null
    const amount = card ? card.offsetWidth + 20 : 460
    const rtl = getComputedStyle(el).direction === 'rtl'
    let left = direction === 'next' ? amount : -amount
    if (rtl) left = -left
    el.scrollBy({ left, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return

    updateScrollState()
    el.addEventListener('scroll', updateScrollState, { passive: true })
    window.addEventListener('resize', updateScrollState)

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
      const current = Math.abs(el.scrollLeft)
      const atStart = current <= 12
      const atEnd = current >= maxScroll - 12
      if ((atEnd && e.deltaY > 0) || (atStart && e.deltaY < 0)) return
      e.preventDefault()
      const rtl = getComputedStyle(el).direction === 'rtl'
      el.scrollBy({ left: e.deltaY * (rtl ? -1 : 1) })
    }

    el.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('scroll', updateScrollState)
      el.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', updateScrollState)
    }
  }, [updateScrollState, items.length])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return

    const onKeyDown = (e: KeyboardEvent) => {
      const rtl = getComputedStyle(el).direction === 'rtl'
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        scrollByCard(rtl ? 'next' : 'prev')
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        scrollByCard(rtl ? 'prev' : 'next')
      }
    }

    el.addEventListener('keydown', onKeyDown)
    return () => el.removeEventListener('keydown', onKeyDown)
  }, [scrollByCard])

  const showLoadMore = Boolean(enablePagination && hasNext && onLoadMore)

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="relative px-1 py-5 sm:px-2 sm:py-6">
          <div
            ref={scrollerRef}
            tabIndex={0}
            role="region"
            aria-label={tLabel('Photo filmstrip', 'شريط الصور')}
            className="flex cursor-grab snap-x snap-mandatory select-none gap-5 overflow-x-auto scroll-smooth px-8 pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing sm:px-14"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {items.map((item, index) => (
              <FilmstripCard
                key={item.id}
                item={item}
                index={index}
                orientation={orientation}
                onOpen={onOpen}
              />
            ))}

            {showLoadMore && (
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className={cn(
                  'flex shrink-0 snap-center flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/40 text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
                  filmstripLoadMoreClass(orientation),
                )}
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
                    <span className="text-sm font-semibold text-muted-foreground">
                      {tLabel('Loading...', 'جاري التحميل...')}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-bold">{tLabel('Load more', 'تحميل المزيد')}</span>
                    {remaining > 0 && (
                      <span className="text-xs text-muted-foreground">
                        {tLabel(`${remaining} remaining`, `${remaining} صورة متبقية`)}
                      </span>
                    )}
                  </>
                )}
              </button>
            )}
          </div>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => scrollByCard('prev')}
                disabled={!canPrev}
                className="absolute start-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30 sm:start-3 sm:h-12 sm:w-12"
                aria-label={tLabel('Previous', 'السابق')}
              >
                <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard('next')}
                disabled={!canNext}
                className="absolute end-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30 sm:end-3 sm:h-12 sm:w-12"
                aria-label={tLabel('Next', 'التالي')}
              >
                <ChevronRight className="h-5 w-5 rtl:rotate-180" />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4 px-1">
        <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
          {String(activeIndex).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
        </span>
        <div
          className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}

const GalleryLightbox: React.FC<{
  items: NormalizedGalleryItem[]
  active: NormalizedGalleryItem
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  onSelect: (item: NormalizedGalleryItem) => void
}> = ({ items, active, onClose, onPrev, onNext, onSelect }) => {
  const activeIndex = items.findIndex((item) => item.id === active.id)
  const stripRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const thumb = stripRef.current?.querySelector(`[data-thumb="${active.id}"]`)
    thumb?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [active.id])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={active.title || tLabel('Photo gallery', 'معرض الصور')}
      onClick={onClose}
    >
      <div className="relative flex shrink-0 items-center justify-between px-4 py-3 sm:px-6">
        <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-white/90">
          {activeIndex + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={tLabel('Close', 'إغلاق')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-3 sm:px-16"
        onClick={(e) => e.stopPropagation()}
      >
        <Media
          resource={active.image}
          imgClassName="h-auto max-h-[68vh] w-auto max-w-full rounded-lg object-contain"
          size="1600px"
        />

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={onPrev}
              className="absolute start-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:start-4"
              aria-label={tLabel('Previous', 'السابق')}
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={onNext}
              className="absolute end-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:end-4"
              aria-label={tLabel('Next', 'التالي')}
            >
              <ChevronRight className="h-6 w-6 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>

      <div
        className="shrink-0 border-t border-white/15 bg-black/80 px-4 py-4 sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          {(active.title || active.caption || active.href) && (
            <div className="text-start text-white">
              {active.title && (
                <h3 className="text-lg font-bold tracking-tight sm:text-xl">{active.title}</h3>
              )}
              {active.caption && (
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-white/75">
                  {active.caption}
                </p>
              )}
              {active.href && (
                <a
                  href={active.href}
                  className="mt-2 inline-flex min-h-[40px] items-center gap-1 rounded-md text-sm font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {tLabel('View post', 'عرض المنشور')}
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </a>
              )}
            </div>
          )}

          {items.length > 1 && (
            <div
              ref={stripRef}
              className="flex gap-2 overflow-x-auto pb-1"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {items.map((item) => {
                const isActive = item.id === active.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-thumb={item.id}
                    onClick={() => onSelect(item)}
                    aria-label={item.title || tLabel('Photo', 'صورة')}
                    aria-current={isActive}
                    className={cn(
                      'relative h-16 w-16 shrink-0 overflow-hidden rounded-lg transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-20 sm:w-20',
                      isActive
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-black'
                        : 'opacity-50 hover:opacity-100',
                    )}
                  >
                    <Media
                      resource={item.image}
                      fill
                      size="80px"
                      imgClassName="object-cover"
                      className="absolute inset-0 h-full w-full"
                    />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const GalleryView: React.FC<GalleryViewProps> = (props) => {
  const {
    style = 'masonry',
    columns = '3',
    orientation = 'landscape',
    items: initialItems,
    enablePagination = true,
    page: serverPage = 1,
    totalPages: serverTotalPages = 1,
    totalDocs: serverTotalDocs = 0,
    hasNextPage: serverHasNextPage = false,
    limit = 12,
    populateBy = 'categories',
    categories: propCategories,
    categoryContextId,
  } = props

  const [items, setItems] = useState<NormalizedGalleryItem[]>(initialItems)
  const [currentPage, setCurrentPage] = useState(serverPage)
  const [hasNext, setHasNext] = useState(serverHasNextPage)
  const [totalDocs, setTotalDocs] = useState(serverTotalDocs)
  const [totalPages, setTotalPages] = useState(serverTotalPages)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [active, setActive] = useState<NormalizedGalleryItem | null>(null)

  useEffect(() => {
    setItems(initialItems)
    setCurrentPage(serverPage)
    setHasNext(serverHasNextPage)
    setTotalDocs(serverTotalDocs)
    setTotalPages(serverTotalPages)
  }, [initialItems, serverPage, serverHasNextPage, serverTotalDocs, serverTotalPages])

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasNext || populateBy === 'selection') return
    setIsLoadingMore(true)

    try {
      const nextPage = currentPage + 1
      const categoryIds =
        propCategories?.map((cat) => (typeof cat === 'object' ? cat.id : cat)).join(',') || ''

      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: limit.toString(),
        populateBy: populateBy || 'categories',
        categories: categoryIds,
        ...(categoryContextId ? { categoryContextId: String(categoryContextId) } : {}),
      })

      const res = await fetch(`/api/posts-block?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load more gallery items')

      const data = await res.json()
      if (data.docs && Array.isArray(data.docs)) {
        const nextItems = (data.docs as Post[])
          .map(normalizePostToGalleryItem)
          .filter(Boolean) as NormalizedGalleryItem[]

        setItems((prev) => {
          const seen = new Set(prev.map((item) => item.id))
          const merged = [...prev, ...nextItems.filter((item) => !seen.has(item.id))]
          if (!data.hasNextPage) {
            setTotalDocs(merged.length)
          } else {
            setTotalDocs(data.totalDocs ?? totalDocs)
          }
          return merged
        })
        setCurrentPage(data.page)
        setHasNext(Boolean(data.hasNextPage))
        setTotalPages(data.totalPages ?? totalPages)
      }
    } catch (err) {
      console.error('Error loading more gallery items:', err)
    } finally {
      setIsLoadingMore(false)
    }
  }, [
    isLoadingMore,
    hasNext,
    populateBy,
    currentPage,
    limit,
    propCategories,
    categoryContextId,
    totalDocs,
    totalPages,
  ])

  const activeIndex = active ? items.findIndex((item) => item.id === active.id) : -1

  const handleNext = useCallback(() => {
    if (activeIndex === -1 || items.length === 0) return
    setActive(items[(activeIndex + 1) % items.length])
  }, [activeIndex, items])

  const handlePrev = useCallback(() => {
    if (activeIndex === -1 || items.length === 0) return
    setActive(items[(activeIndex - 1 + items.length) % items.length])
  }, [activeIndex, items])

  const closeLightbox = useCallback(() => setActive(null), [])

  useEffect(() => {
    if (!active) return

    const rtl = isRtlLocale()
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') (rtl ? handleNext : handlePrev)()
      if (e.key === 'ArrowRight') (rtl ? handlePrev : handleNext)()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [active, closeLightbox, handleNext, handlePrev])

  const isFilmstrip = style === 'filmstrip'
  const isMasonry = style === 'masonry'
  const displayCount = totalDocs || items.length

  return (
    <section className="py-4">
      <GalleryHeader
        showHeader={props.showHeader}
        eyebrow={props.eyebrow}
        title={props.title}
        subtitle={props.subtitle}
        count={displayCount}
      />

      {isFilmstrip ? (
        <FilmstripTrack
          items={items}
          orientation={orientation}
          onOpen={setActive}
          enablePagination={enablePagination !== false}
          hasNext={hasNext}
          isLoadingMore={isLoadingMore}
          remaining={Math.max(0, totalDocs - items.length)}
          onLoadMore={handleLoadMore}
        />
      ) : isMasonry ? (
        <div className={cn('gap-3 sm:gap-4', galleryMasonryColumnsClass(columns))}>
          {items.map((item) => (
            <GalleryCard
              key={item.id}
              item={item}
              variant="masonry"
              onOpen={setActive}
              className="mb-3 break-inside-avoid sm:mb-4"
            />
          ))}
        </div>
      ) : (
        <div className={cn('grid gap-3 sm:gap-4', galleryGridColumnsClass(columns))}>
          {items.map((item) => (
            <GalleryCard key={item.id} item={item} variant="photoGrid" orientation={orientation} onOpen={setActive} />
          ))}
        </div>
      )}

      {!isFilmstrip && (
        <PaginationControls
          enablePagination={enablePagination !== false}
          paginationType="loadMore"
          page={currentPage}
          totalPages={totalPages}
          totalDocs={totalDocs}
          currentLoadedCount={items.length}
          hasNextPage={hasNext}
          isLoadingMore={isLoadingMore}
          onLoadMore={handleLoadMore}
          loadMoreLabel={tLabel('Load more photos', 'تحميل المزيد من الصور')}
          itemNoun={tLabel('photos', 'صورة')}
        />
      )}

      {active && (
        <GalleryLightbox
          items={items}
          active={active}
          onClose={closeLightbox}
          onPrev={handlePrev}
          onNext={handleNext}
          onSelect={setActive}
        />
      )}
    </section>
  )
}
