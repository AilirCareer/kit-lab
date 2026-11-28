'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Calendar,
  ChevronLeft,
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
    <div dir="rtl" className="space-y-6">
      {/* Filter & Search Toolbar */}
      {showFilters && (
        <div className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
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
                placeholder="ابحث في عناوين الصوتيات أو التفريغ النصي..."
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
                <span>بحث</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery('')
                    router.push('/audio')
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
            <div className="mt-3 flex items-center justify-between border-t border-border/50 pt-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                عرض <strong className="text-foreground">{audios.length}</strong> من أصل{' '}
                <strong className="text-foreground">{totalDocs}</strong> تسجيلاً صوتياً
              </span>
              {activeOccasion && (
                <span className="font-medium text-[#6a0000] dark:text-red-400">
                  المناسبة: {getOccasionLabel(activeOccasion)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Audio List */}
      {audios.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card px-6 py-14 text-center">
          <Headphones className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <h2 className="text-base font-bold text-foreground">لا توجد تسجيلات مطابقة</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            جرّب تعديل كلمات البحث أو إزالة الفلاتر لعرض جميع المواد الصوتية.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setInputQuery('')
                router.push('/audio')
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#6a0000] px-4 py-2 text-xs font-bold text-white hover:bg-[#820000]"
            >
              عرض جميع الصوتيات
            </button>
          )}
        </div>
      ) : (
        <ol className="overflow-hidden rounded-2xl border border-border/80 bg-card">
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
                  'flex flex-col gap-3 border-b border-border/60 px-4 py-4 last:border-b-0 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:px-6',
                  active ? 'bg-[#6a0000]/[0.06] dark:bg-red-400/10' : 'hover:bg-muted/30',
                )}
              >
                <div className="flex items-start gap-3 sm:flex-1 sm:items-center sm:gap-4 min-w-0">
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
                      aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التسجيل'}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6a0000] text-white transition-transform hover:scale-105 hover:bg-[#820000]"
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
                      className="hidden h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted md:block"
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
                      className="block text-sm font-bold leading-snug text-foreground hover:text-[#6a0000] dark:hover:text-red-400 sm:text-base"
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
                        <span className="hidden lg:inline-flex items-center gap-1">
                          <Mic className="h-3 w-3 opacity-70" />
                          <span className="truncate max-w-52">{audio.speaker}</span>
                        </span>
                      )}
                      {hasBundle && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#6a0000]/10 px-2 py-0.5 text-[11px] font-semibold text-[#6a0000] dark:bg-red-400/15 dark:text-red-300">
                          <Layers className="h-2.5 w-2.5" />
                          <span>مرفقات</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Track Actions */}
                <div className="flex items-center justify-end gap-2 shrink-0 sm:pr-2">
                  {audioUrl ? (
                    <a
                      href={audioUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-[#6a0000]/40 hover:text-[#6a0000] dark:hover:text-red-400"
                      title="تحميل الملف الصوتي"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>تحميل</span>
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">الملف غير متاح</span>
                  )}

                  <Link
                    href={href}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:border-[#6a0000]/40 hover:text-[#6a0000] dark:hover:text-red-400"
                  >
                    <span>التفاصيل</span>
                    <ChevronLeft className="h-3.5 w-3.5" />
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
