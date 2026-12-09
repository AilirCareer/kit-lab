import { BeforeSync, DocToSync } from '@payloadcms/plugin-search/types'
import { siteConfig } from '@/config/site.config'
import { OCCASIONS_OPTIONS } from '@/core/i18n/occasions'
import { tLabel } from '@/core/i18n'
import { sanitizeText, normalizeArabic } from '@/core/search/sanitizeText'
import { isIgnoredCategory } from '@/core/search/searchUtils'

const MAX_CONTENT_LENGTH = 18000

const OCCASION_LABEL_MAP = new Map<string, string>(
  OCCASIONS_OPTIONS.map((opt) => [opt.value, opt.label]),
)

const TWEET_PLATFORM_LABELS: Record<string, string> = {
  x: tLabel('X / Twitter', 'منصة إكس'),
  telegram: tLabel('Telegram', 'تليغرام'),
  official: tLabel('Official Site', 'الموقع الرسمي'),
}

function getOccasionLabel(occasion: unknown): string {
  if (typeof occasion !== 'string' || !occasion) return ''
  return OCCASION_LABEL_MAP.get(occasion) || ''
}

function extractImageId(value: unknown): string | number | null {
  if (!value) return null
  if (typeof value === 'object' && value !== null && 'id' in value) {
    const id = (value as { id?: string | number | null }).id
    return id ?? null
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }
  return null
}

/**
 * Recursively extracts plain text from a Lexical editor JSON tree.
 * Walks through all node types (root, paragraph, heading, list, link, etc.)
 * and concatenates text node values into a single plain-text string.
 */
function extractTextFromLexical(node: Record<string, unknown>): string {
  if (!node || typeof node !== 'object') return ''

  const parts: string[] = []

  // Text node — the leaf containing actual content
  if (node.type === 'text' && typeof node.text === 'string') {
    parts.push(node.text)
  }

  // Linebreak node — treat as a space
  if (node.type === 'linebreak') {
    parts.push(' ')
  }

  // Recurse into children
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      parts.push(extractTextFromLexical(child as Record<string, unknown>))
    }
    // Add a newline after block-level nodes for readable separation
    const blockTypes = ['paragraph', 'heading', 'listitem', 'quote', 'horizontalrule']
    if (typeof node.type === 'string' && blockTypes.includes(node.type)) {
      parts.push('\n')
    }
  }

  // Handle Lexical's root structure: { root: { children: [...] } }
  if (node.root && typeof node.root === 'object') {
    parts.push(extractTextFromLexical(node.root as Record<string, unknown>))
  }

  return parts.join('')
}

function extractRichOrPlainText(value: unknown): string {
  if (!value) return ''
  if (typeof value === 'object') {
    return extractTextFromLexical(value as Record<string, unknown>)
  }
  return String(value)
}

/**
 * Extracts searchable plain text from a Page document's hero and layout blocks.
 */
function extractTextFromPageBlocks(originalDoc: Record<string, unknown>): string {
  const parts: string[] = []

  const hero = originalDoc.hero as Record<string, unknown> | undefined
  if (hero && typeof hero === 'object' && hero.richText) {
    parts.push(extractRichOrPlainText(hero.richText))
  }

  const layout = originalDoc.layout
  if (Array.isArray(layout)) {
    for (const rawBlock of layout) {
      if (!rawBlock || typeof rawBlock !== 'object') continue
      const block = rawBlock as Record<string, unknown>

      for (const fieldName of ['title', 'subtitle', 'eyebrow', 'description', 'caption'] as const) {
        if (typeof block[fieldName] === 'string' && block[fieldName]) {
          parts.push(block[fieldName] as string)
        }
      }

      if (block.richText) {
        parts.push(extractRichOrPlainText(block.richText))
      }

      if (block.introContent) {
        parts.push(extractRichOrPlainText(block.introContent))
      }

      if (Array.isArray(block.columns)) {
        for (const col of block.columns) {
          if (col && typeof col === 'object' && 'richText' in col && col.richText) {
            parts.push(extractRichOrPlainText((col as Record<string, unknown>).richText))
          }
        }
      }
    }
  }

  return parts.filter(Boolean).join('\n')
}

function extractTagsText(items: unknown, key: string): string {
  if (!Array.isArray(items)) return ''
  return items
    .map((item) =>
      item && typeof item === 'object' ? String((item as Record<string, unknown>)[key] || '') : '',
    )
    .filter(Boolean)
    .join(' ')
}

function extractChaptersText(chapters: unknown): string {
  if (!Array.isArray(chapters)) return ''
  return chapters
    .map((ch) => {
      if (!ch || typeof ch !== 'object') return ''
      const row = ch as Record<string, unknown>
      return [row.title, row.description].filter(Boolean).map(String).join(' ')
    })
    .filter(Boolean)
    .join('\n')
}

