import type { Where } from 'payload'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Gallery } from '@/payload-types'
import { OCCASIONS_OPTIONS } from '@/modules/videos/Collections/Videos/constants'
import { COVERAGE_TYPE_LABELS } from './helpers'

export {
  COVERAGE_TYPE_LABELS,
  getGalleryHref,
  extractGalleryPhotos,
  getGalleryCoverUrl,
  formatGalleryDualDate,
  type GalleryPhotoItem,
} from './helpers'

export const GALLERIES_PAGE_SIZE = 12

export interface GalleriesListOptions {
  page?: number
  limit?: number
  occasion?: string
  coverageType?: string
  year?: number
  q?: string
  draft?: boolean
}

export async function queryGalleriesList(options: GalleriesListOptions = {}) {
  const {
    page = 1,
    limit = GALLERIES_PAGE_SIZE,
    occasion,
    coverageType,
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

  if (coverageType && coverageType.trim() && coverageType !== 'all') {
    conditions.push({ coverageType: { equals: coverageType.trim() } })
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
        { location: { like: trimmed } },
      ],
    })
  }

  const where: Where = conditions.length > 0 ? { and: conditions } : {}

  const result = await payload.find({
    collection: 'galleries',
    depth: 1,
    draft,
    limit,
    page,
    sort: '-publishedAt',
    overrideAccess: draft,
    where,
  })

  const facetDocs = await payload.find({
    collection: 'galleries',
    depth: 0,
    draft,
    limit: 500,
    pagination: false,
    overrideAccess: draft,
    where: draft ? {} : { _status: { equals: 'published' } },
    select: {
      occasion: true,
      coverageType: true,
      hijriDate: true,
    },
  })

  const occasionSet = new Set<string>()
  const coverageSet = new Set<string>()
  const yearSet = new Set<number>()

  for (const doc of facetDocs.docs) {
    if (doc.occasion) occasionSet.add(doc.occasion)
    if (doc.coverageType) coverageSet.add(doc.coverageType)
    const y = doc.hijriDate?.year
    if (typeof y === 'number' && Number.isFinite(y) && y > 0) {
      yearSet.add(y)
    }
  }

  const availableOccasions = OCCASIONS_OPTIONS.filter((opt) => occasionSet.has(opt.value))
  const availableCoverageTypes = Object.entries(COVERAGE_TYPE_LABELS)
    .filter(([val]) => coverageSet.has(val))
    .map(([value, label]) => ({ value, label }))
  const availableYears = Array.from(yearSet).sort((a, b) => b - a)

  return {
    result,
    availableOccasions,
    availableCoverageTypes,
    availableYears,
  }
}

export async function queryGalleryBySlug(
  slugOrId: string,
  options: { draft?: boolean } = {},
): Promise<Gallery | null> {
  const { draft = false } = options
  const clean = slugOrId.trim()
  if (!clean) return null

  const payload = await getPayload({ config: configPromise })

  const bySlug = await payload.find({
    collection: 'galleries',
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
      collection: 'galleries',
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
    collection: 'galleries',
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
