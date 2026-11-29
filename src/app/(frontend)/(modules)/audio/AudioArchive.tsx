'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Headphones,
  Layers,
  Mic,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react'

import { useAudio } from '@/modules/audio/provider'
import type { Audio } from '@/payload-types'
import { tLabel } from '@/core/i18n'
import { formatDurationDisplay, getOccasionLabel } from '@/modules/videos/ui/helpers'
import {
  formatAudioDualDate,
  getAudioCoverUrl,
  getAudioFileUrl,
  getAudioHref,
} from './helpers'
import { cn } from '@/core/utilities/ui'

interface AudioArchiveProps {
  audios: Audio[]
  startIndex?: number
  totalDocs?: number
  activeOccasion?: string
  activeYear?: string
  searchQuery?: string
  availableOccasions?: Array<{ value: string; label: string }>
  availableYears?: number[]
  showFilters?: boolean
}

export const AudioArchive: React.FC<AudioArchiveProps> = ({
  audios,
  startIndex = 0,
  totalDocs,
  activeOccasion = '',
  activeYear = '',
  searchQuery = '',
  availableOccasions = [],
  availableYears = [],
  showFilters = true,
}) => {
  const { track, playing, play } = useAudio()
  const router = useRouter()
  const [inputQuery, setInputQuery] = useState(searchQuery)

  const navigateWithFilters = (next: { q?: string; occasion?: string; year?: string }) => {
    const params = new URLSearchParams()
    const qVal = (next.q ?? inputQuery).trim()
    const occVal = (next.occasion ?? activeOccasion).trim()
    const yearVal = (next.year ?? activeYear).trim()

    if (qVal) params.set('q', qVal)
    if (occVal) params.set('occasion', occVal)
    if (yearVal) params.set('year', yearVal)

    const qs = params.toString()
    router.push(qs ? `/audio?${qs}` : '/audio')
  }

  const hasActiveFilters = Boolean(searchQuery || activeOccasion || activeYear)

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      {showFilters && (
        <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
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
                  'Search audio titles or transcripts...',
                  'ابحث في عناوين الصوتيات أو التفريغ النصي...',
                )}
                aria-label={tLabel('Search audio', 'بحث في الصوتيات')}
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
                <span>{tLabel('Search', 'بحث')}</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    router.push('/audio')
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
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {tLabel(
                  <>
                    Showing <strong className="text-foreground">{audios.length}</strong> of{' '}
                    <strong className="text-foreground">{totalDocs}</strong> audio recordings
                  </>,
                  <>
                    عرض <strong className="text-foreground">{audios.length}</strong> من أصل{' '}
                    <strong className="text-foreground">{totalDocs}</strong> تسجيلاً صوتياً
                  </>,
                )}
              </span>
              {activeOccasion && (
                <span className="font-medium text-primary">
                  {tLabel('Occasion:', 'المناسبة:')} {getOccasionLabel(activeOccasion)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Audio List */}
      {audios.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center text-card-foreground">
          <Headphones className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-base font-bold text-foreground">
            {tLabel('No matching recordings', 'لا توجد تسجيلات مطابقة')}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {tLabel(
              'Try adjusting your search keywords or clearing filters to show all audio recordings.',
              'جرّب تعديل كلمات البحث أو إزالة الفلاتر لعرض جميع المواد الصوتية.',
            )}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setInputQuery('')
                router.push('/audio')
              }}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel('Show all audio', 'عرض جميع الصوتيات')}
            </button>
          )}
        </div>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground">
          {audios.map((audio, index) => {
            const audioUrl = getAudioFileUrl(audio)
            const coverUrl = getAudioCoverUrl(audio)
            const href = getAudioHref(audio)
            const durationLabel = formatDurationDisplay(audio.duration, audio.durationFormatted)
            const dates = formatAudioDualDate(audio)
            const occasionLabel = getOccasionLabel(audio.occasion)
            const hasBundle = Boolean(audio.contentBundle)
            const active = Boolean(audioUrl && track?.src === audioUrl)
            const isPlaying = active && playing

            return (
              <li
                key={audio.id}
                className={cn(
                  'flex flex-col gap-3 border-b border-border px-4 py-4 last:border-b-0 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:px-6',
                  active ? 'bg-accent/60' : 'hover:bg-muted/40',
                )}
              >
                <div className="flex min-w-0 items-start gap-3 sm:flex-1 sm:items-center sm:gap-4">
                  <span className="mt-2.5 w-6 shrink-0 text-center font-mono text-xs tabular-nums text-muted-foreground sm:mt-0">
                    {startIndex + index + 1}
                  </span>

                  {audioUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        play({
                          src: audioUrl,
                          title: audio.title,
                          href,
                        })
                      }
                      aria-label={
                        isPlaying
                          ? tLabel('Pause', 'إيقاف مؤقت')
                          : tLabel('Play recording', 'تشغيل التسجيل')
                      }
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="ms-0.5 h-4 w-4 fill-current" />
                      )}
                    </button>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Headphones className="h-4 w-4" />
                    </span>
                  )}

                  {coverUrl && (
                    <Link
                      href={href}
                      className="hidden h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverUrl}
                        alt={audio.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </Link>
                  )}

                  <div className="min-w-0 flex-1">
                    <Link
                      href={href}
                      className="block rounded-sm text-sm font-bold leading-snug text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                    >
                      {audio.title}
                    </Link>

                    {audio.excerpt && (
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {audio.excerpt}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {dates.hijri && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 opacity-70" />
                          <span>{dates.hijri}</span>
                        </span>
                      )}
                      {dates.gregorian && (
                        <span className="hidden sm:inline">{dates.gregorian}</span>
                      )}
                      {durationLabel && (
                        <span className="inline-flex items-center gap-1 font-medium tabular-nums text-foreground/80">
                          <Clock className="h-3 w-3 opacity-70" />
                          <span>{durationLabel}</span>
                        </span>
                      )}
                      {occasionLabel && (
                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                          {occasionLabel}
                        </span>
                      )}
                      {audio.speaker && (
                        <span className="hidden items-center gap-1 lg:inline-flex">
                          <Mic className="h-3 w-3 opacity-70" />
                          <span className="max-w-52 truncate">{audio.speaker}</span>
                        </span>
                      )}
                      {hasBundle && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                          <Layers className="h-2.5 w-2.5" />
                          <span>{tLabel('Attachments', 'مرفقات')}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Track Actions */}
                <div className="flex shrink-0 items-center justify-end gap-2 sm:ps-2">
                  {audioUrl ? (
                    <a
                      href={audioUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title={tLabel('Download audio file', 'تحميل الملف الصوتي')}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{tLabel('Download', 'تحميل')}</span>
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {tLabel('File unavailable', 'الملف غير متاح')}
                    </span>
                  )}

                  <Link
                    href={href}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{tLabel('Details', 'التفاصيل')}</span>
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
