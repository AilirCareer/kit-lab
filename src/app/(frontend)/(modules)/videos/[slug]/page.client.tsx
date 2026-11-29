'use client'

import React, { useState, useCallback, useTransition, useRef, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Share2,
  Download,
  Calendar,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Home,
  RotateCcw,
} from 'lucide-react'
import type { Video, VideoSeries } from '@/payload-types'
import { VideoPlayer } from '@/modules/videos/ui/components/VideoPlayer'
import { SeriesPlaylistPanel } from '@/modules/videos/ui/components/SeriesPlaylistPanel'
import { UpNextVideoList } from '@/modules/videos/ui/components/UpNextVideoList'
import { RelatedContentShelf } from '@/modules/videos/ui/components/RelatedContentShelf'
import {
  LinkedMediaSideRail,
  LinkedMediaStoryRings,
} from '@/modules/content-bundles/components/LinkedMediaHub'
import type { FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import RichText from '@/components/RichText'
import {
  getVideoHref,
  getSeriesHref,
  getVideoMediaUrl,
  getVideoHlsUrl,
  parseVideoHlsVariants,
  getVideoDownloadVariants,
  getVideoMaxQualityBadge,
  getVideoThumbnailUrl,
  formatVideoDualDate,
  getOccasionLabel,
} from '@/modules/videos/ui/helpers'
import {
  getVideoProgress,
  readAllWatchProgress,
  removeVideoProgress,
  parseStartTimeParam,
  formatSecondsClock,
  type WatchProgressEntry,
} from '@/modules/videos/ui/watchHistory'
import { formatBytes } from '@/core/storage/r2DirectUpload'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface WatchVideoClientProps {
  video: Video
  series: VideoSeries | null
  seriesEpisodes: Video[]
  recommendedVideos: Video[]
  linkedContent?: FrontendLinkedContent | null
}

function hasLexicalText(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false
  const record = node as Record<string, unknown>
  if (typeof record.text === 'string' && record.text.trim().length > 0) {
    return true
  }
  if ('root' in record && hasLexicalText(record.root)) {
    return true
  }
  if (Array.isArray(record.children)) {
    return record.children.some((child) => hasLexicalText(child))
  }
  return false
}

export default function WatchVideoClient({
  video,
  series,
  seriesEpisodes,
  recommendedVideos,
  linkedContent,
}: WatchVideoClientProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  // Player & stage state
  const [isTheater, setIsTheater] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [autoPlayNext, setAutoPlayNext] = useState(true)
  const [initialSeekTime, setInitialSeekTime] = useState<number | null>(null)
  const [resumedFromSeconds, setResumedFromSeconds] = useState<number | null>(null)
  const [seekCommand, setSeekCommand] = useState<{ seconds: number; nonce: number } | null>(null)
  const [currentPlaybackSeconds, setCurrentPlaybackSeconds] = useState(0)
  const [progressMap, setProgressMap] = useState<Record<number, WatchProgressEntry>>({})

  // Description & action menus state
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false)
  const [isDescriptionOverflowing, setIsDescriptionOverflowing] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [showDownloadMenu, setShowDownloadMenu] = useState(false)
  const [includeTimestamp, setIncludeTimestamp] = useState(false)
  const [baseUrl, setBaseUrl] = useState('')
  const [canNativeShare, setCanNativeShare] = useState(false)

  const actionsContainerRef = useRef<HTMLDivElement>(null)
  const descriptionContentRef = useRef<HTMLDivElement>(null)

  // Client-only URL ?t= & localStorage resume bootstrap
  useEffect(() => {
    setIsPlaying(false)
    setCurrentPlaybackSeconds(0)
    setIncludeTimestamp(false)
    setIsDescriptionExpanded(false)

    if (typeof window !== 'undefined') {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`
      setBaseUrl(cleanUrl)

      const tParam = new URLSearchParams(window.location.search).get('t')
      const parsedStart = parseStartTimeParam(tParam)

      if (parsedStart !== null && parsedStart > 0) {
        setInitialSeekTime(parsedStart)
        setResumedFromSeconds(null)
      } else {
        const saved = getVideoProgress(video.id)
        if (saved && saved.currentTime >= 5 && saved.progress < 95) {
          setInitialSeekTime(saved.currentTime)
          setResumedFromSeconds(Math.floor(saved.currentTime))
        } else {
          setInitialSeekTime(null)
          setResumedFromSeconds(null)
        }
      }
    }

    setProgressMap(readAllWatchProgress())

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      setCanNativeShare(true)
    }
  }, [video.id, video.slug])

  // Close Share / Download menus on outside click or Escape
  useEffect(() => {
    if (!showShareMenu && !showDownloadMenu) return

    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      if (actionsContainerRef.current && !actionsContainerRef.current.contains(e.target as Node)) {
        setShowShareMenu(false)
        setShowDownloadMenu(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowShareMenu(false)
        setShowDownloadMenu(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDownOutside)
    document.addEventListener('touchstart', handlePointerDownOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside)
      document.removeEventListener('touchstart', handlePointerDownOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [showShareMenu, showDownloadMenu])

  // Media URLs & metadata
  const hlsUrl = getVideoHlsUrl(video)
  const hlsVariants = parseVideoHlsVariants(video)
  const downloadVariants = getVideoDownloadVariants(video)
  const maxQualityBadge = getVideoMaxQualityBadge(video)
  const videoMediaUrl = getVideoMediaUrl(video)
  const posterUrl = getVideoThumbnailUrl(video)
  const dates = formatVideoDualDate(video)
  const occasionLabel = getOccasionLabel(video.occasion)

  // Previous & Next episodes inside series
  const currentEpIndex = seriesEpisodes.findIndex((ep) => ep.id === video.id)
  const prevEpisode = currentEpIndex > 0 ? seriesEpisodes[currentEpIndex - 1] : null
  const nextEpisode =
    currentEpIndex >= 0 && currentEpIndex < seriesEpisodes.length - 1
      ? seriesEpisodes[currentEpIndex + 1]
      : null

  const handleNextEpisode = useCallback(() => {
    if (autoPlayNext && nextEpisode) {
      startTransition(() => {
        router.push(getVideoHref(nextEpisode))
      })
    }
  }, [autoPlayNext, nextEpisode, router])

  const handleTimeUpdateSeconds = useCallback((seconds: number) => {
    setCurrentPlaybackSeconds(Math.floor(seconds))
  }, [])

  const handleRestartFromBeginning = () => {
    removeVideoProgress(video.id)
    setResumedFromSeconds(null)
    setInitialSeekTime(0)
    setSeekCommand({ seconds: 0, nonce: Date.now() })
    setProgressMap(readAllWatchProgress())
  }

  // Share URL with optional ?t= timestamp
  const activeShareUrl = useMemo(() => {
    const fallbackUrl =
      baseUrl ||
      (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '')
    if (!fallbackUrl) return ''
    if (includeTimestamp && currentPlaybackSeconds >= 5) {
      return `${fallbackUrl}?t=${Math.floor(currentPlaybackSeconds)}`
    }
    return fallbackUrl
  }, [baseUrl, includeTimestamp, currentPlaybackSeconds])

  const handleCopyLink = () => {
    const targetUrl = activeShareUrl || (typeof window !== 'undefined' ? window.location.href : '')
    if (!targetUrl) return
    navigator.clipboard.writeText(targetUrl).then(() => {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2500)
    })
  }

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return
    try {
      await navigator.share({
        title: video.title,
        url: activeShareUrl || window.location.href,
      })
      setShowShareMenu(false)
    } catch {
      // User cancelled or share failed
    }
  }

  const shareTitle = encodeURIComponent(video.title)
  const shareEncodedUrl = encodeURIComponent(activeShareUrl)
  const shareWhatsapp = `https://api.whatsapp.com/send?text=${shareTitle}%20${shareEncodedUrl}`
  const shareTelegram = `https://t.me/share/url?url=${shareEncodedUrl}&text=${shareTitle}`
  const shareTwitter = `https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareEncodedUrl}`

  const hasSeries = Boolean(series && seriesEpisodes.length > 0)
  const hasLinked = Boolean(linkedContent && linkedContent.totalCount > 0)
  const hasRecommended = recommendedVideos.length > 0
  const hasBodySidebar = isTheater ? Boolean(hasSeries || hasRecommended || hasLinked) : hasLinked

  // Description & tags visibility checks
  const hasExcerpt = Boolean(video.excerpt && video.excerpt.trim().length > 0)
  const isLexicalDescription = Boolean(
    video.description &&
      typeof video.description === 'object' &&
      'root' in video.description &&
      hasLexicalText(video.description),
  )
  const hasTagsOrTopics = Boolean(
    (video.tags && video.tags.length > 0) || (video.topics && video.topics.length > 0),
  )
  const hasDetailsCard = hasExcerpt || isLexicalDescription || hasTagsOrTopics

  // Measure real overflow of description text
  useEffect(() => {
    if (!hasExcerpt && !isLexicalDescription) {
      setIsDescriptionOverflowing(false)
      return
    }
    const el = descriptionContentRef.current
    if (!el) return

    const checkOverflow = () => {
      setIsDescriptionOverflowing(el.scrollHeight > 152)
    }

    checkOverflow()
    const rafId = requestAnimationFrame(checkOverflow)
    window.addEventListener('resize', checkOverflow)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', checkOverflow)
    }
  }, [video.id, hasExcerpt, isLexicalDescription])

  const focusRingClass =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Stage (uses `contents` on mobile so sticky player spans page scroll) */}
      <div className="contents lg:block lg:border-b lg:border-border lg:bg-muted/30">
        <div className="contents lg:container lg:mx-auto lg:block lg:px-4 lg:py-5">
          {/* Breadcrumbs & Series Prev/Next Strip */}
          <div className="border-b border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground lg:mb-4 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <nav
                aria-label={tLabel('Breadcrumb', 'مسار التصفح')}
                className="flex min-w-0 flex-wrap items-center gap-1.5"
              >
                <Link
                  href="/"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-sm text-muted-foreground transition-colors hover:text-foreground',
                    focusRingClass,
                  )}
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>{tLabel('Home', 'الرئيسية')}</span>
                </Link>
                <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground rtl:rotate-180" />
                <Link
                  href="/videos"
                  className={cn(
                    'rounded-sm text-muted-foreground transition-colors hover:text-foreground',
                    focusRingClass,
                  )}
                >
                  {tLabel('Video Library', 'المكتبة المرئية')}
                </Link>
                {series ? (
                  <>
                    <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground rtl:rotate-180" />
                    <Link
                      href={getSeriesHref(series)}
                      className={cn(
                        'max-w-[200px] truncate rounded-sm font-medium text-foreground transition-colors hover:text-primary sm:max-w-xs',
                        focusRingClass,
                      )}
                    >
                      {series.title}
                    </Link>
                  </>
                ) : occasionLabel ? (
                  <>
                    <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground rtl:rotate-180" />
                    <span className="truncate font-medium text-foreground">{occasionLabel}</span>
                  </>
                ) : null}
              </nav>

              {hasSeries && (prevEpisode || nextEpisode) && (
                <div className="flex shrink-0 items-center gap-1.5">
                  {prevEpisode ? (
                    <Link
                      href={getVideoHref(prevEpisode)}
                      className={cn(
                        'inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-card-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                    >
                      <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                      <span>{tLabel('Previous', 'السابق')}</span>
                    </Link>
                  ) : null}
                  {nextEpisode ? (
                    <Link
                      href={getVideoHref(nextEpisode)}
                      className={cn(
                        'inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-card-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                    >
                      <span>{tLabel('Next', 'التالي')}</span>
                      <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </Link>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* Stage Grid: 8/4 split on desktop in normal mode, full width in Theater mode */}
          <div
            className={cn(
              'contents',
              isTheater ? 'lg:block' : 'lg:grid lg:grid-cols-12 lg:items-start lg:gap-6',
            )}
          >
            {/* Single VideoPlayer instance (sticky on mobile while playing) */}
            <div
              className={cn(
                'w-full bg-black lg:bg-transparent',
                isPlaying
                  ? 'sticky top-0 z-30 shadow-md lg:static lg:z-auto lg:shadow-none'
                  : 'relative',
                isTheater ? 'lg:mx-auto lg:max-w-[1600px]' : 'lg:col-span-8',
              )}
            >
              <VideoPlayer
                videoId={video.id}
                videoSlug={video.slug}
                videoUrl={videoMediaUrl}
                hlsUrl={hlsUrl}
                hlsVariants={hlsVariants}
                externalUrl={video.externalVideoUrl}
                posterUrl={posterUrl}
                title={video.title}
                initialTime={initialSeekTime}
                seekCommand={seekCommand}
                onTimeUpdateSeconds={handleTimeUpdateSeconds}
                onPlayingChange={setIsPlaying}
                isTheater={isTheater}
                onToggleTheater={() => setIsTheater((prev) => !prev)}
                onNextEpisode={nextEpisode ? handleNextEpisode : undefined}
              />
            </div>

            {/* Desktop 4-col Stage Rail (Normal mode only) */}
            {!isTheater && (hasSeries || hasRecommended) && (
              <div className="hidden lg:col-span-4 lg:block">
                {hasSeries && series ? (
                  <SeriesPlaylistPanel
                    variant="stage"
                    series={series}
                    episodes={seriesEpisodes}
                    currentVideoId={video.id}
                    autoPlayNext={autoPlayNext}
                    onToggleAutoPlayNext={setAutoPlayNext}
                    progressMap={progressMap}
                  />
                ) : (
                  <UpNextVideoList
                    variant="stage"
                    videos={recommendedVideos}
                    progressMap={progressMap}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Details and Below-Stage Body */}
      <div className="container mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Main Column: Title, actions, mobile series bar, description */}
          <div
            className={cn(
              hasBodySidebar ? 'lg:col-span-8' : 'max-w-4xl lg:col-span-12',
              'space-y-6',
            )}
          >
            {/* Title & Metadata Header */}
            <div className="space-y-3">
              {/* Badges Row */}
              {(series || occasionLabel || maxQualityBadge || resumedFromSeconds !== null) && (
                <div className="flex flex-wrap items-center gap-2">
                  {series && (
                    <Link
                      href={getSeriesHref(series)}
                      className={cn(
                        'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-bold text-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                    >
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      <span>{series.title}</span>
                      {video.episodeNumber && (
                        <span className="font-mono tabular-nums">
                          {tLabel(`(Ep. ${video.episodeNumber})`, `(الحلقة ${video.episodeNumber})`)}
                        </span>
                      )}
                    </Link>
                  )}

                  {occasionLabel && (
                    <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                      {occasionLabel}
                    </span>
                  )}

                  {maxQualityBadge === '4K' && (
                    <span className="rounded-md bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground">
                      4K
                    </span>
                  )}

                  {resumedFromSeconds !== null && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
                      <span>
                        {tLabel('Resumed from ', 'تمت المتابعة من ')}
                        <span className="font-mono font-bold tabular-nums text-foreground">
                          {formatSecondsClock(resumedFromSeconds)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleRestartFromBeginning}
                        className={cn(
                          'inline-flex min-h-[32px] items-center gap-1 rounded-md px-1.5 font-bold text-primary hover:underline',
                          focusRingClass,
                        )}
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{tLabel('From start', 'من البداية')}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Title */}
              <h1 className="text-xl font-black leading-snug text-foreground sm:text-2xl md:text-3xl">
                {video.title}
              </h1>

              {/* Date, views, actions bar */}
              <div className="flex flex-col gap-3 border-b border-border pb-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 shrink-0 text-primary" />
                    <span>{dates.combined || tLabel('Date unspecified', 'تاريخ التسجيل غير محدد')}</span>
                  </div>

                  {video.durationFormatted && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span className="font-mono tabular-nums">{video.durationFormatted}</span>
                      </div>
                    </>
                  )}

                  {video.views ? (
                    <>
                      <span>•</span>
                      <span className="font-mono tabular-nums">
                        {tLabel(`${video.views} views`, `${video.views} مشاهدة`)}
                      </span>
                    </>
                  ) : null}
                </div>

                {/* Action Buttons: Share & Download */}
                <div ref={actionsContainerRef} className="relative flex shrink-0 items-center gap-2">
                  {(showShareMenu || showDownloadMenu) && (
                    <div
                      className="fixed inset-0 z-40 bg-black/50 sm:hidden"
                      aria-hidden="true"
                      onClick={() => {
                        setShowShareMenu(false)
                        setShowDownloadMenu(false)
                      }}
                    />
                  )}

                  {/* Share Button & Popover / Mobile Sheet */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setShowShareMenu((prev) => !prev)
                        setShowDownloadMenu(false)
                      }}
                      className={cn(
                        'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-card-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                      aria-label={tLabel('Share video', 'مشاركة الفيديو')}
                      aria-expanded={showShareMenu}
                      aria-haspopup="menu"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{tLabel('Share', 'مشاركة')}</span>
                    </button>

                    {showShareMenu && (
                      <div
                        role="menu"
                        className="fixed inset-x-4 bottom-4 z-50 max-h-[75dvh] overflow-y-auto rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-md sm:absolute sm:inset-auto sm:end-0 sm:top-full sm:z-30 sm:mt-2 sm:w-64 sm:p-2"
                      >
                        <div className="mb-1.5 flex items-center justify-between border-b border-border px-2 pb-2 pt-0.5 sm:border-b-0 sm:pb-1">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {tLabel('Share video via:', 'مشاركة الفيديو عبر:')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowShareMenu(false)}
                            aria-label={tLabel('Close share menu', 'إغلاق قائمة المشاركة')}
                            className={cn(
                              'flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden',
                              focusRingClass,
                            )}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Optional Start-at-Current-Timestamp Checkbox */}
                        {currentPlaybackSeconds >= 5 && (
                          <label className="mb-2 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                            <input
                              type="checkbox"
                              checked={includeTimestamp}
                              onChange={(e) => setIncludeTimestamp(e.target.checked)}
                              className="h-4 w-4 rounded border-border accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                            <span className="flex-1">
                              {tLabel('Start at current time', 'البدء عند التوقيت الحالي')}
                            </span>
                            <span className="font-mono text-[11px] font-bold tabular-nums text-primary">
                              {formatSecondsClock(currentPlaybackSeconds)}
                            </span>
                          </label>
                        )}

                        <div className="space-y-1">
                          {canNativeShare && (
                            <button
                              type="button"
                              onClick={handleNativeShare}
                              className={cn(
                                'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-popover-foreground transition-colors hover:bg-accent',
                                focusRingClass,
                              )}
                            >
                              <span>
                                {tLabel('Share via device apps', 'مشاركة عبر تطبيقات الجهاز')}
                              </span>
                              <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleCopyLink}
                            className={cn(
                              'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-popover-foreground transition-colors hover:bg-accent',
                              focusRingClass,
                            )}
                          >
                            <span>{tLabel('Copy video link', 'نسخ رابط الفيديو')}</span>
                            {copiedLink ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                                <Check className="h-3.5 w-3.5" />
                                <span>{tLabel('Copied', 'تم النسخ')}</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                {tLabel('Link', 'رابط')}
                              </span>
                            )}
                          </button>
                          <a
                            href={shareWhatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setShowShareMenu(false)}
                            className={cn(
                              'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-popover-foreground transition-colors hover:bg-accent',
                              focusRingClass,
                            )}
                          >
                            <span>{tLabel('WhatsApp', 'واتساب (WhatsApp)')}</span>
                          </a>
                          <a
                            href={shareTelegram}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setShowShareMenu(false)}
                            className={cn(
                              'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-popover-foreground transition-colors hover:bg-accent',
                              focusRingClass,
                            )}
                          >
                            <span>{tLabel('Telegram', 'تيليجرام (Telegram)')}</span>
                          </a>
                          <a
                            href={shareTwitter}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setShowShareMenu(false)}
                            className={cn(
                              'flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-popover-foreground transition-colors hover:bg-accent',
                              focusRingClass,
                            )}
                          >
                            <span>{tLabel('X / Twitter', 'منصة إكس (X / Twitter)')}</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Download Button / Multi-Quality Menu */}
                  {downloadVariants.length > 1 ? (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDownloadMenu((prev) => !prev)
                          setShowShareMenu(false)
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-card-foreground transition-colors hover:bg-accent',
                          focusRingClass,
                        )}
                        title={tLabel('Choose download quality', 'اختيار دقة التحميل')}
                        aria-label={tLabel('Download video', 'تحميل الفيديو')}
                        aria-expanded={showDownloadMenu}
                        aria-haspopup="menu"
                      >
                        <Download className="h-4 w-4" />
                        <span>{tLabel('Download', 'تحميل')}</span>
                        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                      </button>

                      {showDownloadMenu && (
                        <div
                          role="menu"
                          className="fixed inset-x-4 bottom-4 z-50 max-h-[75dvh] overflow-y-auto rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-md sm:absolute sm:inset-auto sm:end-0 sm:top-full sm:z-30 sm:mt-2 sm:w-64 sm:p-2"
                        >
                          <div className="mb-1.5 flex items-center justify-between border-b border-border px-2 pb-2 pt-0.5">
                            <span className="text-xs font-semibold text-muted-foreground">
                              {tLabel('Select download quality (MP4):', 'اختر جودة التحميل (MP4):')}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowDownloadMenu(false)}
                              aria-label={tLabel('Close download menu', 'إغلاق قائمة التحميل')}
                              className={cn(
                                'flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden',
                                focusRingClass,
                              )}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="space-y-1">
                            {downloadVariants.map((opt) => (
                              <a
                                key={`${opt.quality}-${opt.url}`}
                                href={opt.url}
                                download={opt.downloadFilename || true}
                                title={opt.downloadFilename || opt.label}
                                onClick={() => setShowDownloadMenu(false)}
                                className={cn(
                                  'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-popover-foreground transition-colors hover:bg-accent',
                                  focusRingClass,
                                )}
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={cn(
                                      'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                                      opt.quality === '4K'
                                        ? 'bg-primary text-primary-foreground'
                                        : 'border border-border bg-muted text-foreground',
                                    )}
                                  >
                                    {opt.quality}
                                  </span>
                                  <span>{opt.label}</span>
                                </span>
                                {opt.filesize ? (
                                  <span className="font-mono text-[10px] text-muted-foreground">
                                    {formatBytes(opt.filesize)}
                                  </span>
                                ) : null}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : downloadVariants.length === 1 ? (
                    <a
                      href={downloadVariants[0]!.url}
                      download={downloadVariants[0]!.downloadFilename || true}
                      className={cn(
                        'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-card-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                      title={
                        downloadVariants[0]!.downloadFilename ||
                        tLabel('Download original video', 'تحميل ملف الفيديو الأصلي')
                      }
                    >
                      <Download className="h-4 w-4" />
                      <span>{tLabel('Download', 'تحميل')}</span>
                    </a>
                  ) : videoMediaUrl && !hlsUrl ? (
                    <a
                      href={videoMediaUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-card-foreground transition-colors hover:bg-accent',
                        focusRingClass,
                      )}
                      title={tLabel('Download original video', 'تحميل ملف الفيديو الأصلي')}
                    >
                      <Download className="h-4 w-4" />
                      <span>{tLabel('Download', 'تحميل')}</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Mobile Collapsed Series Playlist Bar (prevents nested scroll trap) */}
            {hasSeries && series && (
              <div className="lg:hidden">
                <SeriesPlaylistPanel
                  variant="card"
                  defaultMobileCollapsed={true}
                  series={series}
                  episodes={seriesEpisodes}
                  currentVideoId={video.id}
                  autoPlayNext={autoPlayNext}
                  onToggleAutoPlayNext={setAutoPlayNext}
                  progressMap={progressMap}
                />
              </div>
            )}

            {/* Simple Clean Description Card (only rendered when content or tags exist) */}
            {hasDetailsCard && (
              <div className="rounded-2xl border border-border bg-card p-5 text-card-foreground">
                {(hasExcerpt || isLexicalDescription) && (
                  <>
                    <div
                      ref={descriptionContentRef}
                      className={cn(
                        'overflow-hidden transition-all duration-300',
                        !isDescriptionExpanded && isDescriptionOverflowing && 'max-h-36',
                      )}
                    >
                      {hasExcerpt && (
                        <p className="mb-3 text-sm font-semibold leading-relaxed text-card-foreground">
                          {video.excerpt}
                        </p>
                      )}

                      {isLexicalDescription && video.description && (
                        <RichText
                          data={video.description as any}
                          className="text-sm leading-relaxed"
                        />
                      )}
                    </div>

                    {isDescriptionOverflowing && (
                      <button
                        type="button"
                        onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                        className={cn(
                          'mt-3 inline-flex min-h-[40px] items-center gap-1 rounded-md px-2 text-xs font-bold text-primary hover:underline',
                          focusRingClass,
                        )}
                      >
                        <span>
                          {isDescriptionExpanded
                            ? tLabel('Show less', 'عرض أقل')
                            : tLabel('Show more details', 'عرض المزيد من التفاصيل')}
                        </span>
                        {isDescriptionExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </>
                )}

                {/* Tags & Topics Row (Always visible upfront when present) */}
                {hasTagsOrTopics && (
                  <div
                    className={cn(
                      'flex flex-wrap items-center gap-1.5',
                      (hasExcerpt || isLexicalDescription) && 'mt-4 border-t border-border pt-4',
                    )}
                  >
                    <span className="me-1 text-xs font-semibold text-muted-foreground">
                      {tLabel('Keywords:', 'الكلمات الدلالية:')}
                    </span>
                    {(video.tags || []).slice(0, 10).map((t, idx) => (
                      <Link
                        key={idx}
                        href={`/videos?q=${encodeURIComponent(t.tag || '')}`}
                        className={cn(
                          'inline-flex min-h-[32px] items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                          focusRingClass,
                        )}
                      >
                        #{t.tag}
                      </Link>
                    ))}
                    {(video.topics || []).slice(0, 10).map((tp, idx) => (
                      <Link
                        key={`topic-${idx}`}
                        href={`/videos?q=${encodeURIComponent(tp.topic || '')}`}
                        className={cn(
                          'inline-flex min-h-[32px] items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                          focusRingClass,
                        )}
                      >
                        {tp.topic}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Body Sticky Sidebar on Desktop (Theater rail or LinkedMedia) */}
          {hasBodySidebar && (
            <div className="hidden lg:col-span-4 lg:row-span-2 lg:block">
              <div className="space-y-6 lg:sticky lg:top-20">
                {isTheater && hasSeries && series && (
                  <SeriesPlaylistPanel
                    variant="card"
                    series={series}
                    episodes={seriesEpisodes}
                    currentVideoId={video.id}
                    autoPlayNext={autoPlayNext}
                    onToggleAutoPlayNext={setAutoPlayNext}
                    progressMap={progressMap}
                  />
                )}
                {isTheater && !hasSeries && hasRecommended && (
                  <UpNextVideoList
                    variant="card"
                    videos={recommendedVideos}
                    progressMap={progressMap}
                  />
                )}
                {hasLinked && (
                  <LinkedMediaSideRail linked={linkedContent} currentCollection="videos" />
                )}
              </div>
            </div>
          )}

          {/* Mobile/Tablet Story Rings + Related Content Shelves */}
          <div
            className={cn(
              hasBodySidebar ? 'lg:col-span-8' : 'lg:col-span-12',
              'space-y-6 pt-2',
            )}
          >
            {hasLinked && (
              <LinkedMediaStoryRings
                linked={linkedContent}
                currentCollection="videos"
                className="lg:hidden"
              />
            )}
            <RelatedContentShelf
              recommendedVideos={recommendedVideos}
              relatedPosts={video.relatedPosts}
              relatedBooks={video.relatedBooks}
              hideRecommendedOnDesktop={!hasSeries}
              progressMap={progressMap}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
