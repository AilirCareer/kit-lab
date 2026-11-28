import { describe, expect, it } from 'vitest'
import { siteConfig } from '@/config/site.config'
import {
  ALLOWED_SEARCH_COLLECTIONS,
  NON_POST_SEARCH_COLLECTIONS,
  buildSearchQueryWhere,
  computeRelevanceAndMatches,
  dedupeSearchResults,
  hasCategoryId,
  isExcludedSearchPost,
  matchesSearchTypeFilter,
} from '@/core/search/searchUtils'

function countLeafLikeConditions(where: unknown): number {
  if (!where || typeof where !== 'object') return 0
  if (Array.isArray(where)) {
    return where.reduce((sum, item) => sum + countLeafLikeConditions(item), 0)
  }
  const obj = where as Record<string, unknown>
  if (Array.isArray(obj.and)) return countLeafLikeConditions(obj.and)
  if (Array.isArray(obj.or)) return countLeafLikeConditions(obj.or)

  let count = 0
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object' && 'like' in (val as Record<string, unknown>)) {
      count++
    }
  }
  return count
}

describe('searchUtils', () => {
  it('registers core searchable collections and separates non-post collections', () => {
    expect(ALLOWED_SEARCH_COLLECTIONS).toContain('posts')
    expect(ALLOWED_SEARCH_COLLECTIONS).toContain('pages')
    expect(NON_POST_SEARCH_COLLECTIONS).toContain('pages')
    expect(NON_POST_SEARCH_COLLECTIONS).not.toContain('posts')
  })

  it('matches type filters uniformly and keeps video-series under videos', () => {
    expect(matchesSearchTypeFilter('posts', 'all')).toBe(true)
    expect(matchesSearchTypeFilter('pages', 'all')).toBe(true)

    expect(matchesSearchTypeFilter('videos', 'videos')).toBe(true)
    expect(matchesSearchTypeFilter('video-series', 'videos')).toBe(true)
    expect(matchesSearchTypeFilter('audio', 'videos')).toBe(false)

    expect(matchesSearchTypeFilter('pages', 'pages')).toBe(true)
    expect(matchesSearchTypeFilter('books', 'pages')).toBe(false)
  })

  it('keeps D1 bound-parameter count safely <= 60 even on 4+ word queries', () => {
    const where = buildSearchQueryWhere('السيرة المختصرة البحث العلمي المعاصر في الفكر الحديث')
    expect(where).not.toBeNull()
    const leafCount = countLeafLikeConditions(where)
    expect(leafCount).toBeGreaterThan(0)
    expect(leafCount).toBeLessThanOrEqual(60)
  })

  it('matches normalized Arabic terms and isolates raw body text for snippets', () => {
    const res = computeRelevanceAndMatches(
      {
        title: 'الدليل المنهجي لعلوم الحاسوب والذكاء الاصطناعي',
        slug: 'ai-guide',
        collectionType: 'pages',
        plainTextContent:
          'يتناول هذا الدليل مبادئ التصميم المعياري وبناء تطبيقات الويب السريعة.\n\nالدليل المنهجي لعلوم الحاسوب والذكاء الاصطناعي',
      },
      'علوم الحاسوب التصميم',
    )

    expect(res.score).toBeGreaterThan(0)
    expect(res.matchCount).toBeGreaterThan(0)
    expect(res.contentSnippet).toContain('التصميم')
  })

  it('matches documents by valid categories and excludes configured or uncategorized labels', () => {
    const validCatRes = computeRelevanceAndMatches(
      {
        title: 'Weekly Editorial',
        slug: 'weekly-editorial',
        collectionType: 'posts',
        plainTextContent: 'Software architecture and cloud engineering insights.',
        categories: [{ categoryID: '18', title: 'Architecture', relationTo: 'categories' }],
      },
      'Architecture',
    )
    expect(validCatRes.score).toBeGreaterThan(0)

    const ignoredUncatRes = computeRelevanceAndMatches(
      {
        title: 'Weekly Editorial',
        slug: 'weekly-editorial',
        collectionType: 'posts',
        plainTextContent: 'Software architecture and cloud engineering insights.',
        categories: [{ categoryID: '999', title: 'Uncategorized', relationTo: 'categories' }],
      },
      'Uncategorized',
    )
    expect(ignoredUncatRes.score).toBe(0)
  })

  it('enforces word-boundary gating for multi-word queries', () => {
    const partial = computeRelevanceAndMatches(
      {
        title: 'Education Overview',
        slug: 'education',
        collectionType: 'posts',
        plainTextContent: 'Modern education empowers communities.',
      },
      'Education Economics',
    )
    expect(partial.score).toBe(0)
  })

  it('checks configured ignoredCategoryIds when filtering excluded posts', () => {
    expect(hasCategoryId([14, '21'], '21')).toBe(true)
    expect(hasCategoryId([{ categoryID: '21', title: 'Audio' }], '21')).toBe(true)

    const prevIgnored = [...siteConfig.search.ignoredCategoryIds]
    siteConfig.search.ignoredCategoryIds = ['99']
    try {
      expect(
        isExcludedSearchPost({
          collectionType: 'posts',
          categories: [{ categoryID: '99', title: 'Hidden' }],
        }),
      ).toBe(true)

      expect(
        isExcludedSearchPost({
          collectionType: 'audio',
          categories: [{ categoryID: '99', title: 'Hidden' }],
        }),
      ).toBe(false)
    } finally {
      siteConfig.search.ignoredCategoryIds = prevIgnored
    }
  })

  it('deduplicates search results by doc key, href, and same-collection title while preserving distinct formats', () => {
    const items = [
      {
        id: '1',
        collectionType: 'posts',
        slug: 'cloud-workers-guide',
        href: '/posts/cloud-workers-guide',
        title: 'Designing Resilient Cloud Architectures',
        _originalDocId: 100,
      },
      {
        id: '2',
        collectionType: 'posts',
        slug: 'cloud-workers-guide',
        href: '/posts/cloud-workers-guide',
        title: 'Designing Resilient Cloud Architectures',
        _originalDocId: 100,
      },
      {
        id: '3',
        collectionType: 'videos',
        slug: 'cloud-workers-talk',
        href: '/videos/cloud-workers-talk',
        title: 'Designing Resilient Cloud Architectures',
        _originalDocId: 50,
      },
    ]

    const deduped = dedupeSearchResults(items)
    expect(deduped.map((i) => i.id)).toEqual(['1', '3'])
  })
})