function extractGalleryPhotosText(photos: unknown): string {
  if (!Array.isArray(photos)) return ''
  return photos
    .map((photo) => {
      if (!photo || typeof photo !== 'object') return ''
      const row = photo as Record<string, unknown>
      return [row.caption, row.photographer].filter(Boolean).map(String).join(' ')
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * Extracts searchable plain text from a document's content fields.
 * Truncates to MAX_CONTENT_LENGTH to prevent DB bloat.
 */
function extractPlainTextContent(originalDoc: Record<string, unknown>, collection: string): string {
  let text = ''
  const hijriFormatted =
    siteConfig.locale.enableHijriDates &&
    originalDoc.hijriDate &&
    typeof originalDoc.hijriDate === 'object'
      ? String((originalDoc.hijriDate as Record<string, unknown>).formatted || '')
      : ''
  const publishedYearText =
    typeof originalDoc.publishedAt === 'string' && originalDoc.publishedAt
      ? String(new Date(originalDoc.publishedAt).getFullYear() || '')
      : ''
  const occasionLabel = getOccasionLabel(originalDoc.occasion)

  if (collection === 'posts' && originalDoc.content) {
    text = extractTextFromLexical(originalDoc.content as Record<string, unknown>)
  } else if (collection === 'books' && originalDoc.description) {
    text = String(originalDoc.description)
  } else if (collection === 'videos') {
    const descText = extractRichOrPlainText(originalDoc.description)
    const transcriptText = originalDoc.transcript ? String(originalDoc.transcript) : ''
    const excerptText = originalDoc.excerpt ? String(originalDoc.excerpt) : ''
    const chaptersText = extractChaptersText(originalDoc.chapters)
    const tagsText = extractTagsText(originalDoc.tags, 'tag')
    const topicsText = extractTagsText(originalDoc.topics, 'topic')
    text = [
      excerptText,
      descText,
      transcriptText,
      chaptersText,
      tagsText,
      topicsText,
      occasionLabel,
      hijriFormatted,
      publishedYearText,
    ]
      .filter(Boolean)
      .join('\n')
  } else if (collection === 'video-series') {
    const descText = originalDoc.description ? String(originalDoc.description) : ''
    const yearText = originalDoc.year ? String(originalDoc.year) : ''
    const hijriYearText =
      siteConfig.locale.enableHijriDates && originalDoc.hijriYear
        ? String(originalDoc.hijriYear)
        : ''
    text = [descText, occasionLabel, yearText, hijriYearText].filter(Boolean).join('\n')
  } else if (collection === 'audio') {
    const descText = extractRichOrPlainText(originalDoc.description)
    const transcriptText = originalDoc.transcript ? String(originalDoc.transcript) : ''
    const excerptText = originalDoc.excerpt ? String(originalDoc.excerpt) : ''
    const chaptersText = extractChaptersText(originalDoc.chapters)
    const tagsText = extractTagsText(originalDoc.tags, 'tag')
    const speakerText = originalDoc.speaker ? String(originalDoc.speaker) : ''
    text = [
      excerptText,
      descText,
      transcriptText,
      chaptersText,
      tagsText,
      speakerText,
      occasionLabel,
      hijriFormatted,
      publishedYearText,
    ]
      .filter(Boolean)
      .join('\n')
  } else if (collection === 'galleries') {
    const descText = extractRichOrPlainText(originalDoc.description)
    const excerptText = originalDoc.excerpt ? String(originalDoc.excerpt) : ''
    const locationText = originalDoc.location ? String(originalDoc.location) : ''
    const photosText = extractGalleryPhotosText(originalDoc.photos)
    const tagsText = extractTagsText(originalDoc.tags, 'tag')
    text = [
      excerptText,
      descText,
      locationText,
      photosText,
      tagsText,
      occasionLabel,
      hijriFormatted,
      publishedYearText,
    ]
      .filter(Boolean)
      .join('\n')
  } else if (collection === 'tweets') {
    const tweetText = originalDoc.text ? String(originalDoc.text) : ''
    const platform = typeof originalDoc.platform === 'string' ? originalDoc.platform : ''
    const platformLabel = TWEET_PLATFORM_LABELS[platform] || ''
    text = [tweetText, platformLabel].filter(Boolean).join('\n')
  } else if (collection === 'pages') {
    text = extractTextFromPageBlocks(originalDoc)
  }

  // Sanitize, collapse whitespace, and truncate
  text = sanitizeText(text)

  if (text.length > MAX_CONTENT_LENGTH) {
    text = text.substring(0, MAX_CONTENT_LENGTH)
  }

  return text
}

export const beforeSyncWithSearch: BeforeSync = async ({ req, originalDoc, searchDoc }) => {
  const {
    doc: { relationTo: collection },
  } = searchDoc

  const record = originalDoc as Record<string, unknown>
  const { slug, id, categories, title, meta } = originalDoc

  // Resolve categories BEFORE building plainTextContent so category titles are also indexed
  let resolvedCategories: Array<{
    relationTo: string
    categoryID: string
    title: string
  }> = []

  if (
    (collection === 'posts' ||
      collection === 'videos' ||
      collection === 'video-series' ||
      collection === 'audio' ||
      collection === 'galleries' ||
      collection === 'tweets') &&
    categories &&
    Array.isArray(categories) &&
    categories.length > 0
  ) {
    const populatedCategories: { id: string | number; title: string }[] = []
    for (const category of categories) {
      if (!category) {
        continue
      }

      if (typeof category === 'object') {
        populatedCategories.push(category)
        continue
      }

      const doc = await req.payload.findByID({
        collection: 'categories',
        id: category,
        disableErrors: true,
        depth: 0,
        select: { title: true },
        req,
      })

      if (doc !== null) {
        populatedCategories.push(doc)
      } else {
        console.error(
          `Failed. Category not found when syncing collection '${collection}' with id: '${id}' to search.`,
        )
      }
    }

    resolvedCategories = populatedCategories
      .filter((each) => !isIgnoredCategory({ categoryID: each.id, title: each.title, relationTo: 'categories' }))
      .map((each) => ({
        relationTo: 'categories',
        categoryID: String(each.id),
        title: each.title,
      }))
  }

  // Books use `libraryCategories`
  const bookCategories = record.libraryCategories
  if (collection === 'books' && bookCategories && Array.isArray(bookCategories) && bookCategories.length > 0) {
    const populatedBookCategories: { id: string | number; title: string }[] = []
    for (const cat of bookCategories) {
      if (!cat) continue

      if (typeof cat === 'object') {
        populatedBookCategories.push(cat as { id: string | number; title: string })
        continue
      }

      const doc = await req.payload.findByID({
        collection: 'libraryCategories' as any,
        id: cat,
        disableErrors: true,
        depth: 0,
        select: { title: true },
        req,
      })

      if (doc !== null) {
        populatedBookCategories.push(doc as { id: string | number; title: string })
      } else {
        console.error(
          `Failed. Library category not found when syncing book with id: '${id}' to search.`,
        )
      }
    }

    resolvedCategories = populatedBookCategories.map((each) => ({
      relationTo: 'libraryCategories',
      categoryID: String(each.id),
      title: each.title,
    }))
  }

  // Extract full body text for content search
  const rawBodyText = extractPlainTextContent(record, collection as string)

  const fallbackTweetTitle =
    collection === 'tweets' && typeof record.text === 'string'
      ? sanitizeText(record.text).slice(0, 90)
      : ''
  const docTitle = sanitizeText(String(title || meta?.title || fallbackTweetTitle || ''))
  const normTitle = normalizeArabic(docTitle)
  const normBody = normalizeArabic(rawBodyText)
  const catTitles = resolvedCategories.map((c) => c.title).filter(Boolean).join(' ')
  const normCatTitles = normalizeArabic(catTitles)

  // Keep raw body text separated from appended title/normalized/category copies so
  // extractOriginalPlainText can cleanly isolate rawBodyText for scoring and snippets.
  const normalizedPart = Array.from(
    new Set([docTitle, normTitle, normBody, catTitles, normCatTitles].filter(Boolean)),
  ).join(' ')
  const plainTextContent =
    rawBodyText && normalizedPart
      ? `${rawBodyText}\n\n${normalizedPart}`
      : rawBodyText || normalizedPart

  const heroMedia =
    record.hero && typeof record.hero === 'object'
      ? (record.hero as Record<string, unknown>).media
      : null

  const docImage =
    extractImageId(meta?.image) ||
    extractImageId(record.coverImage) ||
    extractImageId(record.thumbnail) ||
    extractImageId(record.media) ||
    extractImageId(heroMedia) ||
    null

  const stringDescription =
    typeof record.description === 'string' ? record.description : ''
  const rawMetaDescription =
    (typeof meta?.description === 'string' && meta.description) ||
    (typeof record.excerpt === 'string' && record.excerpt) ||
    stringDescription ||
    (collection === 'tweets' && typeof record.text === 'string' ? record.text : '') ||
    rawBodyText.slice(0, 240)

  const modifiedDoc: DocToSync = {
    ...searchDoc,
    title: docTitle || searchDoc.title,
    slug: slug || (id != null ? String(id) : ''),
    plainTextContent,
    publishedAt:
      record.publishedAt ||
      record.createdAt ||
      new Date().toISOString(),
    collectionType: collection,
    meta: {
      ...meta,
      title: meta?.title || docTitle,
      image: docImage,
      description: sanitizeText(rawMetaDescription),
    },
    categories: resolvedCategories,
  }

  return modifiedDoc
}
