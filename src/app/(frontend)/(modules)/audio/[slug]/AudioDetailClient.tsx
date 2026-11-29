'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Headphones,
  Home,
  ListMusic,
  Mic,
  Pause,
  Play,
  Share2,
} from 'lucide-react'

import type { Audio } from '@/payload-types'
import { AudioSeek, useAudio } from '@/modules/audio/provider'
import RichText from '@/components/RichText'
import { tLabel } from '@/core/i18n'
import { LinkedMediaSideRail, LinkedMediaStoryRings } from '@/modules/content-bundles/components/LinkedMediaHub'
import type { FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import { formatDurationDisplay, getOccasionLabel } from '@/modules/videos/ui/helpers'
import {
  formatAudioDualDate,
  getAudioCoverUrl,
  getAudioFileUrl,
  getAudioHref,
} from '../helpers'
import { cn } from '@/core/utilities/ui'

interface AudioDetailClientProps {
  audio: Audio
  linkedContent?: FrontendLinkedContent | null
}

export const AudioDetailClient: React.FC<AudioDetailClientProps> = ({
  audio,
  linkedContent,
}) => {
  const { track, playing, current, duration, play, seek } = useAudio()
  const [copied, setCopied] = useState(false)
  const [transcriptExpanded, setTranscriptExpanded] = useState(false)

  const audioUrl = getAudioFileUrl(audio)
  const coverUrl = getAudioCoverUrl(audio)
  const href = getAudioHref(audio)
  const dates = formatAudioDualDate(audio)
  const occasionLabel = getOccasionLabel(audio.occasion)
  const durationLabel = formatDurationDisplay(audio.duration, audio.durationFormatted)

  const active = Boolean(audioUrl && track?.src === audioUrl)
  const isPlaying = active && playing

  const isLexicalDescription =
    audio.description &&
    typeof audio.description === 'object' &&
    'root' in audio.description

  const hasLinked = Boolean(linkedContent && linkedContent.totalCount > 0)

  const handleTogglePlay = () => {
    if (!audioUrl) return
    play({
      src: audioUrl,
      title: audio.title,
      href,
    })
  }

  const handleChapterClick = (seconds?: number | null) => {
    if (!audioUrl) return
    if (!active) {
      play({
        src: audioUrl,
        title: audio.title,
        href,
      })
    }
    if (typeof seconds === 'number' && seconds >= 0) {
      setTimeout(() => {
        seek(seconds)
      }, active ? 0 : 120)
    }
  }

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    })
  }

  return (
    <div className="container py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label={tLabel('Breadcrumb', 'مسار التصفح')}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Home className="h-3.5 w-3.5" />
          <span>{tLabel('Home', 'الرئيسية')}</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <Link
          href="/audio"
          className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {tLabel('Audio Library', 'المكتبة الصوتية')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <span className="max-w-xs truncate font-semibold text-foreground sm:max-w-md">
          {audio.title}
        </span>
      </nav>

      <div
        className={cn(
          'mx-auto',
          hasLinked
            ? 'max-w-6xl xl:grid xl:grid-cols-[minmax(0,1fr)_310px] xl:items-start xl:gap-8'
            : 'max-w-5xl',
        )}
      >
        <div className="min-w-0 space-y-8">
          {/* Hero Player Card */}
          <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-start">
              {/* Cover Art */}
              <div className="relative mx-auto aspect-square w-36 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted sm:w-44 md:mx-0">
                {coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={coverUrl}
                    alt={audio.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-muted text-muted-foreground">
                    <Headphones className="h-12 w-12" />
                  </div>
                )}
              </div>

              {/* Metadata & Player Controls */}
              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {occasionLabel && (
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                      {occasionLabel}
                    </span>
                  )}
                  {durationLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{durationLabel}</span>
                    </span>
                  )}
                  {audio.bitrate ? (
                    <span className="inline-flex items-center rounded-full border border-border bg-background px-2.5 py-1 font-mono text-xs tabular-nums text-muted-foreground">
                      {audio.bitrate} kbps
                    </span>
                  ) : null}
                </div>

                <h1 className="text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl">
                  {audio.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:text-sm">
                  {audio.speaker && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <Mic className="h-4 w-4 text-primary" />
                      <span>{audio.speaker}</span>
                    </span>
                  )}
                  {dates.hijri && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 opacity-70" />
                      <span>{dates.hijri}</span>
                    </span>
                  )}
                  {dates.gregorian && <span>{dates.gregorian}</span>}
                </div>

                {/* Action Buttons & Inline Seek */}
                <div className="space-y-4 pt-2">
                  <div className="flex flex-wrap items-center gap-3">
                    {audioUrl ? (
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-4 w-4" />
                            <span>{tLabel('Pause', 'إيقاف مؤقت')}</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 fill-current" />
                            <span>{tLabel('Play recording', 'تشغيل التسجيل')}</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex min-h-[44px] items-center rounded-xl border border-border bg-muted px-4 text-xs font-medium text-muted-foreground">
                        {tLabel('Audio file is currently unavailable', 'الملف الصوتي غير متوفر حالياً')}
                      </span>
                    )}

                    {audioUrl && (
                      <a
                        href={audioUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                      >
                        <Download className="h-4 w-4" />
                        <span>{tLabel('Download MP3', 'تحميل MP3')}</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-background px-4 text-xs font-bold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 text-primary" />
                          <span>{tLabel('Copied', 'تم النسخ')}</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-4 w-4" />
                          <span>{tLabel('Share', 'مشاركة')}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Live Seek Bar */}
                  {audioUrl && (
                    <div className="rounded-xl border border-border bg-background px-4 py-2">
                      <AudioSeek
                        current={active ? current : 0}
                        duration={active && duration > 0 ? duration : audio.duration || 0}
                        onSeek={(val) => {
                          if (!active) {
                            handleTogglePlay()
                            setTimeout(() => seek(val), 150)
                          } else {
                            seek(val)
                          }
                        }}
                        disabled={!active}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Mobile & Tablet: Interactive Story Rings */}
          {hasLinked && (
            <LinkedMediaStoryRings
              linked={linkedContent}
              currentCollection="audio"
              className="xl:hidden"
            />
          )}

          {/* Chapters / Timestamps */}
          {audio.chapters && audio.chapters.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <ListMusic className="h-4 w-4 text-primary" />
                <h2 className="text-base font-bold text-foreground sm:text-lg">
                  {tLabel('Chapters & Topics', 'فصول ومحاور التسجيل')}
                </h2>
              </div>

              <div className="divide-y divide-border rounded-xl border border-border bg-background">
                {audio.chapters.map((chapter, idx) => (
                  <button
                    key={chapter.id || idx}
                    type="button"
                    onClick={() => handleChapterClick(chapter.seconds)}
                    className="flex min-h-[44px] w-full items-start justify-between gap-4 px-4 py-3 text-start transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">{chapter.title}</p>
                      {chapter.description && (
                        <p className="mt-1 text-xs text-muted-foreground">{chapter.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg border border-border bg-muted px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-foreground">
                      {chapter.timestamp}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Description & Excerpt */}
          {(audio.excerpt || isLexicalDescription) && (
            <section className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
              <h2 className="text-base font-bold text-foreground sm:text-lg">
                {tLabel('Overview & Details', 'نبذة وتفاصيل')}
              </h2>
              {audio.excerpt && (
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {audio.excerpt}
                </p>
              )}
              {isLexicalDescription && audio.description && (
                <div className="prose max-w-none text-sm leading-relaxed dark:prose-invert sm:text-base">
                  <RichText data={audio.description as any} enableGutter={false} />
                </div>
              )}
            </section>
          )}

          {/* Full Transcript */}
          {audio.transcript && audio.transcript.trim() && (
            <section className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <h2 className="text-base font-bold text-foreground sm:text-lg">
                    {tLabel('Transcript', 'التفريغ النصي')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTranscriptExpanded((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>
                    {transcriptExpanded
                      ? tLabel('Collapse transcript', 'طي النص')
                      : tLabel('Show full transcript', 'عرض التفريغ كاملاً')}
                  </span>
                  {transcriptExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div
                className={cn(
                  'whitespace-pre-line text-sm leading-loose text-foreground/90 sm:text-base',
                  !transcriptExpanded && 'line-clamp-6',
                )}
              >
                {audio.transcript}
              </div>
            </section>
          )}
        </div>

        {/* Desktop Sticky Event Attachments Rail */}
        {hasLinked && (
          <aside className="hidden xl:sticky xl:top-24 xl:block">
            <LinkedMediaSideRail linked={linkedContent} currentCollection="audio" />
          </aside>
        )}
      </div>
    </div>
  )
}
