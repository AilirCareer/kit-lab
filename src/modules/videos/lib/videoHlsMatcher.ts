export interface CleanedHlsFolderTitle {
  rawTitle: string
  cleanTitle: string
  episodeNumber?: number
  partNumber?: number
}

export interface MatchableVideoCandidate {
  id: number | string
  title?: string | null
  slug?: string | null
  _status?: string | null
  episodeNumber?: number | null
  partNumber?: number | null
  hlsStream?: {
    masterUrl?: string | null
    folderKey?: string | null
    maxQuality?: string | null
  } | null
  videoFile?: unknown
}

export function hasHlsStream(doc?: MatchableVideoCandidate | null): boolean {
  return Boolean(typeof doc?.hlsStream?.masterUrl === 'string' && doc.hlsStream.masterUrl.trim())
}

function toUtf8Bytes(input: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input)
  }
  const bytes: number[] = []
  for (let i = 0; i < input.length; i++) {
    const code = input.codePointAt(i)!
    if (code > 0xffff) i++
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      )
    }
  }
  return new Uint8Array(bytes)
}

function hashUtf8Hex(input: string): string {
  const bytes = toUtf8Bytes(input)
  let h1 = 0x811c9dc5
  let h2 = 0x811c9dc5 ^ 0x9e3779b9
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!
    h1 ^= b
    h1 = Math.imul(h1, 0x01000193) >>> 0
    h2 ^= b ^ (i & 0xff)
    h2 = Math.imul(h2, 0x01000193) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`
}

function toAsciiDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
}

export function cleanHlsFolderTitle(rawName: string): CleanedHlsFolderTitle {
  const rawTitle = String(rawName || '')
    .trim()
    .replace(/\.(mp4|mov|mkv|m3u8)$/i, '')
    .trim()

  const asciiForNums = toAsciiDigits(rawTitle)

  let episodeNumber: number | undefined
  const leadingEpisodeMatch = asciiForNums.match(/^[\(（](\d+)[\)）]/)
  if (leadingEpisodeMatch?.[1]) {
    episodeNumber = parseInt(leadingEpisodeMatch[1], 10)
  } else {
    const ramadanMatch = asciiForNums.match(/[–—―−-]\s*(\d+)\s*شهر رمضان/)
    if (ramadanMatch?.[1]) {
      episodeNumber = parseInt(ramadanMatch[1], 10)
    }
  }

  let partNumber: number | undefined
  const trailingPartMatch = asciiForNums.match(/[\(（](\d+)[\)）]\s*$/)
  if (trailingPartMatch?.[1]) {
    partNumber = parseInt(trailingPartMatch[1], 10)
  }

  const cleanTitle = rawTitle
    .replace(/^[\(（][0-9٠-٩۰-۹]+[\)）]\s*/, '')
    .replace(/_HD$/i, '')
    .trim()

  return {
    rawTitle,
    cleanTitle: cleanTitle || rawTitle,
    episodeNumber: Number.isFinite(episodeNumber) ? episodeNumber : undefined,
    partNumber: Number.isFinite(partNumber) ? partNumber : undefined,
  }
}

export function normalizeVideoTitleKey(text: string): string {
  if (!text) return ''

  return toAsciiDigits(String(text))
    .replace(/\.(mp4|mov|mkv|m3u8)$/i, '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/["'“”‘’«»….,،؛:!؟?()（）\[\]]/g, ' ')
    .replace(/[–—―−_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function getCandidateMediaMeta(doc: MatchableVideoCandidate): {
  alt: string
  filename: string
} {
  if (!doc.videoFile || typeof doc.videoFile !== 'object') {
    return { alt: '', filename: '' }
  }
  const vf = doc.videoFile as { alt?: unknown; filename?: unknown }
  return {
    alt: typeof vf.alt === 'string' ? vf.alt.trim() : '',
    filename: typeof vf.filename === 'string' ? vf.filename.trim() : '',
  }
}

function scoreEpisodePartTieBreaker(
  doc: MatchableVideoCandidate,
  parsed: CleanedHlsFolderTitle,
): number {
  let bonus = 0
  if (parsed.episodeNumber !== undefined && doc.episodeNumber === parsed.episodeNumber) {
    bonus += 4
  }
  if (parsed.partNumber !== undefined && doc.partNumber === parsed.partNumber) {
    bonus += 2
  }
  return bonus
}

export function formatDeterministicHlsFolderKeyFromName(folderName: string): string {
  const cleanTitle =
    cleanHlsFolderTitle(folderName).cleanTitle || String(folderName || '').trim() || 'hls-video'
  const normalizedKey = normalizeVideoTitleKey(cleanTitle) || cleanTitle.toLowerCase()
  const hash = hashUtf8Hex(normalizedKey)
  const asciiSlug = cleanTitle
    .trim()
    .replace(/[/\\]+/g, '-')
    .replace(/[^\w\d-_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
  return asciiSlug ? `hls/pkg-${hash}-${asciiSlug}` : `hls/pkg-${hash}`
}

export function findBestMatchingVideo<T extends MatchableVideoCandidate>(
  folderName: string,
  folderKey: string,
  candidates: T[],
): T | null {
  if (!candidates || candidates.length === 0) return null

  const cleanFolderKey = (folderKey || '').trim()
  const parsed = cleanHlsFolderTitle(folderName)

  // 1. Exact hlsStream.folderKey match
  if (cleanFolderKey) {
    const byFolderKey = candidates.find(
      (doc) => (doc.hlsStream?.folderKey || '').trim() === cleanFolderKey,
    )
    if (byFolderKey) return byFolderKey
  }

  // 2. Exact title, cleanTitle, or slug match (preferring candidates that already have HLS)
  const rawLower = parsed.rawTitle.toLowerCase()
  const cleanLower = parsed.cleanTitle.toLowerCase()
  const exactMatches: T[] = []
  for (const doc of candidates) {
    const docTitle = (doc.title || '').trim().toLowerCase()
    const docSlug = (doc.slug || '').trim().toLowerCase()
    if (
      (docTitle && (docTitle === cleanLower || docTitle === rawLower)) ||
      (docSlug && (docSlug === cleanLower || docSlug === rawLower))
    ) {
      exactMatches.push(doc)
    }
  }
  if (exactMatches.length > 0) {
    return exactMatches.find((doc) => hasHlsStream(doc)) ?? exactMatches[0]!
  }

  // 3. Normalized title key match (cleanTitle or rawTitle) with HLS & episode/part tie-breaking
  const normClean = normalizeVideoTitleKey(parsed.cleanTitle)
  const normRaw = normalizeVideoTitleKey(parsed.rawTitle)
  const targetKeys = new Set([normClean, normRaw].filter(Boolean))

  let bestTitleMatch: T | null = null
  let bestTitleScore = -1

  for (const doc of candidates) {
    const normDocTitle = normalizeVideoTitleKey(doc.title || '')
    const normDocSlug = normalizeVideoTitleKey((doc.slug || '').replace(/-/g, ' '))
    let baseScore = 0
    if (normDocTitle && normDocTitle === normClean) {
      baseScore = 100
    } else if (normDocTitle && targetKeys.has(normDocTitle)) {
      baseScore = 90
    } else if (normDocSlug && targetKeys.has(normDocSlug)) {
      baseScore = 80
    }

    if (baseScore > 0) {
      const score =
        baseScore + scoreEpisodePartTieBreaker(doc, parsed) + (hasHlsStream(doc) ? 10 : 0)
      if (score > bestTitleScore) {
        bestTitleScore = score
        bestTitleMatch = doc
      }
    }
  }

  if (bestTitleMatch) return bestTitleMatch

  // 4. Normalized match against old videoFile alt or filename
  let bestMediaMatch: T | null = null
  let bestMediaScore = -1

  for (const doc of candidates) {
    const media = getCandidateMediaMeta(doc)
    const normAlt = normalizeVideoTitleKey(media.alt)
    const normFilename = normalizeVideoTitleKey(media.filename)
    let baseScore = 0

    if (normAlt && targetKeys.has(normAlt)) {
      baseScore = 70
    } else if (normFilename && targetKeys.has(normFilename)) {
      baseScore = 60
    } else if (normFilename && normClean && normFilename.includes(normClean)) {
      baseScore = 50
    }

    if (baseScore > 0) {
      const score =
        baseScore + scoreEpisodePartTieBreaker(doc, parsed) + (hasHlsStream(doc) ? 5 : 0)
      if (score > bestMediaScore) {
        bestMediaScore = score
        bestMediaMatch = doc
      }
    }
  }

  return bestMediaMatch
}
