import type { Where } from 'payload'
import { siteConfig } from '@/config/site.config'
import {
  buildArabicHighlightRegex,
  buildArabicPhraseRegex,
  buildArabicWordBoundaryRegex,
  getArabicSearchVariants,
  normalizeArabic,
  splitQueryTokens,
} from '@/core/search/sanitizeText'

const includePagesInSearch =
  (siteConfig.search as typeof siteConfig.search & { includePages?: boolean }).includePages !== false

export const ALLOWED_SEARCH_COLLECTIONS: readonly string[] = [
  'posts',
  ...(includePagesInSearch ? (['pages'] as const) : []),
  ...(siteConfig.features.modules.books ? (['books'] as const) : []),
  ...(siteConfig.features.modules.videos ? (['videos', 'video-series'] as const) : []),
  ...(siteConfig.features.modules.audio ? (['audio'] as const) : []),
  ...(siteConfig.features.modules.galleries ? (['galleries'] as const) : []),
  ...(siteConfig.features.modules.microPosts ? (['tweets'] as const) : []),
] as const

export const NON_POST_SEARCH_COLLECTIONS = ALLOWED_SEARCH_COLLECTIONS.filter(
  (col) => col !== 'posts',
)

/**
 * Checks whether a category array (raw IDs, populated category docs, or search category items)
 * contains the specified category ID.
 */
export function hasCategoryId(categories: unknown, targetId: string): boolean {
  if (!Array.isArray(categories) || !targetId) return false
  for (const item of categories) {
    if (item == null) continue
    if (typeof item === 'string' || typeof item === 'number') {
      if (String(item).trim() === targetId) return true
      continue
    }
    if (typeof item === 'object') {
      const obj = item as { categoryID?: string | number | null; id?: string | number | null }
      const cid = obj.categoryID ?? obj.id
      if (cid != null && String(cid).trim() === targetId) return true
    }
  }
  return false
}

/**
 * Excludes posts belonging to configured ignored category IDs from search results if specified.
 */
export function isExcludedSearchPost(doc: {
  collectionType?: string | null
  doc?: { relationTo?: string | null } | null
  categories?: unknown
}): boolean {
  const col = doc.collectionType || doc.doc?.relationTo
  if (col !== 'posts') return false
  return siteConfig.search.ignoredCategoryIds.some((id) => hasCategoryId(doc.categories, id))
}

/**
 * Deduplicates search results while preserving input order (call after sorting so the
 * highest-ranked item wins). Deduplicates by canonical document key, href, and
 * same-collection normalized title (for titles >= 10 chars).
 */
export function dedupeSearchResults<
  T extends {
    collectionType: string
    slug: string
    href?: string
    title?: string
    _originalDocId?: string | number | null
  },
>(items: T[]): T[] {
  const seenDocKeys = new Set<string>()
  const seenHrefs = new Set<string>()
  const seenTitleKeys = new Set<string>()
  const out: T[] = []

  for (const item of items) {
    const docIdPart = item._originalDocId != null ? String(item._originalDocId) : item.slug
    const docKey = docIdPart ? `${item.collectionType}:${docIdPart}` : ''
    if (docKey && seenDocKeys.has(docKey)) continue

    const hrefKey = item.href ? item.href.trim() : ''
    if (hrefKey && seenHrefs.has(hrefKey)) continue

    const normTitle = normalizeArabic(item.title)
    const titleKey = normTitle.length >= 10 ? `${item.collectionType}:${normTitle}` : ''
    if (titleKey && seenTitleKeys.has(titleKey)) continue

    if (docKey) seenDocKeys.add(docKey)
    if (hrefKey) seenHrefs.add(hrefKey)
    if (titleKey) seenTitleKeys.add(titleKey)
    out.push(item)
  }

  return out
}

/**
 * Matches a document's `collectionType` against the active UI/API type filter.
 * Keeps `video-series` paired with `videos` when filtering by "المرئيات".
 */
export function matchesSearchTypeFilter(
  collectionType: string | null | undefined,
  activeType: string,
): boolean {
  if (!activeType || activeType === 'all') return true
  if (activeType === 'videos') {
    return collectionType === 'videos' || collectionType === 'video-series'
  }
  return collectionType === activeType
}

/**
 * Checks if a category should be excluded from search filters and result badges.
 * Excludes categories listed in `siteConfig.search.ignoredCategoryIds` and generic 'uncategorized'.
 */
