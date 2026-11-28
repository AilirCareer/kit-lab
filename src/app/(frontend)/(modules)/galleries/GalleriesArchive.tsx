'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Calendar, Camera, Images, Layers, MapPin, Search, X } from 'lucide-react'

import type { Gallery } from '@/payload-types'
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
    <div dir="rtl" className="space-y-6">
      {/* Filter Toolbar */}
      {showFilters && (
        <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 space-y-4">
          {availableCoverageTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigateWithFilters({ type: 'all' })}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                  activeType === 'all' || !activeType
                    ? 'bg-[#6a0000] text-white'
                    : 'border border-border/70 bg-background text-muted-foreground hover:border-[#6a0000]/40 hover:text-foreground',
                )}
              >
                الكل
              </button>
              {availableCoverageTypes.map((ct) => {
                const isSelected = activeType === ct.value
                return (
                  <button
                    key={ct.value}
                    type="button"
                    onClick={() => navigateWithFilters({ type: ct.value })}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
                      isSelected
                        ? 'bg-[#6a0000] text-white'
                        : 'border border-border/70 bg-background text-muted-foreground hover:border-[#6a0000]/40 hover:text-foreground',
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
                placeholder="ابحث في عناوين التغطيات والمناسبات..."
                className="w-full rounded-xl border border-border/80 bg-background py-2.5 pr-10 pl-9 text-sm text-foreground outline-none transition-colors focus:border-[#6a0000]"
              />
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              {inputQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    if (searchQuery) navigateWithFilters({ q: '' })
                  }}
                  aria-label="مسح البحث"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
                  aria-label="تصفية حسب المناسبة"
                  className="rounded-xl border border-border/80 bg-background px-3 py-2.5 text-xs font-medium text-foreground outline-none focus:border-[#6a0000] sm:text-sm"
                >
                  <option value="">كل المناسبات</option>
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
                  aria-label="تصفية حسب السنة الهجرية"
                  className="rounded-xl border border-border/80 bg-background px-3 py-2.5 text-xs font-medium tabular-nums text-foreground outline-none focus:border-[#6a0000] sm:text-sm"
                >
                  <option value="">كل السنوات الهجرية</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr} هـ
                    </option>
                  ))}
                </select>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6a0000] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#820000] sm:text-sm"
              >
                بحث
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    router.push('/galleries')
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-muted/60 px-3 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>إعادة ضبط</span>
                </button>
              )}
            </div>
          </form>

          {typeof totalDocs === 'number' && (
            <div className="border-t border-border/50 pt-3 text-xs text-muted-foreground tabular-nums">
              عرض <strong className="text-foreground">{galleries.length}</strong> من أصل{' '}
              <strong className="text-foreground">{totalDocs}</strong> ألبوماً مصوراً
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {galleries.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card px-6 py-14 text-center">
          <Images className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <h2 className="text-base font-bold text-foreground">لا توجد تغطيات مصورة مطابقة</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            جرّب تغيير الفلاتر أو مسح كلمة البحث لعرض جميع الألبومات.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setInputQuery('')
                router.push('/galleries')
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#6a0000] px-4 py-2 text-xs font-bold text-white hover:bg-[#820000]"
            >
              عرض جميع الألبومات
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
                className="group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card transition-colors hover:border-[#6a0000]/45"
              >
                <Link href={href} className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  {coverUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={coverUrl}
                      alt={gallery.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted-foreground/50">
                      <Images className="h-12 w-12" />
                    </div>
                  )}

                  {/* Photo Count Overlay Badge */}
                  {count > 0 && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-xs font-bold tabular-nums text-white backdrop-blur-xs">
                      <Camera className="h-3.5 w-3.5" />
                      <span>{count} صورة</span>
                    </span>
                  )}

                  {/* Coverage Type Badge */}
                  {coverageLabel && (
                    <span className="absolute top-3 right-3 rounded-full bg-[#6a0000]/90 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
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

                  <h2 className="line-clamp-2 text-base font-bold leading-snug text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400 transition-colors">
                    <Link href={href}>{gallery.title}</Link>
                  </h2>

                  {gallery.excerpt && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {gallery.excerpt}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-3 mt-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 min-w-0">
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
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#6a0000]/10 px-2 py-0.5 text-[11px] font-semibold text-[#6a0000] dark:bg-red-400/15 dark:text-red-300">
                        <Layers className="h-3 w-3" />
                        <span>مرفقات</span>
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
