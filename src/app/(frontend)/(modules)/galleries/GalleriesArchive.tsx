'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Calendar, Camera, Images, Layers, MapPin, Search, X } from 'lucide-react'

import type { Gallery } from '@/payload-types'
import { tLabel } from '@/core/i18n'
import { getOccasionLabel } from '@/modules/videos/ui/helpers'
import {
  COVERAGE_TYPE_LABELS,
  extractGalleryPhotos,
  formatGalleryDualDate,
  getGalleryCoverUrl,
  getGalleryHref,
} from './helpers'
import { cn } from '@/core/utilities/ui'

interface GalleriesArchiveProps {
  galleries: Gallery[]
  totalDocs?: number
  activeType?: string
  activeOccasion?: string
  activeYear?: string
  searchQuery?: string
  availableCoverageTypes?: Array<{ value: string; label: string }>
  availableOccasions?: Array<{ value: string; label: string }>
  availableYears?: number[]
  showFilters?: boolean
}

export const GalleriesArchive: React.FC<GalleriesArchiveProps> = ({
  galleries,
  totalDocs,
  activeType = 'all',
  activeOccasion = '',
  activeYear = '',
  searchQuery = '',
  availableCoverageTypes = [],
  availableOccasions = [],
  availableYears = [],
  showFilters = true,
}) => {
  const router = useRouter()
  const [inputQuery, setInputQuery] = useState(searchQuery)

  const navigateWithFilters = (next: {
    q?: string
    type?: string
    occasion?: string
    year?: string
  }) => {
    const params = new URLSearchParams()
    const qVal = (next.q ?? inputQuery).trim()
    const typeVal = (next.type ?? activeType).trim()
    const occVal = (next.occasion ?? activeOccasion).trim()
    const yearVal = (next.year ?? activeYear).trim()

    if (qVal) params.set('q', qVal)
    if (typeVal && typeVal !== 'all') params.set('type', typeVal)
    if (occVal) params.set('occasion', occVal)
    if (yearVal) params.set('year', yearVal)

    const qs = params.toString()
    router.push(qs ? `/galleries?${qs}` : '/galleries')
  }

  const hasActiveFilters = Boolean(
    searchQuery || (activeType && activeType !== 'all') || activeOccasion || activeYear,
  )

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      {showFilters && (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
          {availableCoverageTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigateWithFilters({ type: 'all' })}
                className={cn(
                  'min-h-[40px] rounded-full px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  activeType === 'all' || !activeType
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {tLabel('All', 'الكل')}
              </button>
              {availableCoverageTypes.map((ct) => {
                const isSelected = activeType === ct.value
                return (
                  <button
                    key={ct.value}
                    type="button"
                    onClick={() => navigateWithFilters({ type: ct.value })}
                    className={cn(
                      'min-h-[40px] rounded-full px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isSelected
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    )}
                  >
                    {ct.label}
                  </button>
                )
              })}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              navigateWithFilters({ q: inputQuery })
            }}
            className="flex flex-col gap-3 md:flex-row md:items-center"
          >
            <div className="relative flex-1">
              <input
                type="search"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder={tLabel(
                  'Search coverage titles and occasions...',
                  'ابحث في عناوين التغطيات والمناسبات...',
                )}
                aria-label={tLabel('Search galleries', 'بحث في التغطيات المصورة')}
                className="min-h-[44px] w-full rounded-xl border border-border bg-background py-2.5 ps-10 pe-11 text-sm text-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              {inputQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    if (searchQuery) navigateWithFilters({ q: '' })
                  }}
                  aria-label={tLabel('Clear search', 'مسح البحث')}
                  className="absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {availableOccasions.length > 0 && (
                <select
                  value={activeOccasion}
                  onChange={(e) => navigateWithFilters({ occasion: e.target.value })}
                  aria-label={tLabel('Filter by occasion', 'تصفية حسب المناسبة')}
                  className="min-h-[44px] rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                >
                  <option value="">{tLabel('All occasions', 'كل المناسبات')}</option>
                  {availableOccasions.map((occ) => (
                    <option key={occ.value} value={occ.value}>
                      {occ.label}
                    </option>
                  ))}
                </select>
              )}

              {availableYears.length > 0 && (
                <select
                  value={activeYear}
                  onChange={(e) => navigateWithFilters({ year: e.target.value })}
                  aria-label={tLabel('Filter by Hijri year', 'تصفية حسب السنة الهجرية')}
                  className="min-h-[44px] rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium tabular-nums text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                >
                  <option value="">{tLabel('All Hijri years', 'كل السنوات الهجرية')}</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {tLabel(String(yr), `${yr} هـ`)}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              >
                {tLabel('Search', 'بحث')}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    router.push('/galleries')
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{tLabel('Reset', 'إعادة ضبط')}</span>
                </button>
              )}
            </div>
          </form>

          {typeof totalDocs === 'number' && (
            <div className="border-t border-border pt-3 text-xs tabular-nums text-muted-foreground">
              {tLabel(
                <>
                  Showing <strong className="text-foreground">{galleries.length}</strong> of{' '}
                  <strong className="text-foreground">{totalDocs}</strong> photo albums
                </>,
                <>
                  عرض <strong className="text-foreground">{galleries.length}</strong> من أصل{' '}
                  <strong className="text-foreground">{totalDocs}</strong> ألبوماً مصوراً
                </>,
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {galleries.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center text-card-foreground">
          <Images className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-base font-bold text-foreground">
            {tLabel('No matching photo galleries', 'لا توجد تغطيات مصورة مطابقة')}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {tLabel(
              'Try changing filters or clearing your search query to view all albums.',
              'جرّب تغيير الفلاتر أو مسح كلمة البحث لعرض جميع الألبومات.',
            )}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setInputQuery('')
                router.push('/galleries')
              }}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel('Show all galleries', 'عرض جميع الألبومات')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {galleries.map((gallery) => {
            const href = getGalleryHref(gallery)
            const coverUrl = getGalleryCoverUrl(gallery)
            const photos = extractGalleryPhotos(gallery)
            const count = gallery.photoCount || photos.length
            const dates = formatGalleryDualDate(gallery)
            const coverageLabel = gallery.coverageType
              ? COVERAGE_TYPE_LABELS[gallery.coverageType] || null
              : null
            const occasionLabel = getOccasionLabel(gallery.occasion)
            const hasBundle = Boolean(gallery.contentBundle)

            return (
              <article
                key={gallery.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-colors hover:border-foreground/30"
              >
                <Link
                  href={href}
                  className="relative aspect-[16/10] w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {coverUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={coverUrl}
                      alt={gallery.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted-foreground/60">
                      <Images className="h-12 w-12" />
                    </div>
                  )}

                  {/* Photo Count Overlay Badge */}
                  {count > 0 && (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-bold tabular-nums text-white">
                      <Camera className="h-3.5 w-3.5" />
                      <span>{tLabel(`${count} photos`, `${count} صورة`)}</span>
                    </span>
                  )}

                  {/* Coverage Type Badge */}
                  {coverageLabel && (
                    <span className="absolute start-3 top-3 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">
                      {coverageLabel}
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {dates.hijri && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 opacity-70" />
                        <span>{dates.hijri}</span>
                      </span>
                    )}
                    {occasionLabel && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                        {occasionLabel}
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    <Link
                      href={href}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {gallery.title}
                    </Link>
                  </h2>

                  {gallery.excerpt && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {gallery.excerpt}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex min-w-0 items-center gap-2">
                      {gallery.location ? (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{gallery.location}</span>
                        </span>
                      ) : dates.gregorian ? (
                        <span>{dates.gregorian}</span>
                      ) : null}
                    </div>

                    {hasBundle && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                        <Layers className="h-3 w-3" />
                        <span>{tLabel('Attachments', 'مرفقات')}</span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
