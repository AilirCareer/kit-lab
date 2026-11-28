import type { Audio, Media } from '@/payload-types'
import { resolveMediaR2Url } from '@/modules/videos/ui/helpers'

export function resolveMediaObjectUrl(media: number | Media | null | undefined): string | null {
  if (!media || typeof media !== 'object') return null
  if (media.url && (media.url.startsWith('http://') || media.url.startsWith('https://'))) {
    return resolveMediaR2Url(media.url)
  }
  if (media.filename) {
    return resolveMediaR2Url(media.filename)
  }
  if (media.url) {
    return resolveMediaR2Url(media.url)
  }
  return null
}

export function getAudioHref(audio: { slug?: string | null; id?: number | string }): string {
  if (audio.slug) {
    return `/audio/${encodeURIComponent(audio.slug)}`
  }
  return `/audio/${audio.id}`
}

export function getAudioFileUrl(audio: Audio): string | null {
  const fromUpload = resolveMediaObjectUrl(audio.audioFile)
  if (fromUpload) return fromUpload
  if (audio.externalAudioUrl && audio.externalAudioUrl.trim()) {
    return resolveMediaR2Url(audio.externalAudioUrl)
  }
  return null
}

export function getAudioCoverUrl(audio: Audio): string | null {
  const fromCover = resolveMediaObjectUrl(audio.coverImage)
  if (fromCover) return fromCover
  const fromMeta = resolveMediaObjectUrl(audio.meta?.image)
  if (fromMeta) return fromMeta
  return null
}

export function formatAudioDualDate(audio: Audio): {
  hijri: string | null
  gregorian: string | null
  combined: string | null
} {
  const hijri = audio.hijriDate?.formatted || null

  let gregorian: string | null = null
  const dateStr = audio.publishedAt || audio.createdAt
  if (dateStr) {
    try {
      const d = new Date(dateStr)
      if (!Number.isNaN(d.getTime())) {
        gregorian = d.toLocaleDateString('ar-BH', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      }
    } catch {
      // ignore invalid date
    }
  }

  const combined =
    hijri && gregorian ? `${hijri} • ${gregorian}` : hijri || gregorian || null

  return { hijri, gregorian, combined }
}
