const LEGACY_ARABIC_GLYPHS_REGEX = /[\u06A9\u06AA\u06BE\u06C1\u06CC\uFB50-\uFDCF\uFE70-\uFEFF]/

/**
 * Normalizes legacy PDF/Word Arabic Presentation Forms (FB50-FDCF, FE70-FEFF)
 * and mis-encoded Farsi/Urdu Kaf/Yeh/Heh glyphs into standard Unicode Arabic
 * without altering spacing, diacritics, or Quranic Uthmani characters.
 */
export function normalizeLegacyArabicGlyphs(text: string): string {
  if (!text || !LEGACY_ARABIC_GLYPHS_REGEX.test(text)) return text
  return text
    .replace(/[\uFB50-\uFDCF\uFE70-\uFEFF]+/g, (segment) => segment.normalize('NFKC'))
    .replace(/\u06CC/g, '\u064A')
    .replace(/[\u06A9\u06AA]/g, '\u0643')
    .replace(/[\u06BE\u06C1]/g, '\u0647')
}

/**
 * Sanitizes plain text by decoding common HTML entities (&nbsp;, &amp;, &quot;, &#039;, etc.),
 * normalizing legacy Arabic presentation glyphs, stripping non-breaking spaces, and collapsing extra whitespace.
 */
export function sanitizeText(text?: string | null): string {
  if (!text) return ''
  const cleaned = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/&#x0*a0;/gi, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&rlm;/gi, '')
    .replace(/&lrm;/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  return normalizeLegacyArabicGlyphs(cleaned)
}

/**
 * Normalizes Arabic text for flexible search and comparison:
 * - Strips all Arabic diacritics / tashkeel (َ ً ُ ٌ ِ ٍ ْ ّ)
 * - Normalizes various forms of Alif (أ, إ, آ, ٱ -> ا)
 * - Normalizes Taa Marbuta (ة -> ه)
 * - Normalizes Alif Maqsura (ى -> ي)
 * - Removes Tatweel / Kashida (ـ)
 */
export function normalizeArabic(text?: string | null): string {
  if (!text) return ''
  return sanitizeText(text)
    // Strip diacritics (tashkeel)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    // Normalize Alif forms
    .replace(/[إأآٱ]/g, 'ا')
    // Normalize Alif Maqsura to Yaa
    .replace(/ى/g, 'ي')
    // Normalize Taa Marbuta to Haa
    .replace(/ة/g, 'ه')
    .toLowerCase()
}

/**
 * Normalized set of common Arabic stop words (prepositions, particles, negations,
 * demonstratives, relative pronouns, pronouns, and auxiliaries).
 * Stored in `normalizeArabic` form (no diacritics, أ/إ/آ/ٱ -> ا, ى -> ي, ة -> ه).
 */
export const ARABIC_STOP_WORDS = new Set<string>([
  'في',
  'من',
  'الي',
  'علي',
  'عن',
  'مع',
  'ب',
  'ل',
  'ك',
  'و',
  'ف',
  'ثم',
  'او',
  'ام',
  'بل',
  'لكن',
  'لا',
  'ما',
  'لم',
  'لن',
  'ليس',
  'ان',
  'كان',
  'كانت',
  'كانوا',
  'قد',
  'لقد',
  'سوف',
  'حتي',
  'منذ',
  'مذ',
  'كي',
  'لكي',
  'لو',
  'لولا',
  'اما',
  'اذا',
  'اذ',
  'اي',
  'نعم',
  'بلي',
  'كلا',
  'هلا',
  'الا',
  'غير',
  'سوي',
  'هذا',
  'هذه',
  'هذان',
  'هاتان',
  'هؤلاء',
  'ذلك',
  'تلك',
  'ذلكم',
  'اولئك',
  'هنا',
  'هناك',
  'هنالك',
  'ذاك',
  'الذي',
  'التي',
  'اللذان',
  'اللتان',
  'الذين',
  'اللاتي',
  'اللائي',
  'اللواتي',
  'انا',
  'نحن',
  'انت',
  'انتم',
  'انتن',
  'هو',
  'هي',
  'هما',
  'هم',
  'هن',
  'اياه',
  'اياك',
  'بعض',
  'كل',
  'جميع',
  'كلتا',
  'بين',
  'عند',
  'حول',
  'فوق',
  'تحت',
  'امام',
  'خلف',
  'وراء',
  'قبل',
  'بعد',
  'ضد',
  'نحو',
  'دون',
  'بدون',
  'خلال',
  'عبر',
  'لدي',
  'لدن',
  'ذات',
  'ذو',
  'ذي',
  'ذوي',
  'اولي',
  'اولو',
])

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g
const ARABIC_DIACRITICS_OPT = '[\\u064B-\\u065F\\u0670\\u0640]*'
const ARABIC_LETTER_REGEX = /[\u0621-\u064A]/

/**
 * Attached Arabic prefixes allowed on content words (e.g. ال، وال، بال، لل، و، ف، ب، ل، ك، س).
 */
export const ARABIC_WORD_PREFIX_OPT =
  '(?:(?:[وفبلكس][\\u064B-\\u065F\\u0670\\u0640]*)?(?:ال|لل)[\\u064B-\\u065F\\u0670\\u0640]*|[وفبلكس][\\u064B-\\u065F\\u0670\\u0640]*)?'

/**
 * Common Arabic inflectional/pronominal suffixes allowed on content words.
 */
export const ARABIC_WORD_SUFFIX_OPT =
  '(?:وا|ون|ين|ان|ات|تم|تن|نا|ها|هم|هن|كم|كن|ية|يه|[اأإآٱةهويى])[\\u064B-\\u065F\\u0670\\u0640]*'

/**
 * Checks whether a token is a common Arabic stop word (or single-letter conjunction + stop word).
 */
export function isArabicStopWord(token: string): boolean {
  const norm = normalizeArabic(token)
  if (!norm || norm.length <= 1) return true
  if (ARABIC_STOP_WORDS.has(norm)) return true

  // Handle single-letter conjunctions (و، ف، ب، ل) attached to a stop word (e.g. ولا، فلا، وفي، ومن)
  if (norm.length >= 3 && /^[وفبل]/.test(norm)) {
    const rest = norm.slice(1)
    if (ARABIC_STOP_WORDS.has(rest)) return true
  }

  return false
}

/**
 * Splits a search query into all tokens, meaningful content tokens, and stop-word tokens.
 * Falls back to treating all tokens as content tokens when a query consists solely of stop words.
 */
export function splitQueryTokens(query: string): {
  allTokens: string[]
  contentTokens: string[]
  stopTokens: string[]
} {
  if (!query) {
    return { allTokens: [], contentTokens: [], stopTokens: [] }
  }

  const allTokens = query
    .trim()
    .split(/[\s,،+؛;«»"']+/g)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)

  if (allTokens.length === 0) {
    return { allTokens: [], contentTokens: [], stopTokens: [] }
  }

  const contentTokens: string[] = []
  const stopTokens: string[] = []

  for (const token of allTokens) {
    const cleanLen = token.replace(ARABIC_DIACRITICS_REGEX, '').length
    if (isArabicStopWord(token) || cleanLen < 2) {
      stopTokens.push(token)
    } else {
      contentTokens.push(token)
    }
  }

  if (contentTokens.length === 0) {
    return {
      allTokens,
      contentTokens: [...allTokens],
      stopTokens: [],
    }
  }

  return { allTokens, contentTokens, stopTokens }
}

/**
 * Generates search variants for an Arabic search query.
 * Handles Hamza forms, definite article stripping, plural Alif al-Fariqa (و <-> وا),
 * Taa Marbuta (ة <-> ه), and Alif Maqsura (ي <-> ى).
 */
export function getArabicSearchVariants(query: string): string[] {
  const raw = query.trim()
  if (!raw) return []

  const variants = new Set<string>()
  variants.add(raw)

  const normalized = normalizeArabic(raw)
  if (normalized) variants.add(normalized)

  // Definite article / attached prefix variants (ال، وال، بال، كال، فال، لل)
  const prefixMatch = raw.match(/^(ال|وال|بال|كال|فال|لل)(.+)$/)
  if (prefixMatch) {
    const [, prefix, stem] = prefixMatch
    const normStem = normalizeArabic(stem)
    if (normStem.length >= 3) {
      variants.add(stem)
      variants.add(normStem)
      if (stem.startsWith('ا')) {
        variants.add(prefix + 'أ' + stem.slice(1))
        variants.add(prefix + 'إ' + stem.slice(1))
        variants.add(prefix + 'آ' + stem.slice(1))
        variants.add('أ' + stem.slice(1))
        variants.add('إ' + stem.slice(1))
      } else if (stem.startsWith('أ') || stem.startsWith('إ') || stem.startsWith('آ')) {
        variants.add(prefix + 'ا' + stem.slice(1))
        variants.add('ا' + stem.slice(1))
      }
    }
  } else if (raw.startsWith('ا')) {
    // Initial Alif without definite article
    variants.add('أ' + raw.slice(1))
    variants.add('إ' + raw.slice(1))
    variants.add('آ' + raw.slice(1))
  } else if (raw.startsWith('أ') || raw.startsWith('إ') || raw.startsWith('آ')) {
    variants.add('ا' + raw.slice(1))
  }

  // Plural Waw / silent Alif al-Fariqa (e.g., تشربو <-> تشربوا)
  if (raw.endsWith('و') && raw.length >= 3) {
    variants.add(raw + 'ا')
    if (normalized) variants.add(normalized + 'ا')
  } else if (raw.endsWith('وا') && raw.length >= 4) {
    variants.add(raw.slice(0, -1))
    if (normalized) variants.add(normalized.slice(0, -1))
  }

  // If query ends with 'ة' or 'ه'
  if (raw.endsWith('ة')) {
    variants.add(raw.slice(0, -1) + 'ه')
  } else if (raw.endsWith('ه')) {
    variants.add(raw.slice(0, -1) + 'ة')
  }

  // If query ends with 'ي' or 'ى'
  if (raw.endsWith('ي')) {
    variants.add(raw.slice(0, -1) + 'ى')
  } else if (raw.endsWith('ى')) {
    variants.add(raw.slice(0, -1) + 'ي')
  }

  return Array.from(variants).filter(Boolean)
}

/**
 * Strips common Arabic prefixes and plural/inflectional suffixes to align surface forms
 * (e.g. الإسلام -> إسلام, تشربوا -> تشرب, المسلمون -> مسلم) while avoiding over-stemming short roots.
 */
function stripCommonArabicAffixes(term: string): string {
  let clean = term.replace(ARABIC_DIACRITICS_REGEX, '').trim()
  if (!clean) return ''

  if (clean.length >= 5 && /^(وال|بال|كال|فال)/.test(clean)) {
    const candidate = clean.slice(3)
    if (!isArabicStopWord(candidate)) clean = candidate
  } else if (clean.length >= 4 && /^(ال|لل)/.test(clean)) {
    const candidate = clean.slice(2)
    if (!isArabicStopWord(candidate)) clean = candidate
  }

  if (clean.length >= 6 && /(وا|ون|ين|ات|ها|هم)$/.test(clean)) {
    const candidate = clean.slice(0, -2)
    if (!isArabicStopWord(candidate)) clean = candidate
  } else if (clean.length >= 4 && clean.endsWith('وا')) {
    const candidate = clean.slice(0, -1)
    if (!isArabicStopWord(candidate)) clean = candidate
  }

  return clean
}

function termToArabicPattern(term: string): string {
  // Strip diacritics and tatweel from the search term itself first
  const clean = term.replace(ARABIC_DIACRITICS_REGEX, '').trim()
  if (!clean) return ''

  let out = ''
  let i = 0
  while (i < clean.length) {
    const ch = clean[i]
    if (/\s/.test(ch)) {
      while (i < clean.length && /\s/.test(clean[i])) i++
      out += '\\s+'
      continue
    }

    if (/[اأإآٱ]/.test(ch)) {
      out += `[اأإآٱ]${ARABIC_DIACRITICS_OPT}`
    } else if (/[ةه]/.test(ch)) {
      out += `[ةه]${ARABIC_DIACRITICS_OPT}`
    } else if (/[يى]/.test(ch)) {
      out += `[يى]${ARABIC_DIACRITICS_OPT}`
    } else if (/[ؤو]/.test(ch)) {
      out += `[ؤو]${ARABIC_DIACRITICS_OPT}`
    } else if (/[\u0621-\u064A]/.test(ch)) {
      out += `${ch}${ARABIC_DIACRITICS_OPT}`
    } else {
      out += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }
    i++
  }

  return out
}

/**
 * Builds an affix-aware, non-capturing regex pattern for a single token.
 * Stop words only allow conjunction prefixes (و/ف/ب) and no suffixes so they never match mid-word.
 */
function buildTokenPattern(token: string, allowStopWordAffixes = false): string {
  const clean = token.replace(ARABIC_DIACRITICS_REGEX, '').trim()
  if (!clean) return ''

  const basePattern = termToArabicPattern(clean)
  if (!basePattern) return ''

  if (!ARABIC_LETTER_REGEX.test(clean)) {
    return basePattern
  }

  if (!allowStopWordAffixes && isArabicStopWord(clean)) {
    return `(?:[وفب]${ARABIC_DIACRITICS_OPT})?${basePattern}`
  }

  const stem = stripCommonArabicAffixes(clean)
  const stemPattern = stem && stem !== clean ? termToArabicPattern(stem) : ''
  const corePattern = stemPattern ? `(?:${basePattern}|${stemPattern})` : basePattern

  return `${ARABIC_WORD_PREFIX_OPT}${corePattern}(?:${ARABIC_WORD_SUFFIX_OPT})?`
}

/**
 * Builds a word-boundary RegExp for a single token (tolerating Arabic prefixes/suffixes and diacritics).
 */
export function buildArabicWordBoundaryRegex(token: string, global = false): RegExp | null {
  const pattern = buildTokenPattern(token, false)
  if (!pattern) return null

  const flags = global ? 'gui' : 'ui'
  try {
    return new RegExp(
      `(?<=^|[^\\p{L}\\p{M}\\p{N}])(?:${pattern})(?=$|[^\\p{L}\\p{M}\\p{N}])`,
      flags,
    )
  } catch {
    const fallbackFlags = global ? 'gi' : 'i'
    return new RegExp(`(?:${pattern})`, fallbackFlags)
  }
}

function buildPhraseInnerPattern(tokens: string[]): string {
  const tokenPatterns = tokens
    .map((t) => buildTokenPattern(t, false))
    .filter(Boolean)

  if (tokenPatterns.length === 0) return ''
  return tokenPatterns.join('[\\s,،؛;\\-:()«»"\']+')
}

/**
 * Builds an affix-tolerant RegExp matching the full contiguous query phrase at word boundaries.
 * Allows stop words inside the phrase (e.g. "لا تشربو" matches "لا تشربوا" and "ولا تشربوا").
 */
export function buildArabicPhraseRegex(query: string, global = false): RegExp | null {
  const { allTokens } = splitQueryTokens(query)
  if (allTokens.length === 0) return null

  const inner = buildPhraseInnerPattern(allTokens)
  if (!inner) return null

  const flags = global ? 'gui' : 'ui'
  try {
    return new RegExp(
      `(?<=^|[^\\p{L}\\p{M}\\p{N}])(?:${inner})(?=$|[^\\p{L}\\p{M}\\p{N}])`,
      flags,
    )
  } catch {
    const fallbackFlags = global ? 'gi' : 'i'
    return new RegExp(`(?:${inner})`, fallbackFlags)
  }
}

/**
 * Builds a single-capture-group global case-insensitive RegExp `/(pattern1|pattern2)/gui`
 * that matches the full query phrase and individual content words at Arabic word boundaries,
 * tolerating Arabic diacritics (tashkeel), tatweel, prefixes/suffixes, and orthographic variants.
 * Stop words are matched ONLY when part of a multi-word phrase (unless the query has only stop words).
 */
export function buildArabicHighlightRegex(query: string): RegExp | null {
  const trimmed = query.trim()
  if (!trimmed) return null

  const { allTokens, contentTokens } = splitQueryTokens(trimmed)
  if (allTokens.length === 0) return null

  const patterns: string[] = []

  // 1. Full multi-word phrase first (preserves stop words inside the contiguous phrase)
  if (allTokens.length > 1) {
    const phrasePattern = buildPhraseInnerPattern(allTokens)
    if (phrasePattern) patterns.push(phrasePattern)
  }

  // 2. Individual content tokens sorted longest-first
  const uniqueContent = Array.from(new Set(contentTokens)).sort((a, b) => b.length - a.length)
  for (const token of uniqueContent) {
    const p = buildTokenPattern(token, false)
    if (p) patterns.push(p)
  }

  if (patterns.length === 0) return null

  try {
    return new RegExp(
      `(?<=^|[^\\p{L}\\p{M}\\p{N}])(${patterns.join('|')})(?=$|[^\\p{L}\\p{M}\\p{N}])`,
      'gui',
    )
  } catch {
    try {
      return new RegExp(`(${patterns.join('|')})`, 'gi')
    } catch {
      return null
    }
  }
}

/** Ensures post title and meta.description are plain sanitized text */
export function withSanitizedPostDescription<
  T extends {
    title?: string | null
    meta?: { title?: string | null; description?: string | null } | null
  },
>(post: T): T {
  const title = post.title ? sanitizeText(post.title) : post.title
  const metaTitle = post.meta?.title ? sanitizeText(post.meta.title) : post.meta?.title
  const description = post.meta?.description ? sanitizeText(post.meta.description) : post.meta?.description

  return {
    ...post,
    title,
    meta: post.meta
      ? {
          ...post.meta,
          title: metaTitle,
          description,
        }
      : post.meta,
  }
}
