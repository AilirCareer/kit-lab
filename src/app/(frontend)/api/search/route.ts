import { getPayload } from 'payload'
import type { Where } from 'payload'
import configPromise from '@payload-config'
import { NextRequest, NextResponse } from 'next/server'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import { getPostHref } from '@/core/utilities/postPath'
import {
  ALLOWED_SEARCH_COLLECTIONS,
  NON_POST_SEARCH_COLLECTIONS,
  buildSearchQueryWhere,
  computeRelevanceAndMatches,
  dedupeSearchResults,
  isExcludedSearchPost,
  isIgnoredCategory,
} from '@/core/search/searchUtils'

export const dynamic = 'force-dynamic'

// Shape of each result returned to the client
export interface SearchResult {
  id: string | number
  title: string
  slug: string
  description: string
  collectionType: string
  publishedAt: string | null
  contentSnippet: string
  categories: Array<{ title: string; categoryID: string }>
  image: {
    url: string | null
    alt: string | null
  } | null
  href: string
  matchCount: number
}

export interface SearchResponse {
  results: SearchResult[]
  totalDocs: number
  totalPages: number
  page: number
  hasNextPage: boolean
  hasPrevPage: boolean
  query: string
}

const SEARCH_SELECT = {
  title: true,
  slug: true,
  categories: true,
  meta: true,
  collectionType: true,
  publishedAt: true,
  plainTextContent: true,
  doc: true,
} as const

type InternalSearchResult = SearchResult & {
  _relevanceScore: number
  _originalDocId?: string | number | null
}

function transformSearchDoc(doc: any, query: string): InternalSearchResult {
  const collectionType = doc.collectionType || doc.doc?.relationTo || 'posts'
  const isBook = collectionType === 'books'

  // Image resolution: search meta image, falling back to book coverImage from populated doc
  let metaImage = doc.meta?.image
  if (!metaImage && isBook && typeof doc.doc?.value === 'object' && doc.doc?.value) {
    metaImage = doc.doc.value.coverImage
  }

  const rawImageUrl =
    typeof metaImage === 'object' && metaImage ? metaImage.url || null : null
  const imageUrl = rawImageUrl
    ? getMediaUrl(rawImageUrl, metaImage?.updatedAt, mediaImagePresets.thumb)
    : null
  const imageAlt =
    typeof metaImage === 'object' && metaImage ? metaImage.alt || doc.title || null : null

  const originalId =
    typeof doc.doc?.value === 'object' && doc.doc?.value !== null
      ? doc.doc.value.id
      : doc.doc?.value

  const canonicalHref =
    collectionType === 'posts'
      ? getPostHref({
          id: originalId,
          slug: doc.slug,
          publishedAt: doc.publishedAt || doc.createdAt || null,
        })
      : collectionType === 'video-series'
        ? `/videos/series/${doc.slug}`
        : collectionType === 'tweets'
          ? originalId != null
            ? `/tweets?tweet=${originalId}`
            : '/tweets'
          : collectionType === 'pages'
            ? doc.slug === 'home'
              ? '/'
              : `/${doc.slug}`
            : `/${collectionType}/${doc.slug}`

  // Categories resolution: search doc categories, falling back to book libraryCategories
  let categoriesList = Array.isArray(doc.categories) ? doc.categories : []
  if (
    isBook &&
    categoriesList.length === 0 &&
    typeof doc.doc?.value === 'object' &&
    doc.doc?.value
  ) {
    const libCats = doc.doc.value.libraryCategories
    if (Array.isArray(libCats)) {
      categoriesList = libCats.map((lc: any) => ({
        relationTo: 'libraryCategories',
        categoryID: typeof lc === 'object' && lc !== null ? String(lc.id || '') : String(lc || ''),
        title: typeof lc === 'object' && lc !== null ? lc.title || '' : '',
      }))
    }
  }

  // Filter ignored or uncategorized categories
  const cleanCategories = categoriesList
    .filter((c: any) => !isIgnoredCategory(c))
    .map((c: any) => ({
      title: c.title || '',
      categoryID: c.categoryID || '',
    }))

  const { score, matchCount, contentSnippet } = computeRelevanceAndMatches(doc, query)

  return {
    id: doc.id,
    title: doc.title || doc.meta?.title || '',
    slug: doc.slug || '',
    description: doc.meta?.description || '',
    collectionType,
    publishedAt: doc.publishedAt || doc.createdAt || null,
    contentSnippet,
    categories: cleanCategories,
    image: imageUrl ? { url: imageUrl, alt: imageAlt } : null,
    href: canonicalHref,
    matchCount,
    _relevanceScore: score,
    _originalDocId: originalId,
  }
}

