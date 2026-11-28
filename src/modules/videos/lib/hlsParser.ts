export interface HlsVariantInfo {
  quality: string // e.g. '4K', '1440p', '1080p', '720p', '480p', '360p'
  label: string // Arabic/UI label e.g. '4K Ultra HD (2160p)', '1080p (Full HD)', '720p (HD)'
  badge?: string // '4K' | '2K' | 'FHD' | 'HD' | undefined
  height: number // e.g. 2160, 1440, 1080, 720, 480, 360
  width?: number // e.g. 3840, 2560, 1920, 1280, 854, 640
  resolution?: string // e.g. '3840x2160', '1920x1080', '1280x720'
  bandwidth?: number // Peak bandwidth in bps
  averageBandwidth?: number
  codecs?: string // e.g. 'avc1.64001f,mp4a.40.2'
  playlistFilename: string // e.g. '2160p.m3u8' or '4k.m3u8' or '720p.m3u8'
  mp4Filename: string // e.g. '2160p.mp4' or '4k.mp4' or '720p.mp4'
  playlistUrl?: string // Full R2 URL once uploaded
  mp4Url?: string // Full R2 URL once uploaded
  filesize?: number // Size of the MP4 file in bytes
  hasRemuxIndex?: boolean // Whether .remux.bin sidecar exists for fast progressive MP4 download
  remuxBinFilename?: string // e.g. '720p.remux.bin'
}

export interface NormalizedQualityTier {
  quality: string
  height: number
  label: string
  badge?: string
}

export function normalizeQualityTier(
  heightOrName: number | string,
  width?: number,
): NormalizedQualityTier {
  const num =
    typeof heightOrName === 'number'
      ? heightOrName
      : parseInt(String(heightOrName).replace(/[^\d]/g, ''), 10)
  const nameLower = typeof heightOrName === 'string' ? heightOrName.toLowerCase() : ''

  const effectiveHeight = Number.isFinite(num) && num > 0 ? num : 0
  const effectiveWidth = typeof width === 'number' && Number.isFinite(width) ? width : 0

  if (
    effectiveHeight >= 2160 ||
    effectiveWidth >= 3840 ||
    /\b(4k|2160p|uhd)\b/i.test(nameLower)
  ) {
    return {
      quality: '4K',
      height: effectiveHeight || 2160,
      label: '4K Ultra HD (2160p)',
      badge: '4K',
    }
  }

  if (
    effectiveHeight >= 1440 ||
    effectiveWidth >= 2560 ||
    /\b(2k|1440p|qhd)\b/i.test(nameLower)
  ) {
    return {
      quality: '1440p',
      height: effectiveHeight || 1440,
      label: '2K QHD (1440p)',
      badge: '2K',
    }
  }

  if (
    effectiveHeight >= 1080 ||
    effectiveWidth >= 1920 ||
    /\b(1080p|fhd)\b/i.test(nameLower)
  ) {
    return {
      quality: '1080p',
      height: effectiveHeight || 1080,
      label: '1080p (Full HD)',
      badge: 'FHD',
    }
  }

  if (
    effectiveHeight >= 720 ||
    effectiveWidth >= 1280 ||
    /\b(720p|hd)\b/i.test(nameLower)
  ) {
    return {
      quality: '720p',
      height: effectiveHeight || 720,
      label: '720p (HD)',
      badge: 'HD',
    }
  }

  if (effectiveHeight >= 480 || /\b480p\b/i.test(nameLower)) {
    return {
      quality: '480p',
      height: effectiveHeight || 480,
      label: '480p (متوسطة)',
    }
  }

  if (effectiveHeight >= 360 || /\b360p\b/i.test(nameLower)) {
    return {
      quality: '360p',
      height: effectiveHeight || 360,
      label: '360p (توفير البيانات)',
    }
  }

  if (effectiveHeight >= 240 || /\b240p\b/i.test(nameLower)) {
    return {
      quality: '240p',
      height: effectiveHeight || 240,
      label: '240p (منخفضة)',
    }
  }

  if (effectiveHeight > 0) {
    return {
      quality: `${effectiveHeight}p`,
      height: effectiveHeight,
      label: `${effectiveHeight}p`,
    }
  }

  const fallbackName = String(heightOrName || 'auto').trim()
  return {
    quality: fallbackName,
    height: 0,
    label: fallbackName,
  }
}

function parseStreamInfAttributes(attrLine: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const regex = /([A-Z0-9-]+)=("([^"]*)"|([^,\s]*))/gi
  let match: RegExpExecArray | null
  while ((match = regex.exec(attrLine)) !== null) {
    const key = match[1]!.toUpperCase()
    const val = match[3] !== undefined ? match[3] : (match[4] ?? '')
    attrs[key] = val
  }
  return attrs
}

