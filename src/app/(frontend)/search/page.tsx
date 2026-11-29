import type { Metadata } from 'next/types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import React from 'react'
import SearchPageClient, { type SearchCategoryFacet } from './page.client'
import { Search as SearchIcon } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { siteConfig } from '@/config/site.config'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import { getPostHref } from '@/core/utilities/postPath'
import type { SearchResultItem } from '@/components/Search/SearchResultCard'
import {
  ALLOWED_SEARCH_COLLECTIONS,
  NON_POST_SEARCH_COLLECTIONS,
  buildSearchQueryWhere,
  computeRelevanceAndMatches,
  dedupeSearchResults,
  isExcludedSearchPost,
  isIgnoredCategory,
} from '@/core/search/searchUtils'

type Args = {
  searchParams: Promise<{
    q?: string
    type?: string
    sort?: string
    time?: string
    page?: string
    category?: string
  }>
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

type InternalSearchResultItem = SearchResultItem & {
  _relevanceScore: number
  _originalDocId?: string | number | null
}

async function loadSiteCategoryFacets(payload: any, filterType: string): Promise<SearchCategoryFacet[]> {
  const facets: SearchCategoryFacet[] = []
  try {
    if (filterType !== 'books') {
      const cats = await payload.find({
        collection: 'categories',
        depth: 0,
        limit: 100,
        pagination: false,
      })
      for (const c of cats.docs || []) {
        if (!isIgnoredCategory({ id: c.id, title: c.title, slug: c.slug, relationTo: 'categories' })) {
          facets.push({ categoryID: String(c.id), title: String(c.title || '') })
        }
      }
    }
    if ((filterType === 'books' || filterType === 'all') && siteConfig.features.modules.books) {
      const libCats = await payload.find({
        collection: 'libraryCategories',
        depth: 0,
        limit: 100,
        pagination: false,
      })
      for (const lc of libCats.docs || []) {
        if (lc?.title) {
          facets.push({ categoryID: String(lc.id), title: String(lc.title) })
        }
      }
    }
  } catch {
    // Return empty facets on DB lookup error
  }
  return facets
}

function isValidSearchDoc(doc: any): boolean {
  const col = doc.collectionType || doc.doc?.relationTo
  if (col === 'pages' && doc.slug === 'home') return false
  if (isExcludedSearchPost(doc)) return false
  const docVal = doc.doc?.value
  const hasValidDoc = docVal != null && (typeof docVal === 'object' ? docVal.id != null : true)
  return Boolean(col && (ALLOWED_SEARCH_COLLECTIONS as readonly string[]).includes(col) && hasValidDoc)
}

async function populateAndTransformSearchDocs(
  payload: any,
  docs: any[],
  query: string,
): Promise<InternalSearchResultItem[]> {
  if (!docs || docs.length === 0) return []

  const mediaIdSet = new Set<string | number>()
  const bookSlugSet = new Set<string>()

  for (const doc of docs) {
    const col = doc.collectionType || doc.doc?.relationTo
    if (col === 'books' && doc.slug) {
      bookSlugSet.add(doc.slug)
    }

    const img = doc.meta?.image
    if (img) {
      if (typeof img === 'number' || typeof img === 'string') {
        mediaIdSet.add(img)
      } else if (typeof img === 'object' && img.id) {
        mediaIdSet.add(img.id)
      }
    }
  }

  const mediaIds = Array.from(mediaIdSet)
  const bookSlugs = Array.from(bookSlugSet)

  const [mediaRes, booksRes] = await Promise.all([
    mediaIds.length > 0
      ? payload.find({
          collection: 'media',
          where: { id: { in: mediaIds } },
          depth: 0,
          limit: mediaIds.length,
          select: { id: true, url: true, filename: true, updatedAt: true, alt: true } as any,
        })
      : Promise.resolve({ docs: [] }),
    bookSlugs.length > 0
      ? payload.find({
          collection: 'books',
          where: { slug: { in: bookSlugs } },
          depth: 1,
          limit: bookSlugs.length,
          select: { slug: true, coverImage: true, libraryCategories: true } as any,
        })
      : Promise.resolve({ docs: [] }),
  ])

  const mediaMap = new Map<string | number, any>()
  for (const m of (mediaRes?.docs || [])) {
    mediaMap.set(m.id, m)
    mediaMap.set(String(m.id), m)
  }

  const bookMap = new Map<string, any>()
  for (const b of (booksRes?.docs || [])) {
    if (b.slug) bookMap.set(b.slug, b)
  }

  return docs.map((doc) => {
    const collection = doc.collectionType || (doc.doc?.relationTo as string) || 'posts'
    const isBook = collection === 'books'
    const bookData = isBook && doc.slug ? bookMap.get(doc.slug) : null

    let metaImage = doc.meta?.image
    if (metaImage && (typeof metaImage === 'number' || typeof metaImage === 'string')) {
      metaImage = mediaMap.get(metaImage) || null
    } else if (metaImage && typeof metaImage === 'object' && metaImage.id) {
      metaImage = mediaMap.get(metaImage.id) || metaImage
    }

    if (!metaImage && bookData?.coverImage) {
      metaImage = bookData.coverImage
    }

    const rawImageUrl =
      typeof metaImage === 'object' && metaImage
        ? metaImage.url || metaImage.filename || null
        : null
    const imageUrl = rawImageUrl
      ? getMediaUrl(rawImageUrl, metaImage?.updatedAt, mediaImagePresets.thumb)
      : null

    let categoriesList = Array.isArray(doc.categories) ? doc.categories : []
    if (isBook && categoriesList.length === 0 && Array.isArray(bookData?.libraryCategories)) {
      categoriesList = bookData.libraryCategories.map((lc: any) => ({
        relationTo: 'libraryCategories',
        categoryID: typeof lc === 'object' && lc !== null ? String(lc.id || '') : String(lc || ''),
        title: typeof lc === 'object' && lc !== null ? lc.title || '' : '',
      }))
    }

    const cleanCategories = categoriesList
      .map((cat: any) => ({
        title: typeof cat === 'object' && cat !== null ? cat.title || '' : String(cat),
        categoryID:
          typeof cat === 'object' && cat !== null
            ? String(cat.categoryID || cat.id || '')
            : '',
        relationTo: typeof cat === 'object' && cat !== null ? cat.relationTo : undefined,
      }))
      .filter((c: any) => !isIgnoredCategory(c))

    const originalId =
      typeof doc.doc?.value === 'object' && doc.doc?.value !== null
        ? doc.doc.value.id
        : doc.doc?.value

    const canonicalHref =
      collection === 'posts'
        ? getPostHref({
            id: originalId,
            slug: doc.slug,
            publishedAt: doc.publishedAt || doc.createdAt || null,
          })
        : collection === 'video-series'
          ? `/videos/series/${doc.slug}`
          : collection === 'tweets'
            ? originalId != null
              ? `/tweets?tweet=${originalId}`
              : '/tweets'
            : collection === 'pages'
              ? doc.slug === 'home'
                ? '/'
                : `/${doc.slug}`
              : `/${collection}/${doc.slug}`

    const { score, matchCount, contentSnippet } = computeRelevanceAndMatches(doc, query)

    return {
      id: String(doc.id),
      title: doc.title || doc.meta?.title || 'بدون عنوان',
      slug: doc.slug || '',
      description: doc.meta?.description || '',
      contentSnippet,
      collectionType: collection,
      publishedAt: doc.publishedAt || doc.createdAt || null,
      categories: cleanCategories,
      image: imageUrl ? { url: imageUrl, alt: metaImage?.alt || doc.title } : null,
      href: canonicalHref,
      matchCount,
      _relevanceScore: score,
      _originalDocId: originalId,
    }
  })
}

/**
 * Extracts smart category facets directly from matching items.
 * Only categories that ACTUALLY contain results are returned (count > 0).
 * Sorted by count descending so the richest categories appear first.
 */
function extractFacetsFromItems(items: InternalSearchResultItem[]): SearchCategoryFacet[] {
  const countsById = new Map<string, { categoryID: string; title: string; count: number }>()

  for (const item of items) {
    const cats = item.categories || []
    for (const cat of cats) {
      if (isIgnoredCategory(cat)) continue
      const categoryID = String(cat.categoryID || '').trim()
      const title = String(cat.title || '').trim()
      if (!categoryID || !title) continue

      const existing = countsById.get(categoryID)
      if (existing) {
        existing.count++
      } else {
        countsById.set(categoryID, { categoryID, title, count: 1 })
      }
    }
  }

  return Array.from(countsById.values())
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'ar'))
}

