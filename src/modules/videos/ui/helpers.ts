import type { Media, Video, VideoSeries } from '@/payload-types'
import { OCCASIONS_OPTIONS } from '@/modules/videos/Collections/Videos/constants'
import { tLabel } from '@/core/i18n'
import {
  buildDownloadFilename,
  formatResolutionSuffix,
} from '@/core/storage/downloadFilename'
import {
  normalizeQualityTier,
  sortHlsVariantsDescending,
  type HlsVariantInfo,
} from '@/modules/videos/lib/hlsParser'

const PUBLIC_R2_URL = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  process.env.R2_PUBLIC_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '')

export function resolveMediaR2Url(urlOrFilename?: string | null): string | null {
  if (!urlOrFilename) return null
  const trimmed = urlOrFilename.trim()
  if (!trimmed) return null

  if (PUBLIC_R2_URL && trimmed.includes('.r2.dev/')) {
    const key = trimmed.split('.r2.dev/')[1]
    return `${PUBLIC_R2_URL}/${key.replace(/^\/+/, '')}`
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  if (trimmed.startsWith('/api/media/file/')) {
    const fn = trimmed.replace('/api/media/file/', '')
    return PUBLIC_R2_URL ? `${PUBLIC_R2_URL}/${fn}` : `/api/media/file/${fn}`
  }
  if (trimmed.startsWith('/media/')) {
    const fn = trimmed.replace('/media/', '')
    return PUBLIC_R2_URL ? `${PUBLIC_R2_URL}/${fn}` : `/api/media/file/${fn}`
  }

  return PUBLIC_R2_URL ? `${PUBLIC_R2_URL}/${trimmed}` : `/api/media/file/${trimmed}`
}

export function getVideoHref(video: { slug?: string | null; id?: number | string }): string {
  if (video.slug) {
    return `/videos/${encodeURIComponent(video.slug)}`
  }
  return `/videos/${video.id}`
}

export function getSeriesHref(series: { slug?: string | null; id?: number | string }): string {
  if (series.slug) {
    return `/videos/series/${encodeURIComponent(series.slug)}`
  }
  return `/videos/series/${series.id}`
}

export interface VideoDownloadOption {
  quality: string
  label: string
  badge?: string
  url: string
  directUrl?: string
  downloadFilename?: string
  filesize?: number
  resolution?: string
}

export function parseVideoHlsVariants(video: Video): HlsVariantInfo[] {
  const raw = video.hlsStream?.variants
  let parsed: unknown[] = []

  if (Array.isArray(raw)) {
    parsed = raw
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const json = JSON.parse(raw)
      if (Array.isArray(json)) parsed = json
    } catch {
      parsed = []
    }
  }

  const masterUrl = video.hlsStream?.masterUrl
    ? resolveMediaR2Url(video.hlsStream.masterUrl)
    : null
  const baseFolderUrl = masterUrl
    ? masterUrl.replace(/\/[^/]+\.m3u8(?:\?.*)?$/i, '')
    : null

  const normalized: HlsVariantInfo[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue
    const v = item as Record<string, any>
    const tier = normalizeQualityTier(
      typeof v.height === 'number' && v.height > 0
        ? v.height
        : String(v.quality || v.playlistFilename || ''),
      typeof v.width === 'number' ? v.width : undefined,
    )
    const playlistFilename =
      typeof v.playlistFilename === 'string' ? v.playlistFilename : `${tier.height || 720}p.m3u8`
    const mp4Filename =
      typeof v.mp4Filename === 'string'
        ? v.mp4Filename
        : playlistFilename.replace(/\.m3u8$/i, '.mp4')

    const mp4Url =
      resolveMediaR2Url(typeof v.mp4Url === 'string' ? v.mp4Url : null) ||
      (baseFolderUrl ? `${baseFolderUrl}/${mp4Filename}` : undefined)
    const playlistUrl =
      resolveMediaR2Url(typeof v.playlistUrl === 'string' ? v.playlistUrl : null) ||
      (baseFolderUrl ? `${baseFolderUrl}/${playlistFilename}` : undefined)

    normalized.push({
      quality: typeof v.quality === 'string' && v.quality ? v.quality : tier.quality,
      label: typeof v.label === 'string' && v.label ? v.label : tier.label,
      badge: typeof v.badge === 'string' ? v.badge : tier.badge,
      height: typeof v.height === 'number' && v.height > 0 ? v.height : tier.height,
      width: typeof v.width === 'number' ? v.width : undefined,
      resolution: typeof v.resolution === 'string' ? v.resolution : undefined,
      bandwidth: typeof v.bandwidth === 'number' ? v.bandwidth : undefined,
      averageBandwidth: typeof v.averageBandwidth === 'number' ? v.averageBandwidth : undefined,
      codecs: typeof v.codecs === 'string' ? v.codecs : undefined,
      playlistFilename,
      mp4Filename,
      playlistUrl: playlistUrl || undefined,
      mp4Url: mp4Url || undefined,
      filesize: typeof v.filesize === 'number' ? v.filesize : undefined,
    })
  }

  return sortHlsVariantsDescending(normalized)
}

