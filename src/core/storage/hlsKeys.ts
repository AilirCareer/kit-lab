export interface CleanedHlsFolderTitle {
  rawTitle: string
  cleanTitle: string
  episodeNumber?: number
  partNumber?: number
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
