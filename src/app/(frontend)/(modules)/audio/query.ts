import type { Where } from 'payload'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Audio } from '@/payload-types'
import { OCCASIONS_OPTIONS } from '@/modules/videos/Collections/Videos/constants'

export {
  getAudioHref,
  getAudioFileUrl,
  getAudioCoverUrl,
  formatAudioDualDate,
} from './helpers'

export const AUDIO_PAGE_SIZE = 15

export interface AudioListOptions {
  page?: number
  limit?: number
  occasion?: string
  year?: number
  q?: string
  draft?: boolean
}

export async function queryAudioList(options: AudioListOptions = {}) {
  const {
    page = 1,
    limit = AUDIO_PAGE_SIZE,
    occasion,
    year,
    q,
    draft = false,
  } = options

  const payload = await getPayload({ config: configPromise })
  const conditions: Where[] = []

  if (!draft) {
    conditions.push({ _status: { equals: 'published' } })
  }

  if (occasion && occasion.trim()) {
    conditions.push({ occasion: { equals: occasion.trim() } })
  }

  if (typeof year === 'number' && Number.isFinite(year) && year > 0) {
    conditions.push({ 'hijriDate.year': { equals: year } })
  }

  if (q && q.trim()) {
    const trimmed = q.trim()
    conditions.push({
      or: [
        { title: { like: trimmed } },
        { excerpt: { like: trimmed } },
        { speaker: { like: trimmed } },
        { transcript: { like: trimmed } },
      ],
    })
  }

  const where: Where = conditions.length > 0 ? { and: conditions } : {}

  const result = await payload.find({
    collection: 'audio',
    depth: 1,
    draft,
    limit,
    page,
    sort: '-publishedAt',
    overrideAccess: draft,
    where,
  })

  const facetDocs = await payload.find({
    collection: 'audio',
    depth: 0,
    draft,
    limit: 500,
    pagination: false,
    overrideAccess: draft,
    where: draft ? {} : { _status: { equals: 'published' } },
    select: {
      occasion: true,
      hijriDate: true,
    },
  })

  const occasionSet = new Set<string>()
  const yearSet = new Set<number>()

  for (const doc of facetDocs.docs) {
    if (doc.occasion) occasionSet.add(doc.occasion)
    const y = doc.hijriDate?.year
    if (typeof y === 'number' && Number.isFinite(y) && y > 0) {
      yearSet.add(y)
    }
  }

  const availableOccasions = OCCASIONS_OPTIONS.filter((opt) => occasionSet.has(opt.value))
  const availableYears = Array.from(yearSet).sort((a, b) => b - a)

  return {
    result,
    availableOccasions,
    availableYears,
  }
}

export async function queryAudioBySlug(
  slugOrId: string,
  options: { draft?: boolean } = {},
): Promise<Audio | null> {
  const { draft = false } = options
  const clean = slugOrId.trim()
  if (!clean) return null

  const payload = await getPayload({ config: configPromise })

  const bySlug = await payload.find({
    collection: 'audio',
    depth: 1,
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: draft
      ? { slug: { equals: clean } }
      : {
          and: [{ slug: { equals: clean } }, { _status: { equals: 'published' } }],
        },
  })

  if (bySlug.docs?.[0]) {
    return bySlug.docs[0]
  }

  if (/^\d+$/.test(clean)) {
    const numId = Number(clean)
    const byId = await payload.find({
      collection: 'audio',
      depth: 1,
      draft,
      limit: 1,
      pagination: false,
      overrideAccess: draft,
      where: draft
        ? { id: { equals: numId } }
        : {
            and: [{ id: { equals: numId } }, { _status: { equals: 'published' } }],
          },
    })
    if (byId.docs?.[0]) return byId.docs[0]
  }

  const byLegacySlug = await payload.find({
    collection: 'audio',
    depth: 1,
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: draft
      ? { legacySlug: { equals: clean } }
      : {
          and: [{ legacySlug: { equals: clean } }, { _status: { equals: 'published' } }],
        },
  })

  return byLegacySlug.docs?.[0] || null
}
