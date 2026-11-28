/**
 * Utilities for formatting downloadable video filenames (`Video Title - Resolution.mp4`)
 * and RFC 5987 Content-Disposition headers so Arabic/UTF-8 titles download with the exact filename
 * even from cross-origin Cloudflare R2 signed URLs.
 */

export function formatResolutionSuffix(
  qualityOrHeight?: string | number | null,
  resolution?: string | null,
): string | null {
  // 1. Prefer explicit height from WxH resolution string (e.g. 3840x2160 -> 2160p)
  if (typeof resolution === 'string' && resolution.trim()) {
    const match = resolution.trim().match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/i)
    if (match?.[2]) {
      const parsedHeight = parseInt(match[2], 10)
      if (Number.isFinite(parsedHeight) && parsedHeight >= 144) {
        return `${parsedHeight}p`
      }
    }
  }

  // 2. Numeric height (e.g. 2160 -> 2160p, 720 -> 720p)
  if (typeof qualityOrHeight === 'number') {
    if (Number.isFinite(qualityOrHeight) && qualityOrHeight >= 144) {
      return `${Math.round(qualityOrHeight)}p`
    }
    return null
  }

  const raw = typeof qualityOrHeight === 'string' ? qualityOrHeight.trim() : ''
  if (!raw) return null

  const lower = raw.toLowerCase()
  if (lower === '4k' || lower === 'uhd' || lower === '2160' || lower === '2160p') return '2160p'
  if (lower === '2k' || lower === 'qhd' || lower === '1440' || lower === '1440p') return '1440p'
  if (lower === 'fhd' || lower === 'full hd' || lower === '1080' || lower === '1080p') return '1080p'
  if (lower === 'hd' || lower === '720' || lower === '720p') return '720p'
  if (lower === 'sd' || lower === '480' || lower === '480p') return '480p'
  if (lower === '360' || lower === '360p') return '360p'
  if (lower === '240' || lower === '240p') return '240p'

  const heightMatch = lower.match(/(\d{3,4})\s*p?\b/)
  if (heightMatch?.[1]) {
    const num = parseInt(heightMatch[1], 10)
    if (Number.isFinite(num) && num >= 144) {
      return `${num}p`
    }
  }

  return null
}

export function sanitizeVideoDownloadTitle(rawTitle?: string | null): string {
  const base = String(rawTitle || '')
    .trim()
    .replace(/\.(mp4|m4v|mov|mkv|webm|m3u8)$/i, '')
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/[–—―−]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s-]+|[.\s-]+$/g, '')
    .trim()

  if (!base) return 'Video'
  if (base.length <= 150) return base

  return base.slice(0, 150).trim()
}

export function buildDownloadFilename(
  title?: string | null,
  qualityOrHeight?: string | number | null,
  resolution?: string | null,
): string {
  const cleanTitle = sanitizeVideoDownloadTitle(title)
  const resSuffix = formatResolutionSuffix(qualityOrHeight, resolution)
  if (resSuffix) {
    return `${cleanTitle} - ${resSuffix}.mp4`
  }
  return `${cleanTitle}.mp4`
}

function encodeRFC5987ValueChars(str: string): string {
  return encodeURIComponent(str)
    .replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
}

export function buildContentDispositionAttachment(
  filename: string,
  fallbackId?: string | number,
  resSuffix?: string | null,
): string {
  const normalizedFilename = filename.endsWith('.mp4') ? filename : `${filename}.mp4`
  const stem = normalizedFilename.replace(/\.mp4$/i, '')

  const asciiStem = stem
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.-]+|[\s.-]+$/g, '')
    .trim()

  const titlePartOnly = stem.replace(/\s*-\s*\d+p$/i, '')
  const hasNonAsciiTitle = /[^\x00-\x7E]/.test(titlePartOnly)
  const asciiTitleOnly = titlePartOnly.replace(/[^\x20-\x7E]/g, '').trim()
  const hasAsciiLetters = /[A-Za-z]/.test(asciiTitleOnly)
  const safeFallbackStem =
    hasAsciiLetters || (!hasNonAsciiTitle && /[A-Za-z0-9]/.test(asciiTitleOnly))
      ? asciiStem
      : `video-${fallbackId != null ? String(fallbackId).replace(/[^\w-]/g, '') : 'file'}${
          resSuffix ? ` - ${resSuffix}` : ''
        }`

  const asciiFallback = `${safeFallbackStem}.mp4`
  const utf8Encoded = encodeRFC5987ValueChars(normalizedFilename)

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`
}
