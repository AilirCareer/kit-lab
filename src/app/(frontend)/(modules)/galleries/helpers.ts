import type { Gallery, Media } from '@/payload-types'
import { resolveMediaR2Url } from '@/modules/videos/ui/helpers'

export const COVERAGE_TYPE_LABELS: Record<string, string> = {
  speeches_activities: 'الكلمات والأنشطة',
  friday_prayers: 'خطب الجمعة',
  lectures_series: 'سلسلة الدروس',
  events_occasions: 'فعاليات ومناسبات',
  designs: 'تصاميم ومطبوعات',
  archive: 'أرشيف وسيرة مصورة',
}

export interface GalleryPhotoItem {
  id: string
  url: string
  thumbUrl: string
  alt: string
  caption: string | null
  photographer: string | null
  width?: number | null
  height?: number | null
}

function resolveMediaObjectUrl(media: number | Media | null | undefined): string | null {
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

export function getGalleryHref(gallery: { slug?: string | null; id?: number | string }): string {
  if (gallery.slug) {
    return `/galleries/${encodeURIComponent(gallery.slug)}`
  }
  return `/galleries/${gallery.id}`
}

export function extractGalleryPhotos(gallery: Gallery): GalleryPhotoItem[] {
  const rawPhotos = Array.isArray(gallery.photos) ? gallery.photos : []
  const items: GalleryPhotoItem[] = []

  rawPhotos.forEach((item, index) => {
    const imgObj = typeof item.image === 'object' && item.image !== null ? item.image : null
    const url = resolveMediaObjectUrl(imgObj)
    if (!url) return

    const thumbFromSize =
      imgObj?.sizes?.medium?.url || imgObj?.sizes?.small?.url || imgObj?.thumbnailURL || null
    const thumbUrl = (thumbFromSize ? resolveMediaR2Url(thumbFromSize) : null) || url

    items.push({
      id: item.id || `photo-${index}`,
      url,
      thumbUrl,
      alt: imgObj?.alt || item.caption || `${gallery.title} — صورة ${index + 1}`,
      caption: item.caption?.trim() || null,
      photographer: item.photographer?.trim() || null,
      width: imgObj?.width ?? null,
      height: imgObj?.height ?? null,
    })
  })

  return items
}

export function getGalleryCoverUrl(gallery: Gallery): string | null {
  const coverUrl = resolveMediaObjectUrl(gallery.coverImage)
  if (coverUrl) return coverUrl

  const firstPhoto = Array.isArray(gallery.photos) ? gallery.photos[0] : null
  if (firstPhoto) {
    const firstUrl = resolveMediaObjectUrl(firstPhoto.image)
    if (firstUrl) return firstUrl
  }

  const metaUrl = resolveMediaObjectUrl(gallery.meta?.image)
  if (metaUrl) return metaUrl

  return null
}

export function formatGalleryDualDate(gallery: Gallery): {
  hijri: string | null
  gregorian: string | null
  combined: string | null
} {
  const hijri = gallery.hijriDate?.formatted || null

  let gregorian: string | null = null
  const dateStr = gallery.publishedAt || gallery.createdAt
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