export function isIgnoredCategory(category: {
  title?: string | null
  categoryID?: string | number | null
  id?: string | number | null
  slug?: string | null
  relationTo?: string | null
} | null | undefined): boolean {
  if (!category) return true

  const rawTitle = String(category.title || '').trim().toLowerCase()
  const rawSlug = String(category.slug || '').trim().toLowerCase()
  const rawId = String(category.categoryID ?? category.id ?? '').trim()

  if (category.relationTo === 'libraryCategories') {
    if (category.title !== undefined && !rawTitle) {
      return !rawId
    }
    return !rawId && !rawTitle
  }

  if (rawTitle === 'uncategorized' || rawTitle === 'غير مصنف') return true
  if (rawSlug === 'uncategorized') return true

  if (rawId && siteConfig.search.ignoredCategoryIds.includes(rawId)) {
    return true
  }

  // If neither title nor ID nor slug was provided
  if (!rawTitle && !rawId && !rawSlug) {
    return true
  }

  // If title was explicitly given and is empty, and no ID exists
  if (category.title !== undefined && !rawTitle && !rawId) {
    return true
  }

  return false
}

/**
 * Splits a query into individual search tokens (words).
 * Strips punctuation and excessive whitespace.
 */
export function extractSearchTokens(query: string): string[] {
  if (!query) return []
  return query
    .trim()
    .split(/[\s,،+؛;«»"']+/g)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
}

/**
 * Builds a Payload `Where` condition supporting multi-word token search.
 * Requires each meaningful content token (ignoring standalone Arabic stop words unless
 * the query contains only stop words) to appear in at least one searchable field.
 */
export function buildSearchQueryWhere(query: string): Where | null {
  const { contentTokens } = splitQueryTokens(query)
  if (contentTokens.length === 0) return null

  // Stay safely under Cloudflare D1's 100 bound-parameter limit
  const sqlTokens = contentTokens.slice(0, 4)
  const maxVariantsPerToken = sqlTokens.length >= 4 ? 3 : sqlTokens.length === 3 ? 4 : 6

  const tokenConditions: Where[] = []

  for (const token of sqlTokens) {
    const variants = getArabicSearchVariants(token).slice(0, maxVariantsPerToken)
    const orFields: Where[] = []
    for (const v of variants) {
      orFields.push(
        { title: { like: v } },
        { 'meta.title': { like: v } },
        { 'meta.description': { like: v } },
        { slug: { like: v } },
        { plainTextContent: { like: v } },
      )
    }
    tokenConditions.push({ or: orFields })
  }

  if (tokenConditions.length === 1) {
    return tokenConditions[0]
  }

  return { and: tokenConditions }
}

/**
 * Extracts the genuine original plain text from `plainTextContent`.
 *
 * In `beforeSync.ts`, `plainTextContent` was assembled with either:
 *   `${rawBodyText}\n\n${normalizedPart}` (current format)
 * or historically:
 *   [rawBodyText, docTitle, normTitle, normBody].join(' ')
 * To prevent duplicate match counting and inaccurate snippets, this function
 * isolates the original raw body text.
 */
export function extractOriginalPlainText(
  plainTextContent?: string | null,
  docTitle?: string,
): string {
  if (!plainTextContent) return ''
  const text = plainTextContent.trim()
  if (!text) return ''

  // Current separator format from beforeSync.ts
  const markerIdx = text.indexOf('\n\n')
  if (markerIdx > 0) {
    return text.substring(0, markerIdx).trim()
  }

  const trimmedTitle = docTitle?.trim() || ''
  if (trimmedTitle) {
    const normTitle = normalizeArabic(trimmedTitle)
    // Document had empty raw body text and only title copies were synced
    if (
      text === trimmedTitle ||
      text === normTitle ||
      text === `${trimmedTitle} ${normTitle}`
    ) {
      return ''
    }

    if (trimmedTitle.length >= 3) {
      if (normTitle && normTitle !== trimmedTitle) {
        const titleDivider = ` ${trimmedTitle} ${normTitle} `
        const divIndex = text.indexOf(titleDivider)
        if (divIndex > 0) {
          return text.substring(0, divIndex).trim()
        }
      }

      // Case where docTitle === normTitle (Set deduplicated normTitle)
      const titleIndex = text.lastIndexOf(` ${trimmedTitle} `)
      if (titleIndex > 0 && titleIndex >= Math.floor(text.length * 0.25)) {
        return text.substring(0, titleIndex).trim()
      }

      // Case where both docTitle === normTitle and rawBody === normBody
      if (text.endsWith(` ${trimmedTitle}`)) {
        return text.substring(0, text.length - trimmedTitle.length - 1).trim()
      }
    }
  }

  // Fallback symmetry check: if text is doubled (rawBodyText + normBody)
  if (text.length > 80) {
    const mid = Math.floor(text.length / 2)
    const sampleLen = Math.min(80, Math.floor(mid / 2))
    if (sampleLen >= 12) {
      const sample = normalizeArabic(text.substring(0, sampleLen))
      const secondHalf = text.substring(Math.max(0, mid - 60))
      if (sample && secondHalf.includes(sample)) {
        return text.substring(0, mid).trim()
      }
    }
  }

  return text
}

/**
 * Computes the minimum character span in `text` that covers at least one
 * word-boundary match of every token in `tokens`. Returns `Infinity` if not all appear.
 */
function computeMinimumTokenSpan(text: string, tokens: string[]): number {
  if (!text || tokens.length < 2) return Infinity

  const allHits: Array<{ pos: number; tokenIdx: number }> = []

  for (let tokenIdx = 0; tokenIdx < tokens.length; tokenIdx++) {
    const regex = buildArabicWordBoundaryRegex(tokens[tokenIdx], true)
    if (!regex) return Infinity

    let count = 0
    let match: RegExpExecArray | null
    while ((match = regex.exec(text)) !== null && count < 50) {
      allHits.push({ pos: match.index, tokenIdx })
      count++
      if (match[0].length === 0) regex.lastIndex++
    }

    if (count === 0) return Infinity
  }

  allHits.sort((a, b) => a.pos - b.pos)

  const counts = new Int32Array(tokens.length)
  let covered = 0
  let left = 0
  let minSpan = Infinity

  for (let right = 0; right < allHits.length; right++) {
    const rIdx = allHits[right].tokenIdx
    if (counts[rIdx] === 0) covered++
    counts[rIdx]++

    while (covered === tokens.length) {
      const span = allHits[right].pos - allHits[left].pos
      if (span < minSpan) minSpan = span

      const lIdx = allHits[left].tokenIdx
      counts[lIdx]--
      if (counts[lIdx] === 0) covered--
      left++
    }
  }

  return minSpan
}

export interface RelevanceScoreResult {
  score: number
  matchCount: number
  contentSnippet: string
}

/**
 * Context-aware Arabic relevance scoring & match counting algorithm.
 * Evaluates:
 * 1. Hard relevance gate requiring valid Arabic word/affix-boundary matches for content tokens.
 * 2. Tier 1: Exact / inflected full-phrase matches (preserving stop words in context).
 * 3. Tier 2: Sentence/paragraph proximity between content tokens.
 * 4. Tier 3-4: Content-token field weights and multi-token coverage bonuses.
 * 5. Tier 5: Accurate word-bounded match counting and centered best-passage snippet extraction.
 */
export function computeRelevanceAndMatches(
  doc: {
    title?: string | null
    slug?: string | null
    meta?: { title?: string | null; description?: string | null } | null
    plainTextContent?: string | null
    collectionType?: string | null
    publishedAt?: string | null
    createdAt?: string | null
    categories?: Array<{
      title?: string | null
      categoryID?: string | number | null
      relationTo?: string | null
    }> | null
  },
  query: string,
): RelevanceScoreResult {
  if (!query || !query.trim()) {
    return { score: 0, matchCount: 0, contentSnippet: '' }
  }

  const rawQuery = query.trim()
  const normQuery = normalizeArabic(rawQuery)
  const { contentTokens } = splitQueryTokens(rawQuery)

  if (contentTokens.length === 0) {
    return { score: 0, matchCount: 0, contentSnippet: '' }
  }

  const docTitle = String(doc.title || doc.meta?.title || '').trim()
  const normTitle = normalizeArabic(docTitle)

  const metaTitle = String(doc.meta?.title || '').trim()
  const metaDesc = String(doc.meta?.description || '').trim()
  const slug = String(doc.slug || '').trim().toLowerCase()
  const catText = (doc.categories || [])
    .filter((c) => !isIgnoredCategory(c))
    .map((c) => String(c.title || '').trim())
    .filter(Boolean)
    .join(' ')

  // Extract clean original body text
  const cleanBody = extractOriginalPlainText(doc.plainTextContent, docTitle)

  // Evaluate word-boundary matches for each content token across all fields
  let validTokensInTitle = 0
  let validTokensInDoc = 0
  const tokenHits: Array<{
    inTitle: boolean
    inMetaTitle: boolean
    inMetaDesc: boolean
    inSlug: boolean
    inBody: boolean
    inCategory: boolean
  }> = []

  for (const token of contentTokens) {
    const normToken = normalizeArabic(token)
    const wordRegex = buildArabicWordBoundaryRegex(token, false)

    const inTitle = Boolean(wordRegex && wordRegex.test(docTitle))
    const inMetaTitle = !inTitle && Boolean(wordRegex && wordRegex.test(metaTitle))
    const inMetaDesc = Boolean(wordRegex && wordRegex.test(metaDesc))
    const inBody = Boolean(wordRegex && wordRegex.test(cleanBody))
    const inCategory = Boolean(wordRegex && catText && wordRegex.test(catText))
    const inSlug = Boolean(
      normToken && (slug.includes(encodeURIComponent(normToken)) || slug.includes(normToken)),
    )

    if (inTitle || inMetaTitle) validTokensInTitle++
    if (inTitle || inMetaTitle || inMetaDesc || inBody || inCategory || inSlug) validTokensInDoc++

    tokenHits.push({ inTitle, inMetaTitle, inMetaDesc, inSlug, inBody, inCategory })
  }

  // Gate 1: Exclude accidental mid-word substring matches
  if (validTokensInDoc === 0) {
    return { score: 0, matchCount: 0, contentSnippet: '' }
  }

  // Gate 2: Multi-word queries must cover required content tokens at real word boundaries
  if (contentTokens.length >= 2 && contentTokens.length <= 3 && validTokensInDoc < contentTokens.length) {
    return { score: 0, matchCount: 0, contentSnippet: '' }
  }
  if (contentTokens.length >= 4 && validTokensInDoc < Math.ceil(contentTokens.length * 0.75)) {
    return { score: 0, matchCount: 0, contentSnippet: '' }
  }

  let score = 0
  let totalMatches = 0

  // -------------------------------------------------------------
  // Tier 1: Full-phrase match evaluation (Inflected Phrase Bonus)
  // -------------------------------------------------------------
  const phraseRegex = buildArabicPhraseRegex(rawQuery, false)

  if (normTitle && normQuery && normTitle === normQuery) {
    score += 300
  } else if (normTitle && normQuery && normTitle.startsWith(normQuery)) {
    score += 200
  } else if (phraseRegex && phraseRegex.test(docTitle)) {
    score += 140
  }

  if (phraseRegex && phraseRegex.test(metaDesc)) {
    score += 60
  }

  if (phraseRegex && phraseRegex.test(cleanBody)) {
    score += 100
  }

  // -------------------------------------------------------------
  // Tier 2: Token proximity bonus (same clause / sentence)
  // -------------------------------------------------------------
  if (contentTokens.length >= 2) {
    const bodySpan = cleanBody ? computeMinimumTokenSpan(cleanBody, contentTokens) : Infinity
    const titleSpan = docTitle ? computeMinimumTokenSpan(docTitle, contentTokens) : Infinity
    const minSpan = Math.min(bodySpan, titleSpan)

    if (minSpan <= 50) {
      score += 85
    } else if (minSpan <= 120) {
      score += 45
    }
  }

  // -------------------------------------------------------------
  // Tier 3: Individual content-token word-boundary scoring
  // -------------------------------------------------------------
  for (const hit of tokenHits) {
    if (hit.inTitle || hit.inMetaTitle) score += 65
    if (hit.inCategory) score += 30
    if (hit.inMetaDesc) score += 25
    if (hit.inSlug) score += 20
    if (hit.inBody) score += 20
  }

  // -------------------------------------------------------------
  // Tier 4: Multi-token coverage bonus
  // -------------------------------------------------------------
  if (contentTokens.length > 1) {
    if (validTokensInDoc === contentTokens.length) {
      score += 80
    } else {
      score += Math.round((validTokensInDoc / contentTokens.length) * 40)
    }

    if (validTokensInTitle === contentTokens.length) {
      score += 70
    }
  }

  // -------------------------------------------------------------
  // Tier 5: Accurate Match Counting across Title + Original Body
  // -------------------------------------------------------------
  const highlightRegex = buildArabicHighlightRegex(rawQuery)
  if (highlightRegex) {
    const titleMatches = (docTitle.match(highlightRegex) || []).length
    const bodyMatches = (cleanBody.match(highlightRegex) || []).length
    const descMatches = (metaDesc.match(highlightRegex) || []).length

    const contentMatchesCount = cleanBody ? bodyMatches : descMatches
    totalMatches = titleMatches + contentMatchesCount

    // Frequency score component (capped to avoid keyword-stuffing skew)
    score += Math.min(totalMatches * 4, 40)
  }

  if (totalMatches === 0 && score > 0) {
    totalMatches = 1
  }

  // -------------------------------------------------------------
  // Centered Best-Passage Snippet Extraction
  // -------------------------------------------------------------
  const contentSnippet = getContentSnippet(cleanBody || metaDesc, rawQuery, 170)

  return {
    score,
    matchCount: totalMatches,
    contentSnippet,
  }
}

/**
 * Extracts a relevant snippet from content around the best query passage.
 * Prioritizes full inflected phrases, then the densest window of content tokens,
 * and snaps boundaries to whitespace so Arabic words are not sliced mid-word.
 */
export function getContentSnippet(
  content: string | null | undefined,
  query: string,
  maxLength = 170,
): string {
  if (!content) return ''
  const trimmedQuery = query.trim()
  if (!trimmedQuery) return content.substring(0, maxLength)

  let matchIndex = -1

  // Stage 1: Full inflected phrase match
  const phraseRegex = buildArabicPhraseRegex(trimmedQuery, false)
  if (phraseRegex) {
    const m = phraseRegex.exec(content)
    if (m) matchIndex = m.index
  }

  // Stage 2: Best content-token density window
  if (matchIndex === -1) {
    const { contentTokens } = splitQueryTokens(trimmedQuery)
    const occurrences: Array<{ index: number; tokenIdx: number }> = []

    contentTokens.forEach((token, tokenIdx) => {
      const r = buildArabicWordBoundaryRegex(token, true)
      if (!r) return
      let m: RegExpExecArray | null
      let count = 0
      while ((m = r.exec(content)) !== null && count < 60) {
        occurrences.push({ index: m.index, tokenIdx })
        count++
        if (m[0].length === 0) r.lastIndex++
      }
    })

    if (occurrences.length > 0) {
      occurrences.sort((a, b) => a.index - b.index)
      const windowWidth = Math.floor(maxLength * 0.7)
      let bestScore = -1
      let bestStartIndex = occurrences[0].index

      for (let i = 0; i < occurrences.length; i++) {
        const windowStart = occurrences[i].index
        const windowEnd = windowStart + windowWidth
        const distinct = new Set<number>()
        let totalInWindow = 0

        for (let j = i; j < occurrences.length && occurrences[j].index <= windowEnd; j++) {
          distinct.add(occurrences[j].tokenIdx)
          totalInWindow++
        }

        const windowScore = distinct.size * 100 + totalInWindow
        if (windowScore > bestScore) {
          bestScore = windowScore
          bestStartIndex = windowStart
        }
      }

      matchIndex = bestStartIndex
    }
  }

  // Stage 3: Fallback normalized phrase search
  if (matchIndex === -1) {
    const normalizedContent = normalizeArabic(content)
    const normalizedQuery = normalizeArabic(trimmedQuery)
    if (normalizedQuery) {
      matchIndex = normalizedContent.indexOf(normalizedQuery)
    }
  }

  if (matchIndex === -1) {
    return content.substring(0, maxLength)
  }

  // Center snippet around match and snap boundaries to whitespace
  let start = Math.max(0, matchIndex - Math.floor(maxLength / 3))
  let end = Math.min(content.length, start + maxLength)

  const wordCharRegex = /[\p{L}\p{M}\p{N}]/u
  if (start > 0 && wordCharRegex.test(content[start - 1]) && wordCharRegex.test(content[start])) {
    const nextSpace = content.indexOf(' ', start)
    if (nextSpace !== -1 && nextSpace - start <= 15) {
      start = nextSpace + 1
    }
  }

  if (end < content.length && wordCharRegex.test(content[end - 1]) && wordCharRegex.test(content[end])) {
    const prevSpace = content.lastIndexOf(' ', end)
    if (prevSpace > start && end - prevSpace <= 15) {
      end = prevSpace
    }
  }

  let snippet = content.substring(start, end).trim()
  if (start > 0) snippet = '…' + snippet
  if (end < content.length) snippet = snippet + '…'

  return snippet
}

/**
 * Formats match count into natural Arabic and English labels.
 * Follows Arabic dual and plural grammar:
 * - 1: تطابق واحد
 * - 2: تطابقان
 * - 3..10: X تطابقات
 * - 11+: X تطابقاً
 */
export function formatMatchCountLabel(count: number, isEnglish = false): string {
  if (count <= 0) return ''
  if (isEnglish) {
    return count === 1 ? '1 match' : `${count} matches`
  }
  if (count === 1) return 'تطابق واحد'
  if (count === 2) return 'تطابقان'
  if (count >= 3 && count <= 10) return `${count} تطابقات`
  return `${count} تطابقاً`
}

