import {
  cleanHlsFolderTitle,
  formatDeterministicHlsFolderKeyFromName,
  normalizeVideoTitleKey,
  type CleanedHlsFolderTitle,
} from '@/core/storage/hlsKeys'

export {
  cleanHlsFolderTitle,
  formatDeterministicHlsFolderKeyFromName,
  normalizeVideoTitleKey,
  type CleanedHlsFolderTitle,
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