export function getVideoMp4FileUrl(video: Video): string | null {
  const vf = video.videoFile
  if (typeof vf === 'object' && vf !== null) {
    if (vf.url && (vf.url.startsWith('http://') || vf.url.startsWith('https://'))) {
      return vf.url
    }
    if (vf.filename) {
      return resolveMediaR2Url(vf.filename)
    }
    if (vf.url) {
      return resolveMediaR2Url(vf.url)
    }
  }
  return null
}

export function getVideoHlsUrl(video: Video): string | null {
  if (video.videoSourceType === 'mp4') {
    return null
  }

  if (video.videoSourceType === 'external') {
    if (video.externalVideoUrl && /\.m3u8(?:\?|$)/i.test(video.externalVideoUrl)) {
      return video.externalVideoUrl
    }
    return null
  }

  if (video.hlsStream?.masterUrl) {
    return resolveMediaR2Url(video.hlsStream.masterUrl)
  }

  if (video.externalVideoUrl && /\.m3u8(?:\?|$)/i.test(video.externalVideoUrl)) {
    return video.externalVideoUrl
  }

  const mp4OrFile = getVideoMp4FileUrl(video)
  if (mp4OrFile && /\.m3u8(?:\?|$)/i.test(mp4OrFile)) {
    return mp4OrFile
  }

  return null
}

export function getVideoMediaUrl(video: Video): string | null {
  if (video.videoSourceType === 'external') {
    return video.externalVideoUrl || getVideoMp4FileUrl(video) || null
  }

  if (video.videoSourceType === 'mp4') {
    return getVideoMp4FileUrl(video) || video.externalVideoUrl || null
  }

  return getVideoHlsUrl(video) || getVideoMp4FileUrl(video) || video.externalVideoUrl || null
}

export function getVideoDownloadVariants(video: Video): VideoDownloadOption[] {
  const options: VideoDownloadOption[] = []
  const encodedId = encodeURIComponent(String(video.id))

  if (video.videoSourceType !== 'mp4' && video.videoSourceType !== 'external') {
    const hlsVariants = parseVideoHlsVariants(video)
    for (const v of hlsVariants) {
      if (v.mp4Url || v.mp4Filename) {
        const resSuffix = formatResolutionSuffix(v.height || v.quality, v.resolution) || v.quality
        const downloadFilename = buildDownloadFilename(
          video.title,
          v.height || v.quality,
          v.resolution,
        )
        options.push({
          quality: v.quality,
          label: v.label,
          badge: v.badge,
          url: `/api/videos/download?id=${encodedId}&q=${encodeURIComponent(resSuffix)}`,
          directUrl: v.mp4Url,
          downloadFilename,
          filesize: v.filesize,
          resolution: v.resolution,
        })
      }
    }
  }

  if (options.length > 0) {
    return options
  }

  const mp4Url = getVideoMp4FileUrl(video)
  if (mp4Url) {
    const vf = video.videoFile
    const filesize =
      typeof vf === 'object' && vf !== null && typeof vf.filesize === 'number'
        ? vf.filesize
        : undefined
    const qual = video.quality || 'MP4'
    const downloadFilename = buildDownloadFilename(video.title, video.quality, video.resolution)
    options.push({
      quality: qual,
      label: tLabel(`Original (${qual})`, `الجودة الأصلية (${qual})`),
      badge: video.quality || undefined,
      url: `/api/videos/download?id=${encodedId}`,
      directUrl: mp4Url,
      downloadFilename,
      filesize,
      resolution: video.resolution || undefined,
    })
  }

  return options
}