export function sortHlsVariantsDescending<T extends { height?: number; bandwidth?: number }>(
  variants: T[],
): T[] {
  return [...variants].sort((a, b) => {
    const heightDiff = (b.height || 0) - (a.height || 0)
    if (heightDiff !== 0) return heightDiff
    return (b.bandwidth || 0) - (a.bandwidth || 0)
  })
}

export function parseMasterM3u8(content: string): HlsVariantInfo[] {
  const lines = content.split(/\r?\n/)
  const variants: HlsVariantInfo[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim() || ''
    if (!line.startsWith('#EXT-X-STREAM-INF:')) continue

    const attrPart = line.slice('#EXT-X-STREAM-INF:'.length)
    const attrs = parseStreamInfAttributes(attrPart)

    // Find next non-empty, non-comment URI line
    let uri = ''
    for (let j = i + 1; j < lines.length; j++) {
      const candidate = lines[j]?.trim() || ''
      if (!candidate) continue
      if (candidate.startsWith('#')) continue
      uri = candidate
      i = j
      break
    }

    if (!uri) continue

    const playlistFilename = uri.split('?')[0]!.split('/').pop() || uri
    const bandwidth = attrs['BANDWIDTH'] ? parseInt(attrs['BANDWIDTH'], 10) : undefined
    const averageBandwidth = attrs['AVERAGE-BANDWIDTH']
      ? parseInt(attrs['AVERAGE-BANDWIDTH'], 10)
      : undefined
    const codecs = attrs['CODECS'] || undefined
    const resolution = attrs['RESOLUTION'] || undefined

    let width: number | undefined
    let height = 0
    if (resolution) {
      const resParts = resolution.toLowerCase().split('x')
      if (resParts.length === 2) {
        const parsedW = parseInt(resParts[0]!, 10)
        const parsedH = parseInt(resParts[1]!, 10)
        if (Number.isFinite(parsedW)) width = parsedW
        if (Number.isFinite(parsedH)) height = parsedH
      }
    }

    // Fallback: inspect filename like 2160p.m3u8, 4k.m3u8, 1080p.m3u8, 720p.m3u8
    const tier = normalizeQualityTier(height > 0 ? height : playlistFilename, width)
    const baseName = playlistFilename.replace(/\.m3u8$/i, '')
    const fallbackMp4 = `${baseName}.mp4`

    variants.push({
      quality: tier.quality,
      label: tier.label,
      badge: tier.badge,
      height: tier.height,
      width,
      resolution,
      bandwidth: Number.isFinite(bandwidth) ? bandwidth : undefined,
      averageBandwidth: Number.isFinite(averageBandwidth) ? averageBandwidth : undefined,
      codecs,
      playlistFilename,
      mp4Filename: fallbackMp4,
    })
  }

  return sortHlsVariantsDescending(variants)
}

export function parseVariantM3u8(
  content: string,
  fallbackMp4Name?: string,
): { mp4Filename: string; durationSeconds: number; isByteRange: boolean } {
  const lines = content.split(/\r?\n/)
  let mp4Filename = fallbackMp4Name || ''
  let totalDuration = 0
  let isByteRange = false

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]?.trim() || ''
    if (!line) continue

    if (line.startsWith('#EXT-X-MAP:')) {
      const uriMatch = line.match(/URI="([^"]+)"/i)
      if (uriMatch?.[1]) {
        mp4Filename = uriMatch[1].split('?')[0]!.split('/').pop() || uriMatch[1]
      }
    } else if (line.startsWith('#EXT-X-BYTERANGE:')) {
      isByteRange = true
    } else if (line.startsWith('#EXTINF:')) {
      const durStr = line.slice('#EXTINF:'.length).split(',')[0]?.trim() || '0'
      const dur = parseFloat(durStr)
      if (Number.isFinite(dur) && dur > 0) {
        totalDuration += dur
      }
    } else if (!line.startsWith('#') && !mp4Filename) {
      mp4Filename = line.split('?')[0]!.split('/').pop() || line
    }
  }

  return {
    mp4Filename: mp4Filename || 'video.mp4',
    durationSeconds: Math.round(totalDuration),
    isByteRange,
  }
}

export function formatDurationSecondsToHms(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00:00'
  const secs = Math.floor(totalSeconds)
  const hrs = Math.floor(secs / 3600)
  const mins = Math.floor((secs % 3600) / 60)
  const remSecs = secs % 60
  return [
    String(hrs).padStart(2, '0'),
    String(mins).padStart(2, '0'),
    String(remSecs).padStart(2, '0'),
  ].join(':')
}