export default async function Page({ searchParams: searchParamsPromise }: Args) {
  const {
    q: queryParam,
    type,
    sort,
    time,
    page: pageParam,
    category: categoryParam,
  } = await searchParamsPromise

  const query = queryParam ? queryParam.trim() : ''
  const currentPage = Math.max(parseInt(pageParam || '1', 10), 1)
  const filterType = type || 'all' // 'all' | 'posts' | 'books'
  const sortBy = sort || 'relevance'
  const timeRange = time || 'all'
  const rawCategory = categoryParam?.trim() || ''
  const filterCategory = isIgnoredCategory({ categoryID: rawCategory }) ? '' : rawCategory
  const limit = 12

  try {
    const payload = await getPayload({ config: configPromise })

    // Multi-word token search condition
    const textCondition = query ? buildSearchQueryWhere(query) : null

    // Date range filter
    let dateCondition: Where | null = null
    if (timeRange && timeRange !== 'all') {
      const now = new Date()
      let sinceDate: Date | null = null

      if (timeRange === 'week') {
        sinceDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      } else if (timeRange === 'month') {
        sinceDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      } else if (timeRange === 'year') {
        sinceDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
      }

      if (sinceDate) {
        dateCondition = {
          publishedAt: {
            greater_than_equal: sinceDate.toISOString(),
          },
        }
      }
    }

    // -------------------------------------------------------------
    // FLOW A: SEARCH QUERY ACTIVE (`query !== ''`)
    // Candidate fetching + In-Memory Smart Faceting & Relevance Sorting
    // Guaranteed to ONLY show categories with results (count > 0)
    // -------------------------------------------------------------
    if (query) {
      const baseConditions: Where[] = []
      if (textCondition) baseConditions.push(textCondition)
      if (dateCondition) baseConditions.push(dateCondition)

      let candidateDocs: any[] = []

      if (filterType === 'all') {
        const postsRes = await payload.find({
          collection: 'search',
          depth: 0,
          limit: 200,
          pagination: false,
          sort: '-publishedAt',
          where: {
            and: [...baseConditions, { collectionType: { equals: 'posts' } }],
          },
          select: SEARCH_SELECT as any,
        })

        const mediaTypesRes = await payload.find({
          collection: 'search',
          depth: 0,
          limit: 200,
          pagination: false,
          sort: '-publishedAt',
          where: {
            and: [
              ...baseConditions,
              {
                or: NON_POST_SEARCH_COLLECTIONS.map((col) => ({
                  collectionType: { equals: col },
                })),
              },
            ],
          },
          select: SEARCH_SELECT as any,
        })

        candidateDocs = [
          ...postsRes.docs.filter(isValidSearchDoc),
          ...mediaTypesRes.docs.filter(isValidSearchDoc),
        ]
      } else if (filterType === 'videos') {
        const where: Where = {
          and: [
            ...baseConditions,
            {
              or: [
                { collectionType: { equals: 'videos' } },
                { collectionType: { equals: 'video-series' } },
              ],
            },
          ],
        }

        const searchRes = await payload.find({
          collection: 'search',
          depth: 0,
          limit: 250,
          page: 1,
          sort: '-publishedAt',
          where,
          select: SEARCH_SELECT as any,
        })

        candidateDocs = searchRes.docs.filter(isValidSearchDoc)
      } else {
        const where: Where = {
          and: [...baseConditions, { collectionType: { equals: filterType } }],
        }

        const searchRes = await payload.find({
          collection: 'search',
          depth: 0,
          limit: 250,
          page: 1,
          sort: '-publishedAt',
          where,
          select: SEARCH_SELECT as any,
        })

        candidateDocs = searchRes.docs.filter(isValidSearchDoc)
      }

      // Transform candidates to SearchResultItems, prune accidental mid-word substring matches,
      // sort by relevance so the highest-ranked entry wins, then deduplicate.
      const allCandidateItems = await populateAndTransformSearchDocs(payload, candidateDocs, query)
      const relevanceSorted = allCandidateItems
        .filter((item) => item._relevanceScore > 0)
        .sort((a, b) => b._relevanceScore - a._relevanceScore)
      const candidateItems = dedupeSearchResults(relevanceSorted)

      // SMART FACETS: Extract categories with exact counts directly from validated matching results!
      // Any category with 0 results is automatically excluded.
      const availableCategories = extractFacetsFromItems(candidateItems)

      // Apply category filter if user selected a category for initial server render
      let filteredItems = candidateItems
      if (filterCategory) {
        filteredItems = candidateItems.filter((item) =>
          item.categories?.some((c) => String(c.categoryID) === filterCategory),
        )
      }

      // Sort by relevance or date
      if (sortBy === 'relevance') {
        filteredItems.sort((a, b) => b._relevanceScore - a._relevanceScore)
      } else if (sortBy === 'oldest') {
        filteredItems.sort((a, b) => {
          const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
          const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
          return dateA - dateB
        })
      } else {
        // newest
        filteredItems.sort((a, b) => {
          const dateA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
          const dateB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
          return dateB - dateA
        })
      }

      const totalDocs = filteredItems.length
      const totalPages = Math.max(Math.ceil(totalDocs / limit), 1)
      const startIndex = (currentPage - 1) * limit
      const pagedItems = filteredItems.slice(startIndex, startIndex + limit)

      const hasNextPage = currentPage < totalPages
      const hasPrevPage = currentPage > 1
      const finalResults = pagedItems.map(({ _relevanceScore, _originalDocId, ...rest }) => rest)
      const cleanCandidates = candidateItems.map(({ _originalDocId, ...rest }) => rest)

      return renderSearchPage({
        query,
        filterType,
        sortBy,
        timeRange,
        filterCategory,
        availableCategories,
        totalDocs,
        totalPages,
        currentPage,
        hasNextPage,
        hasPrevPage,
        results: finalResults,
        allCandidates: cleanCandidates,
      })
    }

    // -------------------------------------------------------------
    // FLOW B: BROWSING ARCHIVES WITHOUT KEYWORD (`query === ''`)
    // Standard pagination directly from DB + Safe static categories
    // -------------------------------------------------------------
    const conditions: Where[] = []
    if (dateCondition) conditions.push(dateCondition)

    if (filterCategory) {
      conditions.push({ 'categories.categoryID': { equals: filterCategory } })
    }

    if (filterType !== 'all') {
      if (filterType === 'videos') {
        conditions.push({
          or: [
            { collectionType: { equals: 'videos' } },
            { collectionType: { equals: 'video-series' } },
          ],
        })
      } else {
        conditions.push({ collectionType: { equals: filterType } })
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
    if (sortBy === 'oldest') sortField = 'publishedAt'
    else if (sortBy === 'newest') sortField = '-publishedAt'

    // Fetch archive search items with depth 0 for fast lookup
    const searchResults = await payload.find({
      collection: 'search',
      depth: 0,
      limit,
      page: currentPage,
      sort: sortField,
      where,
      select: SEARCH_SELECT as any,
    })

    const validDocs = searchResults.docs.filter(isValidSearchDoc)
    const transformedItems = dedupeSearchResults(
      await populateAndTransformSearchDocs(payload, validDocs, ''),
    )

    const availableCategories = await loadSiteCategoryFacets(payload, filterType)

    const finalResults = transformedItems.map(({ _relevanceScore, _originalDocId, ...rest }) => rest)

    return renderSearchPage({
      query: '',
      filterType,
      sortBy,
      timeRange,
      filterCategory,
      availableCategories,
      totalDocs: searchResults.totalDocs,
      totalPages: searchResults.totalPages,
      currentPage,
      hasNextPage: searchResults.hasNextPage,
      hasPrevPage: searchResults.hasPrevPage,
      results: finalResults,
    })
  } catch (error) {
    console.error('Search Page Fatal Error:', error)
    return renderSearchPage({
      query,
      filterType,
      sortBy,
      timeRange,
      filterCategory: '',
      availableCategories: [],
      totalDocs: 0,
      totalPages: 1,
      currentPage: 1,
      hasNextPage: false,
      hasPrevPage: false,
      results: [],
    })
  }
}

function renderSearchPage(props: {
  query: string
  filterType: string
  sortBy: string
  timeRange: string
  filterCategory: string
  availableCategories: SearchCategoryFacet[]
  totalDocs: number
  totalPages: number
  currentPage: number
  hasNextPage: boolean
  hasPrevPage: boolean
  results: SearchResultItem[]
  allCandidates?: SearchResultItem[]
}) {
  const activeCategoryFacet = props.filterCategory
    ? props.availableCategories.find((c) => c.categoryID === props.filterCategory)
    : null

  return (
    <div className="pt-10 pb-24 sm:pt-14">
      <div className="container mb-8">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            <SearchIcon className="h-3.5 w-3.5" />
            <span>{tLabel('Site Search', 'البحث في الموقع')}</span>
          </span>
          <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {tLabel('Search Results', 'نتائج البحث')}
          </h1>

          {props.query ? (
            <p className="text-sm text-muted-foreground sm:text-base">
              {props.totalDocs > 0 ? (
                <>
                  {tLabel('Found', 'تم العثور على')}{' '}
                  <span className="font-semibold tabular-nums text-foreground">
                    {props.totalDocs}
                  </span>{' '}
                  {tLabel('results for', 'نتيجة لـ')} «
                  <span className="font-semibold text-foreground">{props.query}</span>»
                  {activeCategoryFacet && (
                    <span className="ms-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
                      {tLabel('in', 'في')}{' '}
                      «<span className="font-semibold text-foreground">{activeCategoryFacet.title}</span>»
                    </span>
                  )}
                </>
              ) : (
                <>
                  {tLabel(`No results matched "${props.query}"`, `لم يتم العثور على نتائج تطابق «${props.query}»`)}
                </>
              )}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground sm:text-base">
              {tLabel(
                'Search across all articles, videos, audio, galleries, books, and pages.',
                'ابحث في كافة المقالات والمرئيات والصوتيات والتغطيات والكتب وصفحات الموقع',
              )}
            </p>
          )}
        </div>

        {/* Client Search Controls, Dynamic View Switcher & Highlighted Results */}
        <SearchPageClient
          query={props.query}
          type={props.filterType}
          sort={props.sortBy}
          time={props.timeRange}
          category={props.filterCategory}
          availableCategories={props.availableCategories}
          totalDocs={props.totalDocs}
          totalPages={props.totalPages}
          currentPage={props.currentPage}
          hasNextPage={props.hasNextPage}
          hasPrevPage={props.hasPrevPage}
          results={props.results}
          allCandidates={props.allCandidates}
        />
      </div>
    </div>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: `البحث في الأرشيف والمكتبة`,
    description:
      'ابحث في كافة المقالات والبيانات والتدوينات والمرئيات والصوتيات والتغطيات المصورة والكتب وصفحات الموقع.',
  }
}