export function getVideoMaxQualityBadge(video: Video): string | null {
  if (video.videoSourceType !== 'mp4' && video.videoSourceType !== 'external') {
    if (video.hlsStream?.maxQuality) {
      return video.hlsStream.maxQuality
    }
    const hlsVariants = parseVideoHlsVariants(video)
    if (hlsVariants.length > 0 && hlsVariants[0]?.quality) {
      return hlsVariants[0].quality
    }
  }
  return video.quality || null
}

export function getVideoThumbnailUrl(video: Video): string | null {
  const thumb = video.thumbnail
  if (typeof thumb === 'object' && thumb !== null) {
    if (thumb.url && (thumb.url.startsWith('http://') || thumb.url.startsWith('https://'))) {
      return thumb.url
    }
    if (thumb.filename) {
      return resolveMediaR2Url(thumb.filename)
    }
    if (thumb.url) {
      return resolveMediaR2Url(thumb.url)
    }
  }

  const metaImg = video.meta?.image
  if (typeof metaImg === 'object' && metaImg !== null) {
    if (metaImg.url && (metaImg.url.startsWith('http://') || metaImg.url.startsWith('https://'))) {
      return metaImg.url
    }
    if (metaImg.filename) {
      return resolveMediaR2Url(metaImg.filename)
    }
    if (metaImg.url) {
      return resolveMediaR2Url(metaImg.url)
    }
  }

  return null
}

export function getSeriesCoverUrl(series: VideoSeries): string | null {
  const cover = series.coverImage
  if (typeof cover === 'object' && cover !== null) {
    if (cover.url && (cover.url.startsWith('http://') || cover.url.startsWith('https://'))) {
      return cover.url
    }
    if (cover.filename) {
      return resolveMediaR2Url(cover.filename)
    }
    if (cover.url) {
      return resolveMediaR2Url(cover.url)
    }
  }
  return null
}

export function getOccasionLabel(occasionKey?: string | null): string | null {
  if (!occasionKey) return null
  const found = OCCASIONS_OPTIONS.find((o) => o.value === occasionKey)
  return found ? found.label : occasionKey
}

