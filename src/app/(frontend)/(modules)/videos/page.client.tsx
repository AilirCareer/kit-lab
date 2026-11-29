'use client'

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import {
  Play,
  Film,
  Layers,
  ChevronLeft,
  ChevronRight,
  Calendar,
  History,
  X,
} from 'lucide-react'
import type { Video, VideoSeries } from '@/payload-types'
import { VideoCard } from '@/modules/videos/ui/components/VideoCard'
import { SeriesCard } from '@/modules/videos/ui/components/SeriesCard'
import { VideoFilterBar, type VideoSortOption } from '@/modules/videos/ui/components/VideoFilterBar'
import { OCCASIONS_OPTIONS } from '@/modules/videos/Collections/Videos/constants'
import { normalizeArabic } from '@/core/search/sanitizeText'
import { tLabel } from '@/core/i18n'
import {
  getVideoHref,
  getVideoThumbnailUrl,
  formatDurationDisplay,
  formatVideoDualDate,
  getOccasionLabel,
} from '@/modules/videos/ui/helpers'
import {
  readAllWatchProgress,
  removeVideoProgress,
  clearAllWatchProgress,
  formatSecondsClock,
  type WatchProgressEntry,
} from '@/modules/videos/ui/watchHistory'

const PAGE_SIZE = 24

interface VideosPageClientProps {
  initialVideos: Video[]
  seriesList: VideoSeries[]
  initialQuery?: string
  initialOccasion?: string
  initialSeries?: string
  initialYear?: string
  initialSort?: VideoSortOption
}