function isValidSearchDoc(doc: any): boolean {
  const col = doc.collectionType || doc.doc?.relationTo
  if (col === 'pages' && doc.slug === 'home') return false
  if (isExcludedSearchPost(doc)) return false
  const docVal = doc.doc?.value
  const hasValidDoc = docVal != null && (typeof docVal === 'object' ? docVal.id != null : true)
  return Boolean(col && (ALLOWED_SEARCH_COLLECTIONS as readonly string[]).includes(col) && hasValidDoc)
}

async function enrichMediaResults(payload: any, results: InternalSearchResult[]): Promise<void> {
  const missingImageItems = results.filter((r) => !r.image)
  if (missingImageItems.length === 0) return

  const itemIds = missingImageItems.map((r) => r.id)
  try {
    const rawSearchDocs = await payload.find({
      collection: 'search',
      where: { id: { in: itemIds } },
      depth: 0,
      limit: itemIds.length,
      select: { id: true, meta: true } as any,
    })

    const mediaIdSet = new Set<string | number>()
    const docMediaMap = new Map<string | number, string | number>()

    for (const d of rawSearchDocs.docs) {
      const img = d.meta?.image
      const imgId = typeof img === 'object' && img ? img.id : img
      if (imgId) {
        mediaIdSet.add(imgId)
        docMediaMap.set(d.id, imgId)
      }
    }

    const mediaIds = Array.from(mediaIdSet)
    if (mediaIds.length === 0) return

    const mediaDocs = await payload.find({
      collection: 'media',
      where: { id: { in: mediaIds } },
      depth: 0,
      limit: mediaIds.length,
      select: { id: true, url: true, filename: true, updatedAt: true, alt: true } as any,
    })

    const mediaMap = new Map<string | number, any>()
    for (const m of mediaDocs.docs) {
      mediaMap.set(m.id, m)
      mediaMap.set(String(m.id), m)
    }

    for (const r of missingImageItems) {
      const imgId = docMediaMap.get(r.id)
      if (imgId) {
        const mediaDoc = mediaMap.get(imgId) || mediaMap.get(String(imgId))
        if (mediaDoc) {
          const rawUrl = mediaDoc.url || mediaDoc.filename || null
          if (rawUrl) {
            r.image = {
              url: getMediaUrl(rawUrl, mediaDoc.updatedAt, mediaImagePresets.thumb),
              alt: mediaDoc.alt || r.title,
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Failed to enrich media results:', err)
  }
}

async function enrichBookResults(payload: any, results: InternalSearchResult[]): Promise<void> {
  const missingBookSlugs = Array.from(
    new Set(
      results
        .filter((r) => r.collectionType === 'books' && (r.categories.length === 0 || !r.image) && r.slug)
        .map((r) => r.slug),
    ),
  )

  if (missingBookSlugs.length === 0) return

  try {
    const booksRes = await payload.find({
      collection: 'books',
      where: { slug: { in: missingBookSlugs } },
      depth: 1,
      limit: missingBookSlugs.length,
      select: {
        slug: true,
        coverImage: true,
        libraryCategories: true,
      },
    })

    const bookMap = new Map(booksRes.docs.map((b: any) => [b.slug, b]))

    for (const r of results) {
      if (r.collectionType === 'books' && r.slug) {
        const bookData = bookMap.get(r.slug) as any
        if (bookData) {
          if (!r.image && bookData.coverImage && typeof bookData.coverImage === 'object') {
            const rawUrl = bookData.coverImage.url || bookData.coverImage.thumbnailURL || null
            r.image = rawUrl
              ? {
                  url: getMediaUrl(rawUrl, bookData.coverImage.updatedAt, mediaImagePresets.thumb),
                  alt: bookData.coverImage.alt || r.title || null,
                }
              : null
          }
          if (r.categories.length === 0 && Array.isArray(bookData.libraryCategories)) {
            r.categories = bookData.libraryCategories
              .map((lc: any) => ({
                title: typeof lc === 'object' && lc !== null ? lc.title || '' : '',
                categoryID:
                  typeof lc === 'object' && lc !== null ? String(lc.id || '') : String(lc || ''),
              }))
              .filter((c: any) => Boolean(c.title))
          }
        }
      }
    }
  } catch (err) {
    console.error('Failed to enrich book results:', err)
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')?.trim() || ''
    const type = searchParams.get('type') || 'all' // 'all' | 'posts' | 'books'
    const rawCategory = searchParams.get('category')?.trim() || ''
    const categoryId = isIgnoredCategory({ categoryID: rawCategory }) ? '' : rawCategory
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '15', 10), 1), 50)
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
    const sort = searchParams.get('sort') || 'relevance' // 'relevance' | 'newest' | 'oldest'

    const payload = await getPayload({ config: configPromise })

    // Multi-word token search condition
    const textCondition = query ? buildSearchQueryWhere(query) : null
    const categoryCondition: Where | null = categoryId
      ? { 'categories.categoryID': { equals: categoryId } }
      : null

    let totalDocs = 0
    let totalPages = 1
    let results: InternalSearchResult[] = []

    // -------------------------------------------------------------
    // Two lightweight sequential queries for 'all' tab with relevance sort
    // Avoids saturating local D1 HTTP proxy while keeping non-post media visible
    // -------------------------------------------------------------
    if (type === 'all' && sort === 'relevance' && query) {
      const postsRes = await payload.find({
        collection: 'search',
        depth: 0,
        limit: Math.min(Math.max(limit * 6, 120), 150),
        pagination: false,
        sort: '-publishedAt',
        where: {
          and: [
            ...(textCondition ? [textCondition] : []),
            ...(categoryCondition ? [categoryCondition] : []),
            { collectionType: { equals: 'posts' } },
          ],
        },
        select: SEARCH_SELECT as any,
      })

      const mediaTypesRes = await payload.find({
        collection: 'search',
        depth: 0,
        limit: Math.min(Math.max(limit * 8, 150), 180),
        pagination: false,
        sort: '-publishedAt',
        where: {
          and: [
            ...(textCondition ? [textCondition] : []),
            ...(categoryCondition ? [categoryCondition] : []),
            {
              or: NON_POST_SEARCH_COLLECTIONS.map((col) => ({
                collectionType: { equals: col },
              })),
            },
          ],
        },
        select: SEARCH_SELECT as any,
      })

      const allMerged = [
        ...postsRes.docs.filter(isValidSearchDoc),
        ...mediaTypesRes.docs.filter(isValidSearchDoc),
      ]
      results = allMerged
        .map((doc) => transformSearchDoc(doc, query))
        .filter((r) => r._relevanceScore > 0)
      results.sort((a, b) => b._relevanceScore - a._relevanceScore)
      results = dedupeSearchResults(results)

      totalDocs = results.length
      totalPages = Math.max(Math.ceil(totalDocs / limit), 1)
      const startIndex = (page - 1) * limit
      results = results.slice(startIndex, startIndex + limit)
    } else {
      // Single query flow (specific type or date-sorted browse)
      const conditions: Where[] = []
      if (textCondition) conditions.push(textCondition)
      if (categoryCondition) conditions.push(categoryCondition)

      if (type && type !== 'all') {
        if (type === 'videos') {
          conditions.push({
            or: [
              { collectionType: { equals: 'videos' } },
              { collectionType: { equals: 'video-series' } },
              { 'doc.relationTo': { equals: 'videos' } },
              { 'doc.relationTo': { equals: 'video-series' } },
            ],
          })
        } else {
          conditions.push({
            or: [
              { collectionType: { equals: type } },
              { 'doc.relationTo': { equals: type } },
            ],
          })
        }
      } else {
        conditions.push({
          or: ALLOWED_SEARCH_COLLECTIONS.map((col) => ({
            collectionType: { equals: col },
          })),
        })
      }

      const where: Where = conditions.length > 0 ? { and: conditions } : {}

      let sortField = '-publishedAt'
      if (sort === 'oldest') sortField = 'publishedAt'
      else if (sort === 'newest') sortField = '-publishedAt'

      const fetchLimit = query ? Math.min(Math.max(limit * 8, 150), 200) : limit
      const fetchPage = query ? 1 : page

      const searchResults = await payload.find({
        collection: 'search',
        depth: 0,
        limit: fetchLimit,
        page: fetchPage,
        sort: sortField,
        where,
        select: SEARCH_SELECT as any,
      })

      const validDocs = searchResults.docs.filter(isValidSearchDoc)
      results = validDocs.map((doc) => transformSearchDoc(doc, query))

      if (query) {
        results = results.filter((r) => r._relevanceScore > 0)
        if (sort === 'relevance') {
          results.sort((a, b) => b._relevanceScore - a._relevanceScore)
        }
        results = dedupeSearchResults(results)
        totalDocs = results.length
        totalPages = Math.max(Math.ceil(totalDocs / limit), 1)
        const startIndex = (page - 1) * limit
        results = results.slice(startIndex, startIndex + limit)
      } else {
        results = dedupeSearchResults(results)
        totalDocs = searchResults.totalDocs
        totalPages = searchResults.totalPages
      }
    }

    // Enrich images and book details for the final page slice
    await enrichMediaResults(payload, results)
    await enrichBookResults(payload, results)

    const hasNextPage = page < totalPages
    const hasPrevPage = page > 1

    // Strip internal properties before sending to client
    const finalResults: SearchResult[] = results.map(
      ({ _relevanceScore, _originalDocId, ...rest }) => rest,
    )

    const response: SearchResponse = {
      results: finalResults,
      totalDocs,
      totalPages,
      page,
      hasNextPage,
      hasPrevPage,
      query,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Search API error:', error)
    return NextResponse.json(
      {
        error: 'Search failed',
        results: [],
        totalDocs: 0,
        totalPages: 0,
        page: 1,
        hasNextPage: false,
        hasPrevPage: false,
        query: '',
      },
      { status: 500 },
    )
  }
}
