'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ErrorData, Events } from 'hls.js'
import {
  MediaPlayer,
  MediaProvider,
  Menu,
  Poster,
  Tooltip,
  isHLSProvider,
  useMediaRemote,
  useMediaState,
  type MediaPlayerInstance,
  type MediaPlayerProps,
  type MediaProviderAdapter,
  type PlayerSrc,
} from '@vidstack/react'
import {
  DefaultTooltip,
  DefaultVideoLayout,
  defaultLayoutIcons,
  useDefaultLayoutContext,
  type DefaultLayoutTranslations,
} from '@vidstack/react/player/layouts/default'
import '@vidstack/react/player/styles/default/theme.css'
import '@vidstack/react/player/styles/default/layouts/video.css'
import '../vidstack.css'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Tv,
} from 'lucide-react'
import { extractYouTubeId, youtubeEmbedUrl } from '@/modules/videos/blocks/VideoSection/shared/youtube'
import { sortHlsVariantsDescending, type HlsVariantInfo } from '@/modules/videos/lib/hlsParser'
import { saveVideoProgress } from '@/modules/videos/ui/watchHistory'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

export interface VideoPlayerProps {
  videoId?: number
  videoSlug?: string | null
  videoUrl?: string | null
  hlsUrl?: string | null
  hlsVariants?: HlsVariantInfo[] | null
  externalUrl?: string | null
  posterUrl?: string | null
  title: string
  initialTime?: number | null
  seekCommand?: { seconds: number; nonce: number } | null
  onTimeUpdateSeconds?: (currentTime: number, duration: number) => void
  onPlayingChange?: (playing: boolean) => void
  onNextEpisode?: () => void
  isTheater?: boolean
  onToggleTheater?: () => void
  className?: string
}

const ARABIC_TRANSLATIONS: Partial<DefaultLayoutTranslations> = {
  Announcements: 'الإعلانات',
  Accessibility: 'إمكانية الوصول',
  AirPlay: 'AirPlay',
  Audio: 'الصوت',
  Auto: 'تلقائي',
  Boost: 'تضخيم الصوت',
  Captions: 'الترجمة',
  'Caption Styles': 'تنسيق الترجمة',
  'Captions look like this': 'معاينة شكل الترجمة',
  Chapters: 'الفصول',
  'Closed-Captions Off': 'إيقاف الترجمة',
  'Closed-Captions On': 'تشغيل الترجمة',
  Connected: 'متصل',
  Continue: 'متابعة',
  Connecting: 'جاري الاتصال',
  Default: 'افتراضي',
  Disabled: 'معطل',
  Disconnected: 'غير متصل',
  'Display Background': 'خلفية العرض',
  Download: 'تحميل',
  'Enter Fullscreen': 'ملء الشاشة',
  'Enter PiP': 'صورة داخل صورة',
  'Exit Fullscreen': 'الخروج من ملء الشاشة',
  'Exit PiP': 'إغلاق صورة داخل صورة',
  Font: 'الخط',
  Family: 'نوع الخط',
  Fullscreen: 'ملء الشاشة',
  'Google Cast': 'Google Cast',
  'Keyboard Animations': 'مؤثرات لوحة المفاتيح',
  LIVE: 'مباشر',
  Loop: 'تكرار',
  Mute: 'كتم الصوت',
  Normal: 'عادي',
  Off: 'إيقاف',
  Pause: 'إيقاف مؤقت',
  Play: 'تشغيل',
  Playback: 'التشغيل',
  PiP: 'صورة داخل صورة',
  Quality: 'الجودة',
  Replay: 'إعادة التشغيل',
  Reset: 'إعادة ضبط',
  'Seek Backward': 'تراجع 10 ثوانٍ',
  'Seek Forward': 'تقديم 10 ثوانٍ',
  Seek: 'التقدم في الفيديو',
  Settings: 'الإعدادات',
  'Skip To Live': 'الانتقال للبث المباشر',
  Speed: 'سرعة التشغيل',
  Size: 'الحجم',
  Color: 'اللون',
  Opacity: 'الشفافية',
  Shadow: 'الظل',
  Text: 'النص',
  'Text Background': 'خلفية النص',
  Track: 'المسار',
  Unmute: 'إلغاء كتم الصوت',
  Volume: 'مستوى الصوت',
}

