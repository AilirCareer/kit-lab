import type { TOCItem } from './enhanceArabicTypography'

export type TocOverride = {
  sourceText: string
  label?: string
  hidden?: boolean
}

export type TocConfig = {
  enabled?: boolean | null
  includeSubheadings?: boolean | null
  overrides?: TocOverride[] | null
}

/**
 * Applies author/editor configurations and overrides to detected TOC items.
 * Supports:
 * - Filtering out hidden headings (hidden === true)
 * - Custom display labels (e.g. changing 'الفقرة الأولى' to 'الخطبة الأولى')
 * - Filtering out level 3 subheadings if includeSubheadings is false
 */
export function applyTocOptions(
  items: TOCItem[],
  tocConfig?: TocConfig | null,
): TOCItem[] {
  if (!items || items.length === 0) return []

  const includeSubheadings = tocConfig?.includeSubheadings ?? true
  const overridesMap = new Map<string, TocOverride>()

  if (Array.isArray(tocConfig?.overrides)) {
    for (const ov of tocConfig.overrides) {
      if (ov && typeof ov === 'object') {
        const key = (ov.sourceText || '').trim()
        if (key) {
          overridesMap.set(key, ov)
        }
      }
    }
  }

  const result: TOCItem[] = []

  for (const item of items) {
    // 1. Check if subheadings are disabled
    if (item.level === 3 && !includeSubheadings) {
      continue
    }

    // 2. Check override matching either sourceText or title
    const key = (item.sourceText || item.title || '').trim()
    const ov = overridesMap.get(key) || overridesMap.get(item.title.trim())

    // 3. Exclude if marked as hidden by the editor
    if (ov?.hidden) {
      continue
    }

    // 4. Override title if custom label is specified
    const finalTitle = ov?.label && ov.label.trim() ? ov.label.trim() : item.title

    result.push({
      ...item,
      title: finalTitle,
    })
  }

  return result
}