export function formatVideoDualDate(video: Video): {
  hijri: string | null
  gregorian: string | null
  combined: string | null
} {
  const hijri = video.hijriDate?.formatted || null

  let gregorian: string | null = null
  const dateStr = video.publishedAt || video.createdAt
  if (dateStr) {
    try {
      const d = new Date(dateStr)
      if (!isNaN(d.getTime())) {
        gregorian = d.toLocaleDateString(tLabel('en-US', 'ar-BH'), {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      }
    } catch {
      // fallback
    }
  }

  let combined: string | null = null
  if (hijri && gregorian) {
    combined = `${hijri} • ${gregorian}`
  } else if (hijri) {
    combined = hijri
  } else if (gregorian) {
    combined = gregorian
  }

  return { hijri, gregorian, combined }
}

export function formatDurationDisplay(seconds?: number | null, formatted?: string | null): string {
  if (formatted && formatted.trim()) {
    // If formatted starts with 00:, e.g. 00:12:45 -> 12:45
    if (formatted.startsWith('00:')) {
      return formatted.substring(3)
    }
    return formatted
  }

  if (typeof seconds === 'number' && !isNaN(seconds) && seconds > 0) {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    const mm = String(mins).padStart(2, '0')
    const ss = String(secs).padStart(2, '0')

    if (hrs > 0) {
      return `${hrs}:${mm}:${ss}`
    }
    return `${mm}:${ss}`
  }

  return ''
}

/**
 * Smart recommendation engine using weighted scoring based on:
 * 1. Manual related videos (+100)
 * 2. Next/previous episode in same series (+60)
 * 3. Matching series (+40)
 * 4. Matching occasion (+35)
 * 5. Common tags & topics (+20 each)
 * 6. Same Hijri month or year (+10)
 */
export function getRecommendedVideos(
  currentVideo: Video,
  allVideos: Video[],
  limit = 8,
): Video[] {
  const currentId = currentVideo.id
  const currentSeriesId =
    typeof currentVideo.series === 'object' && currentVideo.series !== null
      ? currentVideo.series.id
      : typeof currentVideo.series === 'number'
        ? currentVideo.series
        : null

  const currentEpNum = currentVideo.episodeNumber ?? null
  const currentOccasion = currentVideo.occasion || null
  const currentTags = new Set(
    (currentVideo.tags || []).map((t) => t.tag?.trim().toLowerCase()).filter(Boolean),
  )
  const currentTopics = new Set(
    (currentVideo.topics || []).map((t) => t.topic?.trim().toLowerCase()).filter(Boolean),
  )
  const currentHijriMonth = currentVideo.hijriDate?.month || null
  const currentHijriYear = currentVideo.hijriDate?.year || null

  const manualRelatedIds = new Set(
    (currentVideo.relatedVideos || [])
      .map((item) => (typeof item === 'object' && item !== null ? item.id : item))
      .filter((id): id is number => typeof id === 'number'),
  )

  const candidates = allVideos.filter((v) => v.id !== currentId)

  const scored = candidates.map((video) => {
    let score = 0

    // 1. Manual related
    if (manualRelatedIds.has(video.id)) {
      score += 100
    }

    // 2. Same series
    const targetSeriesId =
      typeof video.series === 'object' && video.series !== null
        ? video.series.id
        : typeof video.series === 'number'
          ? video.series
          : null

    if (currentSeriesId && targetSeriesId && currentSeriesId === targetSeriesId) {
      score += 40
      const targetEpNum = video.episodeNumber ?? null
      if (currentEpNum !== null && targetEpNum !== null) {
        const diff = Math.abs(currentEpNum - targetEpNum)
        if (diff === 1) {
          // Next or previous episode gets maximum boost
          score += 60
        } else if (diff <= 3) {
          score += 20
        }
      }
    }

    // 3. Same occasion
    if (currentOccasion && video.occasion && currentOccasion === video.occasion) {
      score += 35
    }

    // 4. Overlapping tags
    if (currentTags.size > 0 && video.tags) {
      for (const t of video.tags) {
        if (t.tag && currentTags.has(t.tag.trim().toLowerCase())) {
          score += 20
        }
      }
    }

    // 5. Overlapping topics
    if (currentTopics.size > 0 && video.topics) {
      for (const tp of video.topics) {
        if (tp.topic && currentTopics.has(tp.topic.trim().toLowerCase())) {
          score += 20
        }
      }
    }

    // 6. Hijri date proximity
    if (currentHijriMonth && video.hijriDate?.month === currentHijriMonth) {
      score += 10
    }
    if (currentHijriYear && video.hijriDate?.year === currentHijriYear) {
      score += 5
    }

    return { video, score }
  })

  // Sort descending by score, tiebreak with publishedAt
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score
    }
    const dateA = new Date(a.video.publishedAt || a.video.createdAt || 0).getTime()
    const dateB = new Date(b.video.publishedAt || b.video.createdAt || 0).getTime()
    return dateB - dateA
  })

  return scored.slice(0, limit).map((s) => s.video)
}