const KNOWN_VIDEO_EXT_RE = /\.(mp4|og[gv]|webm|mov|m4v)(#t=[,\d+]+)?($|\?)/i

function isM3u8Url(url?: string | null): boolean {
  return Boolean(url && /\.m3u8(?:\?|$)/i.test(url.trim()))
}

function detectPreferNativeHls(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false

  const video = document.createElement('video')
  const canPlayNative =
    typeof video.canPlayType === 'function' &&
    video.canPlayType('application/vnd.apple.mpegurl') !== ''
  if (!canPlayNative) return false

  const ua = navigator.userAgent || ''
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const lacksStandardMediaSource = !('MediaSource' in window)

  return isIos || lacksStandardMediaSource
}

function isCorsSafeUrl(url?: string | null): boolean {
  if (!url) return false
  const trimmed = url.trim()
  if (trimmed.startsWith('/')) return true

  try {
    const parsed = new URL(trimmed)
    if (parsed.hostname.endsWith('.r2.dev')) return true
    if (typeof window !== 'undefined' && parsed.hostname === window.location.hostname) return true
    const r2Env = process.env.NEXT_PUBLIC_R2_PUBLIC_URL
    if (r2Env) {
      const r2Host = new URL(r2Env).hostname
      if (parsed.hostname === r2Host) return true
    }
  } catch {
    return false
  }

  return false
}

function toPlayerSrc(url: string): PlayerSrc {
  if (isM3u8Url(url)) {
    return { src: url, type: 'application/x-mpegurl' }
  }
  if (KNOWN_VIDEO_EXT_RE.test(url)) {
    return url
  }
  return { src: url, type: 'video/mp4' }
}

interface TheaterToggleButtonProps {
  isTheater: boolean
  onToggleTheater: () => void
}

const TheaterToggleButton: React.FC<TheaterToggleButtonProps> = ({
  isTheater,
  onToggleTheater,
}) => {
  const isFullscreen = useMediaState('fullscreen')
  if (isFullscreen) return null

  const label = isTheater
    ? tLabel('Standard view', 'وضع المشاهدة العادي')
    : tLabel('Theater mode (T)', 'وضع المسرح السينمائي (T)')

  return (
    <Tooltip.Root showDelay={500}>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          onClick={onToggleTheater}
          aria-label={tLabel('Theater mode', 'وضع المسرح')}
          aria-pressed={isTheater}
          className={cn(
            'vds-button hidden sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isTheater && 'bg-primary text-primary-foreground',
          )}
        >
          <Tv className="vds-icon h-5 w-5" />
        </button>
      </Tooltip.Trigger>
      <Tooltip.Content className="vds-tooltip-content" placement="top">
        {label}
      </Tooltip.Content>
    </Tooltip.Root>
  )
}

interface VideoSettingsMenuProps {
  variants?: HlsVariantInfo[]
  selectedVariantIndex?: number
  onSelectVariant?: (index: number) => void
}

const VideoSettingsMenu: React.FC<VideoSettingsMenuProps> = ({
  variants = [],
  selectedVariantIndex = -1,
  onSelectVariant,
}) => {
  const { isSmallLayout, menuContainer, noModal } = useDefaultLayoutContext()
  const remote = useMediaRemote()
  const playbackRate = useMediaState('playbackRate')
  const qualities = useMediaState('qualities')
  const canSetQuality = useMediaState('canSetQuality')
  const currentQuality = useMediaState('quality')
  const autoQuality = useMediaState('autoQuality')

  const playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2]
  const currentRateHint = playbackRate === 1 ? tLabel('Normal', 'عادي') : `${playbackRate}x`

  const hasHlsQualities = canSetQuality && qualities.length > 1
  const hasVariants = variants.length > 0
  const canChooseQuality = hasHlsQualities || hasVariants

  let currentQualityHint = tLabel('Auto', 'تلقائي')
  if (hasHlsQualities) {
    if (autoQuality) {
      currentQualityHint = currentQuality?.height
        ? tLabel(`Auto (${currentQuality.height}p)`, `تلقائي (${currentQuality.height}p)`)
        : tLabel('Auto', 'تلقائي')
    } else if (currentQuality?.height) {
      currentQualityHint = `${currentQuality.height}p`
    }
  } else if (hasVariants) {
    if (selectedVariantIndex >= 0 && variants[selectedVariantIndex]) {
      currentQualityHint = variants[selectedVariantIndex].quality
    } else {
      currentQualityHint = tLabel('Auto', 'تلقائي')
    }
  }

  const isCurrent4K = currentQualityHint.includes('4K') || currentQualityHint.includes('2160')

  const sortedHlsQualities = useMemo(() => {
    if (!hasHlsQualities) return []
    return [...qualities].sort((a, b) => b.height - a.height)
  }, [hasHlsQualities, qualities])

  const menuContent = (
    <Menu.Items
      className="vds-settings-menu-items vds-menu-items w-full max-w-[320px] sm:w-[280px] p-2 space-y-1"
      placement={noModal ? 'top end' : !isSmallLayout ? 'top end' : undefined}
      offset={!isSmallLayout ? 24 : 0}
    >
      {/* Mobile sheet drag handle and subtle title */}
      <div className="mx-auto mb-2 mt-1 h-1 w-10 rounded-full bg-muted-foreground/30 sm:hidden" />
      <div className="mb-1 flex items-center justify-between border-b border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground sm:hidden">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          <span>{tLabel('Playback Settings', 'إعدادات العرض')}</span>
        </span>
      </div>

      {/* 1. PLAYBACK SPEED SUBMENU */}
      <Menu.Root className="vds-speed-menu vds-menu w-full">
        <Menu.Button className="vds-menu-item group flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 transition-colors hover:bg-accent active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {/* Submenu Header Back Button (Visible when expanded) */}
          <span className="vds-menu-close-icon me-2 inline-flex items-center">
            <ChevronLeft className="h-4 w-4 text-muted-foreground rtl:rotate-180" />
          </span>

          {/* Collapsed Item: Start Icon + Label */}
          <div className="flex flex-1 items-center gap-2.5 text-start">
            <span className="vds-menu-item-icon inline-flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
              <Gauge className="h-4 w-4" />
            </span>
            <span className="vds-menu-item-label text-sm font-medium text-popover-foreground">
              {tLabel('Speed', 'سرعة التشغيل')}
            </span>
          </div>

          {/* Collapsed Item: End Hint + Chevron */}
          <div className="flex items-center gap-1.5">
            <span className="vds-menu-item-hint text-xs font-normal text-muted-foreground">
              {currentRateHint}
            </span>
            <span className="vds-menu-open-icon inline-flex items-center text-muted-foreground">
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </span>
          </div>
        </Menu.Button>

        <Menu.Items className="vds-menu-items space-y-1 p-1.5">
          <Menu.RadioGroup
            value={String(playbackRate)}
            onChange={(val) => {
              const num = parseFloat(val)
              if (Number.isFinite(num)) {
                remote.changePlaybackRate(num)
              }
            }}
          >
            {playbackRates.map((rate) => {
              const isSelected = playbackRate === rate
              const label = rate === 1 ? tLabel('Normal (1x)', 'عادي (1x)') : `${rate}x`
              return (
                <Menu.Radio
                  key={rate}
                  value={String(rate)}
                  className={cn(
                    'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'bg-primary font-semibold text-primary-foreground'
                      : 'text-popover-foreground hover:bg-accent',
                  )}
                >
                  <span className="vds-radio-label">{label}</span>
                  {isSelected ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="h-4 w-4" />
                  )}
                </Menu.Radio>
              )
            })}
          </Menu.RadioGroup>
        </Menu.Items>
      </Menu.Root>

      {/* 2. QUALITY SUBMENU (Only rendered when video has multiple streams or variants) */}
      {canChooseQuality && (
        <Menu.Root className="vds-quality-menu vds-menu w-full">
          <Menu.Button className="vds-menu-item group flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 transition-colors hover:bg-accent active:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {/* Submenu Header Back Button (Visible when expanded) */}
            <span className="vds-menu-close-icon me-2 inline-flex items-center">
              <ChevronLeft className="h-4 w-4 text-muted-foreground rtl:rotate-180" />
            </span>

            {/* Collapsed Item: Start Icon + Label */}
            <div className="flex flex-1 items-center gap-2.5 text-start">
              <span className="vds-menu-item-icon inline-flex h-7 w-7 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              <span className="vds-menu-item-label text-sm font-medium text-popover-foreground">
                {tLabel('Quality', 'الجودة')}
              </span>
            </div>

            {/* Collapsed Item: End Hint + Chevron */}
            <div className="flex items-center gap-1.5">
              <div className="vds-menu-item-hint flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                {isCurrent4K && (
                  <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground">
                    4K
                  </span>
                )}
                <span>{currentQualityHint}</span>
              </div>
              <span className="vds-menu-open-icon inline-flex items-center text-muted-foreground">
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </span>
            </div>
          </Menu.Button>

          <Menu.Items className="vds-menu-items space-y-1 p-1.5">
            {hasHlsQualities ? (
              // HLS Adaptive levels (Desktop / hls.js)
              <Menu.RadioGroup
                value={autoQuality ? '-1' : currentQuality ? String(qualities.indexOf(currentQuality)) : '-1'}
                onChange={(val) => {
                  const idx = parseInt(val, 10)
                  if (Number.isFinite(idx)) {
                    remote.changeQuality(idx)
                  }
                }}
              >
                {/* Auto Quality */}
                <Menu.Radio
                  value="-1"
                  className={cn(
                    'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    autoQuality
                      ? 'bg-primary font-semibold text-primary-foreground'
                      : 'text-popover-foreground hover:bg-accent',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{tLabel('Auto', 'تلقائي (Auto)')}</span>
                    {currentQuality?.height ? (
                      <span className="text-xs opacity-75">({currentQuality.height}p)</span>
                    ) : null}
                  </div>
                  {autoQuality ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="h-4 w-4" />
                  )}
                </Menu.Radio>

                {sortedHlsQualities.map((q) => {
                  const idx = qualities.indexOf(q)
                  const isSelected = !autoQuality && currentQuality === q
                  const is4K = q.height >= 2160
                  const isFHD = q.height === 1080
                  const isHD = q.height === 720

                  return (
                    <Menu.Radio
                      key={`${q.height}-${q.bitrate}-${idx}`}
                      value={String(idx)}
                      className={cn(
                        'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isSelected
                          ? 'bg-primary font-semibold text-primary-foreground'
                          : 'text-popover-foreground hover:bg-accent',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{q.height}p</span>
                        {is4K ? (
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              isSelected
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-primary text-primary-foreground',
                            )}
                          >
                            4K Ultra HD
                          </span>
                        ) : isFHD ? (
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              isSelected
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            FHD
                          </span>
                        ) : isHD ? (
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              isSelected
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            HD
                          </span>
                        ) : null}
                      </div>

                      {isSelected ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <span className="h-4 w-4" />
                      )}
                    </Menu.Radio>
                  )
                })}
              </Menu.RadioGroup>
            ) : hasVariants ? (
              // iOS native HLS / fallback variants
              <Menu.RadioGroup
                value={String(selectedVariantIndex)}
                onChange={(val) => {
                  const idx = parseInt(val, 10)
                  if (Number.isFinite(idx)) {
                    onSelectVariant?.(idx)
                  }
                }}
              >
                {/* Auto Variant */}
                <Menu.Radio
                  value="-1"
                  className={cn(
                    'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selectedVariantIndex === -1
                      ? 'bg-primary font-semibold text-primary-foreground'
                      : 'text-popover-foreground hover:bg-accent',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{tLabel('Auto', 'تلقائي (Auto)')}</span>
                  </div>
                  {selectedVariantIndex === -1 ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <span className="h-4 w-4" />
                  )}
                </Menu.Radio>

                {variants.map((v, idx) => {
                  const isSelected = selectedVariantIndex === idx
                  const is4K = v.quality === '4K'

                  return (
                    <Menu.Radio
                      key={`${v.quality}-${v.playlistFilename}-${idx}`}
                      value={String(idx)}
                      className={cn(
                        'flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isSelected
                          ? 'bg-primary font-semibold text-primary-foreground'
                          : 'text-popover-foreground hover:bg-accent',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span>{v.label}</span>
                        {is4K ? (
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              isSelected
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-primary text-primary-foreground',
                            )}
                          >
                            4K
                          </span>
                        ) : v.badge ? (
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              isSelected
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            {v.badge}
                          </span>
                        ) : null}
                      </div>

                      {isSelected ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <span className="h-4 w-4" />
                      )}
                    </Menu.Radio>
                  )
                })}
              </Menu.RadioGroup>
            ) : null}
          </Menu.Items>
        </Menu.Root>
      )}
    </Menu.Items>
  )

  return (
    <Menu.Root className="vds-settings-menu vds-menu">
      <DefaultTooltip
        content={tLabel('Settings', 'الإعدادات')}
        placement={isSmallLayout ? 'bottom' : 'top'}
      >
        <Menu.Button
          className="vds-menu-button vds-button group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={tLabel('Settings', 'الإعدادات')}
        >
          <Settings className="vds-icon h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
        </Menu.Button>
      </DefaultTooltip>
      {noModal || !isSmallLayout ? (
        menuContent
      ) : (
        <Menu.Portal container={menuContainer} className="vds-video-layout">
          {menuContent}
        </Menu.Portal>
      )}
    </Menu.Root>
  )
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoId,
  videoSlug,
  videoUrl,
  hlsUrl,
  hlsVariants,
  externalUrl,
  posterUrl,
  title,
  initialTime = null,
  seekCommand = null,
  onTimeUpdateSeconds,
  onPlayingChange,
  onNextEpisode,
  isTheater = false,
  onToggleTheater,
  className,
}) => {
  const playerRef = useRef<MediaPlayerInstance>(null)
  const pendingRestoreRef = useRef<{
    time: number
    rate: number
    shouldPlay: boolean
  } | null>(null)
  const hasAppliedInitialSeekRef = useRef(false)
  const lastSavedAtRef = useRef(0)
  const lastReportedSecondRef = useRef(-1)

  const [mounted, setMounted] = useState(false)
  const [preferNativeHls, setPreferNativeHls] = useState(false)
  const [selectedVariantIndex, setSelectedVariantIndex] = useState<number>(-1)
  const [useMp4Fallback, setUseMp4Fallback] = useState(false)

  useEffect(() => {
    setPreferNativeHls(detectPreferNativeHls())
    setMounted(true)
  }, [])

  // YouTube check
  const youtubeId = extractYouTubeId(externalUrl) || extractYouTubeId(videoUrl)

  // Determine HLS vs direct MP4 source
  const resolvedHlsUrl = useMemo(() => {
    if (youtubeId) return null
    if (hlsUrl) return hlsUrl
    if (isM3u8Url(videoUrl)) return videoUrl || null
    if (isM3u8Url(externalUrl)) return externalUrl || null
    return null
  }, [youtubeId, hlsUrl, videoUrl, externalUrl])

  const directVideoUrl = useMemo(() => {
    if (youtubeId || resolvedHlsUrl) return null
    return videoUrl || externalUrl || null
  }, [youtubeId, resolvedHlsUrl, videoUrl, externalUrl])

  const sortedVariants = useMemo(() => {
    if (!Array.isArray(hlsVariants) || hlsVariants.length === 0) return []
    return sortHlsVariantsDescending(hlsVariants)
  }, [hlsVariants])

  const fallbackMp4Url = useMemo(() => {
    return sortedVariants[0]?.mp4Url || directVideoUrl || (!isM3u8Url(videoUrl) ? videoUrl : null) || null
  }, [sortedVariants, directVideoUrl, videoUrl])

  // Reset per-video state when source props change (e.g. episode navigation)
  useEffect(() => {
    setSelectedVariantIndex(-1)
    setUseMp4Fallback(false)
    pendingRestoreRef.current = null
    hasAppliedInitialSeekRef.current = false
    lastSavedAtRef.current = 0
    lastReportedSecondRef.current = -1
  }, [resolvedHlsUrl, directVideoUrl, videoId])

  const activeSourceUrl = useMemo(() => {
    if (useMp4Fallback && fallbackMp4Url) {
      return fallbackMp4Url
    }
    if (resolvedHlsUrl) {
      if (selectedVariantIndex >= 0) {
        const variant = sortedVariants[selectedVariantIndex]
        if (variant?.playlistUrl || variant?.mp4Url) {
          return variant.playlistUrl || variant.mp4Url || resolvedHlsUrl
        }
      }
      return resolvedHlsUrl
    }
    return directVideoUrl
  }, [useMp4Fallback, fallbackMp4Url, resolvedHlsUrl, selectedVariantIndex, sortedVariants, directVideoUrl])

  const playerSrc = useMemo<PlayerSrc | undefined>(() => {
    if (!mounted || !activeSourceUrl) return undefined
    return toPlayerSrc(activeSourceUrl)
  }, [mounted, activeSourceUrl])

  const enableCrossOrigin = useMemo(() => {
    if (!activeSourceUrl) return false
    if (isM3u8Url(activeSourceUrl) || isCorsSafeUrl(activeSourceUrl)) {
      return !posterUrl || isCorsSafeUrl(posterUrl)
    }
    return false
  }, [activeSourceUrl, posterUrl])

  const handleVariantSelect = useCallback((index: number) => {
    const player = playerRef.current
    if (player) {
      pendingRestoreRef.current = {
        time: Number.isFinite(player.currentTime) ? player.currentTime : 0,
        rate: Number.isFinite(player.playbackRate) && player.playbackRate > 0 ? player.playbackRate : 1,
        shouldPlay: !player.paused,
      }
    }
    setUseMp4Fallback(false)
    setSelectedVariantIndex(index)
  }, [])

  const restorePlaybackState = useCallback(() => {
    const pending = pendingRestoreRef.current
    const player = playerRef.current
    if (!pending || !player) return

    if (pending.time > 0 && Math.abs(player.currentTime - pending.time) > 1) {
      try {
        player.currentTime = pending.time
      } catch {
        // ignore seek before ready; onCanPlay will retry
      }
    }
    player.playbackRate = pending.rate
    if (pending.shouldPlay && player.paused) {
      player.play().catch(() => {})
    }
  }, [])

  const applyInitialSeek = useCallback(() => {
    const player = playerRef.current
    if (!player || hasAppliedInitialSeekRef.current) return
    if (typeof initialTime !== 'number' || !Number.isFinite(initialTime) || initialTime <= 0) return

    const duration = player.state.duration
    const target =
      Number.isFinite(duration) && duration > 2
        ? Math.min(initialTime, Math.max(0, duration - 2))
        : initialTime

    try {
      player.currentTime = target
      hasAppliedInitialSeekRef.current = true
    } catch {
      // ignore seek before ready; onCanPlay will retry
    }
  }, [initialTime])

  useEffect(() => {
    if (!mounted || typeof initialTime !== 'number' || initialTime <= 0) return
    const player = playerRef.current
    if (!player || hasAppliedInitialSeekRef.current) return
    if (player.state.canPlay && player.currentTime < 2) {
      applyInitialSeek()
    }
  }, [initialTime, mounted, applyInitialSeek])

  useEffect(() => {
    if (!seekCommand || !playerRef.current) return
    try {
      playerRef.current.currentTime = Math.max(0, seekCommand.seconds)
      hasAppliedInitialSeekRef.current = true
    } catch {
      // ignore if player is not ready yet
    }
  }, [seekCommand])

  const handleLoadedMetadata = useCallback(() => {
    restorePlaybackState()
    applyInitialSeek()
  }, [restorePlaybackState, applyInitialSeek])

  const handleCanPlay = useCallback(() => {
    if (pendingRestoreRef.current) {
      restorePlaybackState()
      pendingRestoreRef.current = null
    }
    applyInitialSeek()
  }, [restorePlaybackState, applyInitialSeek])

  const flushWatchProgress = useCallback(
    (forceComplete = false) => {
      if (!videoId || !playerRef.current) return
      const duration = playerRef.current.state.duration
      if (!Number.isFinite(duration) || duration <= 0) return
      const currentTime = forceComplete ? duration : playerRef.current.currentTime
      saveVideoProgress({
        videoId,
        slug: videoSlug,
        currentTime,
        duration,
      })
      lastSavedAtRef.current = Date.now()
    },
    [videoId, videoSlug],
  )

  const handleProviderChange = useCallback(
    (provider: MediaProviderAdapter | null) => {
      if (!isHLSProvider(provider)) return

      provider.library = () => import('hls.js')
      provider.config = {
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 60,
        maxBufferLength: 30,
        maxMaxBufferLength: 120,
        capLevelToPlayerSize: false,
      }

      let fatalNetworkRetries = 0
      provider.onInstance((hls) => {
        const errorEvent = ('hlsError' as Events.ERROR)
        hls.on(errorEvent, (_event, data: ErrorData) => {
          if (!data?.fatal) return
          if (data.type === 'networkError' && fatalNetworkRetries < 3) {
            fatalNetworkRetries++
            hls.startLoad()
          } else if (data.type !== 'mediaError' && fallbackMp4Url) {
            setUseMp4Fallback(true)
          }
        })
      })
    },
    [fallbackMp4Url],
  )

  const handlePlayerError = useCallback(() => {
    if (!useMp4Fallback && fallbackMp4Url && activeSourceUrl !== fallbackMp4Url) {
      setUseMp4Fallback(true)
    }
  }, [useMp4Fallback, fallbackMp4Url, activeSourceUrl])

  // Keyboard shortcut 'T' for Theater mode (preserved alongside Vidstack's built-in shortcuts)
  useEffect(() => {
    if (!onToggleTheater) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key.toLowerCase() === 't' && !playerRef.current?.state.fullscreen) {
        e.preventDefault()
        onToggleTheater()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onToggleTheater])

  // If YouTube source
  if (youtubeId) {
    const startSuffix =
      typeof initialTime === 'number' && initialTime > 0
        ? `&start=${Math.floor(initialTime)}`
        : ''
    return (
      <div
        className={cn(
          'relative aspect-video w-full overflow-hidden bg-black',
          isTheater
            ? 'rounded-none border-0'
            : 'rounded-none border-0 sm:rounded-2xl sm:border sm:border-border',
          className,
        )}
      >
        <iframe
          src={`${youtubeEmbedUrl(youtubeId)}&autoplay=0${startSuffix}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    )
  }

  const hasPlayableSource = Boolean(resolvedHlsUrl || directVideoUrl)

  if (!hasPlayableSource) {
    return (
      <div
        className={cn(
          'flex aspect-video w-full items-center justify-center border border-border bg-muted text-muted-foreground',
          isTheater ? 'rounded-none' : 'rounded-none sm:rounded-2xl',
          className,
        )}
      >
        <p className="text-sm font-semibold">
          {tLabel('Video file is currently unavailable.', 'ملف الفيديو غير متوفر حالياً.')}
        </p>
      </div>
    )
  }

  const playerStyle: MediaPlayerProps['style'] = {
    '--video-brand': 'var(--primary)',
    '--video-focus-ring-color': 'var(--ring)',
    '--video-bg': 'black',
    '--video-load-button-bg': 'var(--primary)',
    '--video-load-button-color': 'var(--primary-foreground)',
    '--video-sm-play-button-bg': 'rgba(0, 0, 0, 0.55)',
  }

  return (
    <div dir="ltr" className="w-full">
      <MediaPlayer
        ref={playerRef}
        title={title}
        src={playerSrc}
        viewType="video"
        aspectRatio="16/9"
        playsInline
        preload="metadata"
        crossOrigin={enableCrossOrigin ? true : undefined}
        preferNativeHLS={preferNativeHls}
        fullscreenOrientation="landscape"
        keyTarget="player"
        style={playerStyle}
        onProviderChange={handleProviderChange}
        onLoadedMetadata={handleLoadedMetadata}
        onCanPlay={handleCanPlay}
        onError={handlePlayerError}
        onTimeUpdate={(detail) => {
          const currentTime = detail.currentTime
          const duration = playerRef.current?.state.duration ?? 0
          const roundedSec = Math.floor(currentTime)
          if (roundedSec !== lastReportedSecondRef.current) {
            lastReportedSecondRef.current = roundedSec
            onTimeUpdateSeconds?.(currentTime, duration)
          }
          if (
            videoId &&
            Number.isFinite(duration) &&
            duration > 0 &&
            currentTime >= 5 &&
            Date.now() - lastSavedAtRef.current >= 5000
          ) {
            saveVideoProgress({
              videoId,
              slug: videoSlug,
              currentTime,
              duration,
            })
            lastSavedAtRef.current = Date.now()
          }
        }}
        onPlay={() => {
          onPlayingChange?.(true)
        }}
        onPause={() => {
          onPlayingChange?.(false)
          flushWatchProgress(false)
        }}
        onEnd={() => {
          onPlayingChange?.(false)
          flushWatchProgress(true)
          onNextEpisode?.()
        }}
        className={cn(
          'w-full overflow-hidden bg-black',
          isTheater
            ? '[--video-border-radius:0px] [--video-border:0px]'
            : '[--video-border-radius:0px] [--video-border:0px] sm:[--video-border-radius:1rem] sm:[--video-border:1px_solid_var(--border)]',
          className,
        )}
      >
        <MediaProvider>
          {posterUrl ? (
            <Poster className="vds-poster" src={posterUrl} alt={title} />
          ) : null}
        </MediaProvider>

        <DefaultVideoLayout
          icons={defaultLayoutIcons}
          colorScheme="dark"
          translations={tLabel<Partial<DefaultLayoutTranslations> | undefined>(
            undefined,
            ARABIC_TRANSLATIONS,
          )}
          playbackRates={[0.5, 0.75, 1, 1.25, 1.5, 2]}
          seekStep={10}
          slots={{
            largeLayout: onToggleTheater
              ? {
                  beforeFullscreenButton: (
                    <TheaterToggleButton
                      isTheater={isTheater}
                      onToggleTheater={onToggleTheater}
                    />
                  ),
                }
              : undefined,
            settingsMenu: (
              <VideoSettingsMenu
                variants={sortedVariants}
                selectedVariantIndex={selectedVariantIndex}
                onSelectVariant={handleVariantSelect}
              />
            ),
          }}
        />
      </MediaPlayer>
    </div>
  )
}
