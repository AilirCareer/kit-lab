import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

export type TOCItem = {
  id: string
  title: string
  level: number
  sourceText?: string
}

type LexicalNode = DefaultTypedEditorState['root']['children'][number]

const UTHMANI_REGEX = /[\u0671\u0670\u06D6-\u06ED]/
const QURAN_INTRO_REGEX =
  /(?:الآية|الآيات|سورة|قوله تعالى|قال تعالى|قوله عز وجل|قوله سبحانه|في كتابه المجيد|يقول تبارك وتعالى|في محكم كتابه|في القرآن الكريم|الكتاب المجيد)[^()«"{}﴿﴾]*[:\s]*$/

type Range = { start: number; end: number }

function findVerseRanges(text: string): Range[] {
  const ranges: Range[] = []

  // 1. Matches { ... } or ﴿ ... ﴾
  const braceMatches = text.matchAll(/(\{[^}]+\}|﴿[^﴾]+﴾)/g)
  for (const m of braceMatches) {
    if (m.index !== undefined) {
      ranges.push({ start: m.index, end: m.index + m[0].length })
    }
  }

  // 2. Matches ( ... ) containing Uthmani characters or preceded by Quranic intro
  const parenMatches = text.matchAll(/\(([^)]+)\)/g)
  for (const m of parenMatches) {
    if (m.index !== undefined) {
      const inside = m[1].trim()
      const preceding = text.slice(0, m.index).trim()
      const hasUthmani = UTHMANI_REGEX.test(inside)
      const hasIntro = QURAN_INTRO_REGEX.test(preceding)

      if (
        (hasUthmani || hasIntro) &&
        inside.length > 5 &&
        !/^\d+$/.test(inside) &&
        !/^\[\d+\]$/.test(inside)
      ) {
        ranges.push({ start: m.index, end: m.index + m[0].length })
      }
    }
  }

  // 3. Matches "..." or «...» preceded by Quranic intro
  const quoteMatches = text.matchAll(/["«]([^"»]+)["»]/g)
  for (const m of quoteMatches) {
    if (m.index !== undefined) {
      const inside = m[1].trim()
      const preceding = text.slice(0, m.index).trim()
      if (QURAN_INTRO_REGEX.test(preceding) && inside.length > 5) {
        ranges.push({ start: m.index, end: m.index + m[0].length })
      }
    }
  }

  if (ranges.length <= 1) return ranges
  ranges.sort((a, b) => a.start - b.start)
  const merged: Range[] = [ranges[0]]
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1]
    const cur = ranges[i]
    if (cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end)
    } else {
      merged.push(cur)
    }
  }
  return merged
}

function extractText(node: any): string {
  if (!node) return ''
  if (typeof node.text === 'string') return node.text
  if (Array.isArray(node.children)) {
    return node.children.map(extractText).join('')
  }
  return ''
}