export default function VideosPageClient({
  initialVideos,
  seriesList,
  initialQuery = '',
  initialOccasion = 'all',
  initialSeries = 'all',
  initialYear = 'all',
  initialSort = 'newest',
}: VideosPageClientProps) {
  const searchParams = useSearchParams()
  const seriesScrollRef = useRef<HTMLDivElement | null>(null)

  // Filters state
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [selectedOccasion, setSelectedOccasion] = useState(initialOccasion)
  const [selectedSeries, setSelectedSeries] = useState(initialSeries)
  const [selectedYear, setSelectedYear] = useState(initialYear)
  const [sortBy, setSortBy] = useState<VideoSortOption>(initialSort)

  // Progressive rendering count
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Local watch history
  const [progressMap, setProgressMap] = useState<Record<number, WatchProgressEntry>>({})

  useEffect(() => {
    setProgressMap(readAllWatchProgress())
  }, [])

  // Sync state if URL searchParams change (e.g. clicking tags, browser back/forward)
  useEffect(() => {
    if (!searchParams) return
    const qParam = searchParams.get('q') ?? initialQuery ?? ''
    const occParam = searchParams.get('occasion') ?? initialOccasion ?? 'all'
    const serParam = searchParams.get('series') ?? initialSeries ?? 'all'
    const yrParam = searchParams.get('year') ?? initialYear ?? 'all'
    const sortParam = (searchParams.get('sort') as VideoSortOption) ?? initialSort ?? 'newest'

    setSearchQuery(qParam)
    setSelectedOccasion(occParam)
    setSelectedSeries(serParam)
    setSelectedYear(yrParam)
    setSortBy(sortParam)
  }, [searchParams, initialQuery, initialOccasion, initialSeries, initialYear, initialSort])

  // Reset progressive batch size when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [searchQuery, selectedOccasion, selectedSeries, selectedYear, sortBy])

  // Sync browser URL seamlessly without page reload
  const updateUrl = useCallback(
    (newQ: string, newOcc: string, newSer: string, newYr: string, newSort: VideoSortOption) => {
      if (typeof window === 'undefined') return
      const params = new URLSearchParams()
      if (newQ.trim()) params.set('q', newQ.trim())
      if (newOcc !== 'all') params.set('occasion', newOcc)
      if (newSer !== 'all') params.set('series', newSer)
      if (newYr !== 'all') params.set('year', newYr)
      if (newSort !== 'newest') params.set('sort', newSort)

      const qs = params.toString()
      const newPath = qs ? `/videos?${qs}` : '/videos'
      window.history.replaceState(null, '', newPath)
    },
    [],
  )

  const handleSearchChange = (q: string) => {
    setSearchQuery(q)
    updateUrl(q, selectedOccasion, selectedSeries, selectedYear, sortBy)
  }

  const handleOccasionChange = (occ: string) => {
    setSelectedOccasion(occ)
    updateUrl(searchQuery, occ, selectedSeries, selectedYear, sortBy)
  }

  const handleSeriesChange = (ser: string) => {
    setSelectedSeries(ser)
    updateUrl(searchQuery, selectedOccasion, ser, selectedYear, sortBy)
  }

  const handleYearChange = (yr: string) => {
    setSelectedYear(yr)
    updateUrl(searchQuery, selectedOccasion, selectedSeries, yr, sortBy)
  }

  const handleSortChange = (srt: VideoSortOption) => {
    setSortBy(srt)
    updateUrl(searchQuery, selectedOccasion, selectedSeries, selectedYear, srt)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedOccasion('all')
    setSelectedSeries('all')
    setSelectedYear('all')
    setSortBy('newest')
    updateUrl('', 'all', 'all', 'all', 'newest')
  }

  const isFiltered =
    Boolean(searchQuery.trim()) ||
    selectedOccasion !== 'all' ||
    selectedSeries !== 'all' ||
    selectedYear !== 'all' ||
    sortBy !== 'newest'

  // Strictly newest published video (independent of `featured` flag)
  const latestVideo = useMemo(() => {
    if (initialVideos.length === 0) return null
    return [...initialVideos].sort((a, b) => {
      const dateA = new Date(a.publishedAt || a.createdAt || 0).getTime()
      const dateB = new Date(b.publishedAt || b.createdAt || 0).getTime()
      return dateB - dateA
    })[0]
  }, [initialVideos])

  // Continue watching entries matched against available videos
  const continueWatchingItems = useMemo(() => {
    const entries = Object.values(progressMap)
      .filter((entry) => entry.currentTime >= 5 && entry.progress < 95)
      .sort((a, b) => b.updatedAt - a.updatedAt)

    if (entries.length === 0) return []

    const byId = new Map(initialVideos.map((v) => [v.id, v]))
    const matched: { video: Video; entry: WatchProgressEntry }[] = []

    for (const entry of entries) {
      const vid = byId.get(entry.videoId)
      if (vid) {
        matched.push({ video: vid, entry })
      }
      if (matched.length >= 8) break
    }
    return matched
  }, [progressMap, initialVideos])

  const handleDismissContinueItem = (videoId: number) => {
    removeVideoProgress(videoId)
    setProgressMap(readAllWatchProgress())
  }

  const handleClearContinueHistory = () => {
    clearAllWatchProgress()
    setProgressMap({})
  }

  const scrollSeriesRow = (direction: 'prev' | 'next') => {
    const el = seriesScrollRef.current
    if (!el) return
    const isRTL =
      document.documentElement.dir === 'rtl' || getComputedStyle(el).direction === 'rtl'
    let delta = direction === 'next' ? 360 : -360
    if (isRTL) delta = direction === 'next' ? -360 : 360
    el.scrollBy({ left: delta, behavior: 'smooth' })
  }

  // Available Series for dropdown
  const availableSeries = useMemo(() => {
    return seriesList.map((s) => ({ id: s.id, title: s.title }))
  }, [seriesList])

  // Extract distinct occasions present in the video collection
  const availableOccasions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const v of initialVideos) {
      if (v.occasion) {
        counts.set(v.occasion, (counts.get(v.occasion) || 0) + 1)
      }
    }
    return OCCASIONS_OPTIONS.filter((occ) => counts.has(occ.value)).map((occ) => ({
      value: occ.value,
      label: occ.label,
      count: counts.get(occ.value) || 0,
    }))
  }, [initialVideos])

  // Extract distinct Gregorian (Miladi) years from videos
  const availableYears = useMemo(() => {
    const years = new Set<number>()
    for (const v of initialVideos) {
      const d = v.publishedAt || v.createdAt
      if (d) {
        const yr = new Date(d).getFullYear()
        if (!isNaN(yr) && yr >= 1900) years.add(yr)
      }
    }
    return Array.from(years).sort((a, b) => b - a)
  }, [initialVideos])

  // Filtered and sorted videos
  const filteredVideos = useMemo(() => {
    let result = [...initialVideos]

    // 1. Search Query (supports tags, topics, titles, and excerpts with Arabic normalization)
    if (searchQuery.trim()) {
      const rawTerm = searchQuery.trim().replace(/^#/, '')
      const qLower = rawTerm.toLowerCase()
      const qNorm = normalizeArabic(rawTerm)

      result = result.filter((v) => {
        const rawTitle = (v.title || '').toLowerCase()
        const rawExcerpt = (v.excerpt || '').toLowerCase()
        const rawTags = (v.tags || []).map((t) => (t.tag || '').toLowerCase())
        const rawTopics = (v.topics || []).map((tp) => (tp.topic || '').toLowerCase())

        if (
          rawTitle.includes(qLower) ||
          rawExcerpt.includes(qLower) ||
          rawTags.some((t) => t.includes(qLower) || qLower.includes(t)) ||
          rawTopics.some((tp) => tp.includes(qLower) || qLower.includes(tp))
        ) {
          return true
        }

        if (qNorm) {
          const normTitle = normalizeArabic(v.title)
          const normExcerpt = normalizeArabic(v.excerpt)
          if (normTitle.includes(qNorm) || normExcerpt.includes(qNorm)) {
            return true
          }

          const hasNormTag = (v.tags || []).some((t) => {
            const nt = normalizeArabic(t.tag)
            return nt && (nt.includes(qNorm) || qNorm.includes(nt))
          })
          if (hasNormTag) return true

          const hasNormTopic = (v.topics || []).some((tp) => {
            const ntp = normalizeArabic(tp.topic)
            return ntp && (ntp.includes(qNorm) || qNorm.includes(ntp))
          })
          if (hasNormTopic) return true
        }

        return false
      })
    }

    // 2. Occasion Filter
    if (selectedOccasion !== 'all') {
      result = result.filter((v) => v.occasion === selectedOccasion)
    }

    // 3. Series Filter
    if (selectedSeries !== 'all') {
      const seriesId = Number(selectedSeries)
      result = result.filter((v) => {
        if (typeof v.series === 'object' && v.series !== null) {
          return v.series.id === seriesId
        }
        return v.series === seriesId
      })
    }

    // 4. Year Filter (Gregorian / Miladi only)
    if (selectedYear !== 'all') {
      const targetYear = Number(selectedYear)
      result = result.filter((v) => {
        const d = v.publishedAt || v.createdAt
        if (d && new Date(d).getFullYear() === targetYear) return true
        return false
      })
    }

    // 5. Sorting
    result.sort((a, b) => {
      if (sortBy === 'newest') {
        const dateA = new Date(a.publishedAt || a.createdAt || 0).getTime()
        const dateB = new Date(b.publishedAt || b.createdAt || 0).getTime()
        return dateB - dateA
      }
      if (sortBy === 'oldest') {
        const dateA = new Date(a.publishedAt || a.createdAt || 0).getTime()
        const dateB = new Date(b.publishedAt || b.createdAt || 0).getTime()
        return dateA - dateB
      }
      if (sortBy === 'duration-desc') {
        return (b.duration || 0) - (a.duration || 0)
      }
      if (sortBy === 'duration-asc') {
        return (a.duration || 0) - (b.duration || 0)
      }
      return 0
    })

    return result
  }, [initialVideos, searchQuery, selectedOccasion, selectedSeries, selectedYear, sortBy])

  const visibleVideos = filteredVideos.slice(0, visibleCount)
  const remainingCount = Math.max(0, filteredVideos.length - visibleVideos.length)

  const latestThumb = latestVideo ? getVideoThumbnailUrl(latestVideo) : null
  const latestDuration = latestVideo
    ? formatDurationDisplay(latestVideo.duration, latestVideo.durationFormatted)
    : ''
  const latestDates = latestVideo ? formatVideoDualDate(latestVideo) : null
  const latestOccasion = latestVideo ? getOccasionLabel(latestVideo.occasion) : null
  const latestProgress = latestVideo ? progressMap[latestVideo.id]?.progress ?? 0 : 0

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Stage */}
      <section className="border-b border-border bg-muted/40 py-8 sm:py-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                {tLabel('Video Library', 'المكتبة المرئية')}
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {tLabel(
                  'Complete video archive: lectures, speeches, and categorized lesson series.',
                  'الأرشيف المرئي الكامل: الخطب، المحاضرات، الكلمات، وسلاسل الدروس المصنفة.',
                )}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-card-foreground">
                <Film className="h-3.5 w-3.5 text-primary" />
                <span className="font-mono font-bold tabular-nums">{initialVideos.length}</span>
                <span>{tLabel('videos', 'تسجيل')}</span>
              </span>
              {seriesList.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-card-foreground">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  <span className="font-mono font-bold tabular-nums">{seriesList.length}</span>
                  <span>{tLabel('series', 'سلسلة')}</span>
                </span>
              )}
            </div>
          </div>

          {/* Latest Recording Spotlight (unfiltered only, always newest) */}
          {!isFiltered && latestVideo && (
            <div className="mt-6 grid grid-cols-1 items-center gap-5 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5 lg:grid-cols-12 lg:gap-7">
              <Link
                href={getVideoHref(latestVideo)}
                className="group relative aspect-video w-full overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:col-span-7"
              >
                {latestThumb ? (
                  <Image
                    src={latestThumb}
                    alt={latestVideo.title}
                    fill
                    unoptimized
                    priority
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <Play className="h-12 w-12 opacity-40" />
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                {/* Centered hover play affordance */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white transition-transform duration-200 group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-foreground">
                    <Play className="ms-0.5 h-6 w-6 fill-current rtl:rotate-180" />
                  </span>
                </div>

                {latestDuration && (
                  <span className="pointer-events-none absolute bottom-3 end-3 rounded-md bg-black/80 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-white">
                    {latestDuration}
                  </span>
                )}

                {latestProgress > 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-black/30"
                    dir="ltr"
                  >
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(2, latestProgress))}%` }}
                    />
                  </div>
                )}
              </Link>

              <div className="flex flex-col justify-between space-y-3.5 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">
                    {tLabel('Latest Video', 'أحدث تسجيل')}
                  </span>
                  {latestOccasion && (
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                      {latestOccasion}
                    </span>
                  )}
                </div>

                <h2 className="line-clamp-3 text-lg font-black leading-snug text-card-foreground sm:text-xl lg:text-2xl">
                  <Link
                    href={getVideoHref(latestVideo)}
                    className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {latestVideo.title}
                  </Link>
                </h2>

                {latestDates?.combined && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{latestDates.combined}</span>
                  </div>
                )}

                {latestVideo.excerpt && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {latestVideo.excerpt}
                  </p>
                )}

                <div className="pt-1">
                  <Link
                    href={getVideoHref(latestVideo)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  >
                    <Play className="h-4 w-4 fill-current rtl:rotate-180" />
                    <span>{tLabel('Watch now', 'مشاهدة التسجيل الآن')}</span>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Area */}
      <div className="container mx-auto space-y-10 px-4 py-8 sm:py-10">
        {/* Continue Watching Shelf (local browser history, unfiltered only) */}
        {!isFiltered && continueWatchingItems.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold text-foreground sm:text-xl">
                  {tLabel('Continue Watching', 'متابعة المشاهدة')}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleClearContinueHistory}
                className="min-h-[40px] rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {tLabel('Clear history', 'مسح السجل')}
              </button>
            </div>

            <div className="no-scrollbar flex gap-4 overflow-x-auto pb-1">
              {continueWatchingItems.map(({ video, entry }) => {
                const thumbUrl = getVideoThumbnailUrl(video)
                return (
                  <div
                    key={video.id}
                    className="group relative flex w-[250px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-colors hover:border-foreground/30 sm:w-[270px]"
                  >
                    <button
                      type="button"
                      onClick={() => handleDismissContinueItem(video.id)}
                      aria-label={tLabel('Remove from continue watching', 'إزالة من متابعة المشاهدة')}
                      className="absolute end-1.5 top-1.5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white opacity-95 transition-opacity hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    <Link
                      href={getVideoHref(video)}
                      className="relative aspect-video w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {thumbUrl ? (
                        <Image
                          src={thumbUrl}
                          alt={video.title}
                          fill
                          unoptimized
                          sizes="280px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <Play className="h-7 w-7 opacity-40" />
                        </div>
                      )}

                      <span className="absolute bottom-2 end-2 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
                        {formatSecondsClock(entry.currentTime)}
                      </span>

                      <div className="absolute inset-x-0 bottom-0 h-1 bg-black/30" dir="ltr">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${Math.min(100, Math.max(4, entry.progress))}%` }}
                        />
                      </div>
                    </Link>

                    <div className="p-3.5">
                      <Link
                        href={getVideoHref(video)}
                        className="line-clamp-2 rounded-sm text-xs font-bold leading-snug text-card-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                      >
                        {video.title}
                      </Link>
                      <p className="mt-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                        {tLabel(
                          `Stopped at ${formatSecondsClock(entry.currentTime)}`,
                          `توقفت عند ${formatSecondsClock(entry.currentTime)}`,
                        )}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Horizontal Series Carousel (unfiltered only) */}
        {seriesList.length > 0 && !isFiltered && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <Layers className="h-5 w-5 text-primary" />
                <div>
                  <h2 className="text-lg font-bold text-foreground sm:text-xl">
                    {tLabel('Video Series & Playlists', 'السلاسل وقوائم التشغيل المرئية')}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {tLabel(
                      'Organized lectures and lessons in sequential playlists',
                      'دروس ومحاضرات متسلسلة في قوائم تشغيل مصنفة',
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-1.5 sm:flex">
                  <button
                    type="button"
                    onClick={() => scrollSeriesRow('prev')}
                    aria-label={tLabel('Scroll previous', 'التمرير للخلف')}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollSeriesRow('next')}
                    aria-label={tLabel('Scroll next', 'التمرير للأمام')}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>

                <Link
                  href="/videos/series"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{tLabel('View all series', 'عرض كل السلاسل')}</span>
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>

            <div
              ref={seriesScrollRef}
              className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 pt-3"
            >
              {seriesList.map((series) => (
                <div
                  key={series.id}
                  className="w-[84vw] shrink-0 snap-start sm:w-[330px] lg:w-[350px]"
                >
                  <SeriesCard series={series} className="h-full" />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Video Explorer Section */}
        <section className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Film className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold text-foreground">
                {tLabel('Browse Videos', 'استعراض التسجيلات المرئية')}
              </h2>
            </div>

            <VideoFilterBar
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              selectedOccasion={selectedOccasion}
              onOccasionChange={handleOccasionChange}
              selectedSeries={selectedSeries}
              onSeriesChange={handleSeriesChange}
              selectedYear={selectedYear}
              onYearChange={handleYearChange}
              sortBy={sortBy}
              onSortChange={handleSortChange}
              availableSeries={availableSeries}
              availableYears={availableYears}
              availableOccasions={availableOccasions}
              totalResults={filteredVideos.length}
              onReset={handleResetFilters}
            />
          </div>

          {/* Videos Grid */}
          {visibleVideos.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleVideos.map((video, idx) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    priority={idx < 4}
                    showSeriesBadge={true}
                    watchProgress={progressMap[video.id]?.progress ?? null}
                  />
                ))}
              </div>

              {remainingCount > 0 && (
                <div className="flex flex-col items-center gap-2.5 pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-card px-6 py-2.5 text-xs font-bold text-card-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  >
                    <span>
                      {tLabel(
                        <>
                          Load {Math.min(PAGE_SIZE, remainingCount)} more (
                          <span className="font-mono tabular-nums">{remainingCount}</span>{' '}
                          remaining)
                        </>,
                        <>
                          عرض {Math.min(PAGE_SIZE, remainingCount)} تسجيل إضافي (المتبقي{' '}
                          <span className="font-mono tabular-nums">{remainingCount}</span>)
                        </>,
                      )}
                    </span>
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {tLabel(
                      <>
                        Showing{' '}
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {visibleVideos.length}
                        </span>{' '}
                        of{' '}
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {filteredVideos.length}
                        </span>
                      </>,
                      <>
                        تم عرض{' '}
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {visibleVideos.length}
                        </span>{' '}
                        من أصل{' '}
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {filteredVideos.length}
                        </span>
                      </>,
                    )}
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Film className="h-7 w-7 opacity-50" />
              </div>
              <h3 className="mt-4 text-base font-bold text-foreground">
                {tLabel('No matching videos found', 'لم نجد تسجيلات تطابق اختياراتك')}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {tLabel(
                  'Try adjusting your search terms or clearing some filters to view all videos.',
                  'جرّب تعديل كلمات البحث أو إلغاء بعض المرشحات للاطلاع على كل المرئيات.',
                )}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 min-h-[44px] rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {tLabel('Reset filters', 'إعادة ضبط المرشحات')}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