function slugifyArabic(text: string, fallbackIndex: number): string {
  const cleaned = text
    .trim()
    .replace(/[\:\.\،\؛\؟\!\(\)\[\]\{\}\«\»\"\'\*\#]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 40)
  return cleaned ? `${cleaned}-${fallbackIndex}` : `section-${fallbackIndex}`
}

/**
 * Splits text nodes on Quranic verses across a paragraph's children,
 * accurately marking verses ({...}, ﴿...﴾, parentheses with Uthmani script, and quoted verses)
 * with `quranVerse: true`, and normalizes legacy bold format.
 * Also rewrites footnote links (#_ftnN and #_ftnrefN) into bidirectional in-page anchors.
 */
function processGroupNodes(nodes: any[], isFootnoteSection = false): any[] {
  // Pass 1: Handle link nodes and footnote reference links
  const preprocessed: any[] = []

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]

    if (node.type === 'link') {
      const rawUrl = String(node.fields?.url || '')

      // Body footnote reference: e.g. ...#_ftn1
      const ftnMatch = rawUrl.match(/#_ftn(\d+)$/)
      if (ftnMatch) {
        const num = ftnMatch[1]
        const normalizedChildren = (node.children || []).map((ch: any) =>
          ch.type === 'text' ? { ...ch, format: 0 } : ch,
        )
        preprocessed.push({
          ...node,
          footnoteRefId: `_ftnref${num}`,
          footnoteTargetId: `_ftn${num}`,
          isFootnoteRef: true,
          fields: {
            ...node.fields,
            url: `#_ftn${num}`,
            linkType: 'custom',
            newTab: false,
          },
          children: normalizedChildren,
        })
        continue
      }

      // Footnote backlink in هوامش section: e.g. ...#_ftnref1
      const ftnRefMatch = rawUrl.match(/#_ftnref(\d+)$/)
      if (ftnRefMatch) {
        const num = ftnRefMatch[1]
        const normalizedChildren = (node.children || []).map((ch: any) =>
          ch.type === 'text' ? { ...ch, format: 0 } : ch,
        )
        preprocessed.push({
          ...node,
          footnoteId: `_ftn${num}`,
          footnoteTargetId: `_ftnref${num}`,
          isFootnoteBacklink: true,
          fields: {
            ...node.fields,
            url: `#_ftnref${num}`,
            linkType: 'custom',
            newTab: false,
          },
          children: normalizedChildren,
        })
        continue
      }

      // Normal link: normalize children format
      const normalizedChildren = (node.children || []).map((ch: any) =>
        ch.type === 'text' ? { ...ch, format: (ch.format || 0) & ~1 } : ch,
      )
      preprocessed.push({
        ...node,
        children: normalizedChildren,
      })
      continue
    }

    if (node.type !== 'text' || typeof node.text !== 'string') {
      preprocessed.push(node)
      continue
    }

    let text = node.text

    // If in footnote section and first node starts with plain-text [1]- or ([1])- without a link
    if (isFootnoteSection && i === 0) {
      const plainFnMatch = text.match(/^(\(?\[(\d+)\]\)?)(.*)$/s)
      if (plainFnMatch) {
        const label = plainFnMatch[1]
        const num = plainFnMatch[2]
        const rest = plainFnMatch[3]
        preprocessed.push({
          type: 'link',
          version: 1,
          footnoteId: `_ftn${num}`,
          footnoteTargetId: `_ftnref${num}`,
          isFootnoteBacklink: true,
          fields: {
            url: `#_ftnref${num}`,
            linkType: 'custom',
            newTab: false,
          },
          children: [{ type: 'text', text: label, format: 0, version: 1 }],
        })
        text = rest
        if (!text) continue
      }
    }

    preprocessed.push({ ...node, text })
  }

  // Pass 2: Extract full text, find verse ranges, and slice text nodes
  let fullGroupText = ''
  const textNodeMeta: { start: number; end: number }[] = []

  for (const n of preprocessed) {
    if (n.type === 'text' && typeof n.text === 'string') {
      const start = fullGroupText.length
      fullGroupText += n.text
      textNodeMeta.push({ start, end: fullGroupText.length })
    }
  }

  const verseRanges = findVerseRanges(fullGroupText)
  const result: any[] = []
  let textNodeIdx = 0

  for (const n of preprocessed) {
    if (n.type !== 'text' || typeof n.text !== 'string') {
      result.push(n)
      continue
    }

    const meta = textNodeMeta[textNodeIdx++]
    const cleanFormat = (n.format || 0) & ~1

    if (!meta) {
      result.push({ ...n, format: cleanFormat })
      continue
    }

    const nodeRanges = verseRanges.filter(
      (r) => Math.max(r.start, meta.start) < Math.min(r.end, meta.end),
    )

    if (nodeRanges.length === 0) {
      result.push({ ...n, format: cleanFormat })
      continue
    }

    let currentLocalOffset = 0
    const nodeText = n.text

    for (const vr of nodeRanges) {
      const localStart = Math.max(0, vr.start - meta.start)
      const localEnd = Math.min(nodeText.length, vr.end - meta.start)

      if (localStart > currentLocalOffset) {
        result.push({
          ...n,
          text: nodeText.slice(currentLocalOffset, localStart),
          format: cleanFormat,
        })
      }

      if (localEnd > localStart) {
        result.push({
          ...n,
          text: nodeText.slice(localStart, localEnd),
          format: cleanFormat,
          quranVerse: true,
        })
      }

      currentLocalOffset = localEnd
    }

    if (currentLocalOffset < nodeText.length) {
      result.push({
        ...n,
        text: nodeText.slice(currentLocalOffset),
        format: cleanFormat,
      })
    }
  }

  return result
}

/**
 * Enhanced typography parser for Arabic articles and Friday sermons.
 * Automatically splits fused paragraph nodes imported from legacy WordPress,
 * extracts "الخطبة الأولى" and "الخطبة الثانية" and their topic headings,
 * unifies body font while marking Quranic verses for Amiri font rendering,
 * and builds bidirectional footnotes ("هوامش") and a Table of Contents.
 *
 * Guarantees 100% preservation of original words.
 */
export function enhanceArabicTypography(data: DefaultTypedEditorState | null | undefined): {
  enhancedData: DefaultTypedEditorState
  tocItems: TOCItem[]
} {
  if (!data?.root?.children || !Array.isArray(data.root.children)) {
    return { enhancedData: data as DefaultTypedEditorState, tocItems: [] }
  }

  // Idempotency guard so calling enhanceArabicTypography twice on the same state is a no-op
  if ((data.root as any)._enhanced) {
    return {
      enhancedData: data,
      tocItems: ((data.root as any)._tocItems as TOCItem[]) || [],
    }
  }

  const newChildren: LexicalNode[] = []
  const tocItems: TOCItem[] = []
  const footnotes: any[][][] = [] // Array of footnotes, each footnote can have 1 or more paragraph groups
  let inFootnotes = false
  let headingCounter = 0
  let sermonPart1Added = false
  let sermonPart2Added = false

  for (const child of data.root.children) {
    // Support native Lexical heading nodes (from standard toolbar)
    if (child.type === 'heading') {
      const headingText = extractText(child).trim()
      if (headingText) {
        headingCounter++
        const tag = (child as any).tag || 'h2'
        const level = tag === 'h3' ? 3 : 2
        const existingId = (child as any).id
        const headingId = existingId || `heading-${slugifyArabic(headingText, headingCounter)}`
        ;(child as any).id = headingId

        tocItems.push({
          id: headingId,
          title: headingText,
          level,
          sourceText: headingText,
        })
      }
      newChildren.push(child)
      continue
    }

    if (child.type !== 'paragraph') {
      newChildren.push(child)
      continue
    }

    const rawSubs = (child as any).children
    if (!Array.isArray(rawSubs) || rawSubs.length === 0) {
      newChildren.push(child)
      continue
    }

    // Step 1: Unwrap external hodaalquran.com links so Quranic verses are plain text
    const unwrapped: any[] = []
    for (const s of rawSubs) {
      if (s.type === 'link') {
        const url = String(s.fields?.url || '')
        if (url.includes('hodaalquran.com')) {
          for (const ch of s.children || []) {
            unwrapped.push({ ...ch, format: 0 })
          }
          continue
        }
      }
      unwrapped.push(s)
    }

    // Step 2: Expand fused summary line ("الخطبة الأولى: ... الخطبة الثانية: ...") and trailing "الخطبة الأولى"
    const expanded: any[] = []
    for (const s of unwrapped) {
      if (s.type === 'text' && typeof s.text === 'string') {
        let txt = s.text
        if (txt.startsWith('الخطبة الأولى:') && txt.includes('الخطبة الثانية:')) {
          const hasTrailingK1 = txt.endsWith(' الخطبة الأولى')
          if (hasTrailingK1) {
            txt = txt.slice(0, -' الخطبة الأولى'.length).trim()
          }
          const parts = txt.split('الخطبة الثانية:')
          expanded.push({ ...s, text: parts[0].trim(), isSummary: true })
          expanded.push({ type: 'text', text: '', format: 0, version: 1 })
          expanded.push({
            ...s,
            text: 'الخطبة الثانية: ' + parts.slice(1).join('الخطبة الثانية:').trim(),
            isSummary: true,
          })
          if (hasTrailingK1) {
            expanded.push({ type: 'text', text: '', format: 0, version: 1 })
            expanded.push({ ...s, text: 'الخطبة الأولى', format: 0 })
          }
          continue
        }

        if (txt.endsWith(' الخطبة الأولى') && txt.trim() !== 'الخطبة الأولى') {
          const prefix = txt.slice(0, -' الخطبة الأولى'.length).trim()
          expanded.push({ ...s, text: prefix })
          expanded.push({ type: 'text', text: '', format: 0, version: 1 })
          expanded.push({ ...s, text: 'الخطبة الأولى', format: 0 })
          continue
        }
      }
      expanded.push(s)
    }

    // Step 3: Split sub-nodes into logical paragraph/heading groups
    const isMultiNodeBlock = expanded.length > 3
    const groups: { nodes: any[]; isStandaloneSubhead?: boolean }[] = []
    let curr: any[] = []

    for (const s of expanded) {
      const txt = s.type === 'text' && typeof s.text === 'string' ? s.text.trim() : ''

      // Empty text node delimiter
      if (s.type === 'text' && txt === '') {
        if (curr.length > 0) {
          groups.push({ nodes: curr })
          curr = []
        }
        continue
      }

      const isKhutbah =
        s.type === 'text' && (txt === 'الخطبة الأولى' || txt === 'الخطبة الثانية')

      const isSubhead =
        isMultiNodeBlock &&
        s.type === 'text' &&
        !s.isSummary &&
        txt.length > 3 &&
        txt.length < 65 &&
        !/^["«{﴿(\[\-،.}!]/.test(txt) &&
        !txt.endsWith('"') &&
        !txt.startsWith('بِسْمِ') &&
        !txt.startsWith('بسم الله') &&
        !txt.startsWith('للاستماع') &&
        !txt.startsWith('(( إضغط') &&
        (txt.endsWith(':') ||
          txt.endsWith('؟') ||
          /^(?:أولًا|ثانيًا|ثالثًا|رابعًا|خامسًا|أولاً|ثانياً|ثالثاً|رابعاً|خامساً)\s*:/.test(txt))

      if (isKhutbah || isSubhead) {
        if (curr.length > 0) {
          groups.push({ nodes: curr })
          curr = []
        }
        groups.push({ nodes: [s], isStandaloneSubhead: isSubhead })
        continue
      }

      // Split before Basmala or opening Quran brace '{' if preceded by a completed paragraph
      if (
        s.type === 'text' &&
        (txt.startsWith('بِسْمِ') || txt.startsWith('{') || txt.startsWith('﴿')) &&
        curr.length > 0
      ) {
        const prevTxt = curr
          .map((x) => (x.type === 'text' ? x.text : ''))
          .join('')
          .trim()
        if (prevTxt && !prevTxt.startsWith('بِسْمِ') && !prevTxt.endsWith(':')) {
          groups.push({ nodes: curr })
          curr = []
        }
      }

      curr.push(s)
    }
    if (curr.length > 0) {
      groups.push({ nodes: curr })
    }

    // Step 4: Classify each group
    for (const groupObj of groups) {
      const group = groupObj.nodes
      const fullText = group.map(extractText).join('').trim()
      if (!fullText) continue

      // Check if audio link at the end of the sermon (not part of footnotes)
      if (fullText.includes('إضغط هنا للاستماع') || fullText.startsWith('للاستماع للخطبة')) {
        inFootnotes = false
        newChildren.push({
          type: 'paragraph',
          direction: 'rtl',
          format: '',
          indent: 0,
          version: 1,
          children: processGroupNodes(group, false),
        } as any)
        continue
      }

      // Check if start of a footnote item
      const firstNode = group[0]
      const isFnStart =
        (firstNode?.type === 'link' &&
          String(firstNode.fields?.url || '').includes('_ftnref')) ||
        /^(?:\[\d+\]|\(\[\d+\]\))\s*[-–]/.test(fullText)

      if (isFnStart) {
        inFootnotes = true
        footnotes.push([processGroupNodes(group, true)])
        continue
      }

      // Continuation paragraph of the current footnote
      if (inFootnotes && footnotes.length > 0) {
        footnotes[footnotes.length - 1].push(processGroupNodes(group, false))
        continue
      }

      // Detect "الخطبة الأولى" or "الخطبة الثانية"
      if (fullText === 'الخطبة الأولى' || fullText === 'الخطبة الثانية') {
        const isPart1 = fullText === 'الخطبة الأولى'
        headingCounter++
        const headingId = isPart1
          ? sermonPart1Added
            ? `sermon-part-1-${headingCounter}`
            : 'sermon-part-1'
          : sermonPart2Added
            ? `sermon-part-2-${headingCounter}`
            : 'sermon-part-2'

        if (isPart1) sermonPart1Added = true
        else sermonPart2Added = true

        tocItems.push({
          id: headingId,
          title: fullText,
          level: 2,
          sourceText: fullText,
        })

        newChildren.push({
          type: 'heading',
          tag: 'h2',
          direction: 'rtl',
          format: '',
          indent: 0,
          version: 1,
          id: headingId,
          styleType: 'sermon-part',
          children: processGroupNodes(group, false),
        } as any)
        continue
      }

      // Detect Topic / Section Heading (h3)
      const isSummaryLine = group.some((x) => x.isSummary)
      const isIntroColonSentence =
        /(?:ما يأتي|ما يلي|كالآتي|التالي|التالية|أهمّية|الأسباب القريبة)\s*:$/.test(fullText) ||
        fullText.startsWith('أما بعد') ||
        fullText.startsWith('أمّا بعد') ||
        fullText.startsWith('عن ') ||
        fullText.startsWith('وعن ') ||
        fullText.startsWith('قال ') ||
        fullText.startsWith('يقول ') ||
        fullText.includes('صلّى الله') ||
        fullText.includes('عليه السلام')

      const isShortTopic =
        group.length === 1 &&
        fullText.length > 3 &&
        fullText.length < 65 &&
        fullText.endsWith(':') &&
        !isIntroColonSentence

      if (
        !isSummaryLine &&
        !isIntroColonSentence &&
        (groupObj.isStandaloneSubhead || isShortTopic)
      ) {
        headingCounter++
        const cleanTitle = fullText.replace(/:$/, '').trim()
        const headingId = `topic-${slugifyArabic(cleanTitle, headingCounter)}`

        tocItems.push({
          id: headingId,
          title: cleanTitle,
          level: 3,
          sourceText: cleanTitle,
        })

        newChildren.push({
          type: 'heading',
          tag: 'h3',
          direction: 'rtl',
          format: '',
          indent: 0,
          version: 1,
          id: headingId,
          styleType: 'topic-heading',
          children: processGroupNodes(group, false),
        } as any)
        continue
      }

      // Normal paragraph (with unified font and Quranic verses marked for Amiri font)
      newChildren.push({
        type: 'paragraph',
        direction: 'rtl',
        format: '',
        indent: 0,
        version: 1,
        styleType: isSummaryLine ? 'sermon-summary' : undefined,
        children: processGroupNodes(group, false),
      } as any)
    }
  }

  // Append Footnotes ("هوامش") section if any footnotes were found
  if (footnotes.length > 0) {
    const fnSectionId = 'footnotes-section'
    tocItems.push({
      id: fnSectionId,
      title: 'هوامش',
      level: 2,
      sourceText: 'هوامش',
    })

    newChildren.push({
      type: 'heading',
      tag: 'h2',
      direction: 'rtl',
      format: '',
      indent: 0,
      version: 1,
      id: fnSectionId,
      styleType: 'footnotes-heading',
      children: [{ type: 'text', text: 'هوامش', format: 0, version: 1 }],
    } as any)

    for (const fnParagraphs of footnotes) {
      // Extract footnote anchor ID from the first paragraph's first node
      const firstGroup = fnParagraphs[0] || []
      const firstNode = firstGroup[0]
      const footnoteId = firstNode?.footnoteId || undefined

      for (let idx = 0; idx < fnParagraphs.length; idx++) {
        newChildren.push({
          type: 'paragraph',
          direction: 'rtl',
          format: '',
          indent: 0,
          version: 1,
          id: idx === 0 ? footnoteId : undefined,
          styleType: idx === 0 ? 'footnote-item' : 'footnote-continuation',
          isLastInFootnote: idx === fnParagraphs.length - 1,
          children: fnParagraphs[idx],
        } as any)
      }
    }
  }

  return {
    enhancedData: {
      ...data,
      root: {
        ...data.root,
        _enhanced: true,
        _tocItems: tocItems,
        children: newChildren,
      } as any,
    },
    tocItems,
  }
}
