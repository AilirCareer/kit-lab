'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useDebounce } from '@/core/utilities/useDebounce'
import type { SearchResultItem } from './SearchResultCard'

const RECENT_SEARCHES_KEY = 'site_recent_search_queries'
const MAX_RECENT = 6

export type SearchFilter =
  | 'all'
  | 'posts'
  | 'tweets'
  | 'videos'
  | 'audio'
  | 'galleries'
  | 'books'
  | 'pages'
export type SearchSort = 'relevance' | 'newest' | 'oldest'

interface UseSearchResultsReturn {
  query: string
  setQuery: (q: string) => void
  results: SearchResultItem[]
  totalDocs: number
  totalPages: number
  page: number
  setPage: (p: number) => void
  hasNextPage: boolean
  hasPrevPage: boolean
  isLoading: boolean
  error: string | null
  filter: SearchFilter
  setFilter: (f: SearchFilter) => void
  sort: SearchSort
  setSort: (s: SearchSort) => void
  recentSearches: string[]
  addRecentSearch: (q: string) => void
  clearRecentSearches: () => void
  removeRecentSearch: (q: string) => void
}

export function useSearchResults(initialQuery = ''): UseSearchResultsReturn {
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [totalDocs, setTotalDocs] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [hasPrevPage, setHasPrevPage] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<SearchFilter>('all')
  const [sort, setSort] = useState<SearchSort>('relevance')
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  const abortRef = useRef<AbortController | null>(null)
  const debouncedQuery = useDebounce(query, 250)

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const saveRecentSearches = useCallback((searches: string[]) => {
    setRecentSearches(searches)
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(searches))
    } catch {
      // ignore
    }
  }, [])

  const addRecentSearch = useCallback((q: string) => {
    const trimmed = q.trim()
    if (!trimmed || trimmed.length < 2) return
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())
      const updated = [trimmed, ...filtered].slice(0, MAX_RECENT)
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
      } catch {
        // ignore
      }
      return updated
    })
  }, [])

  const removeRecentSearch = useCallback((q: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((s) => s !== q)
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
      } catch {
        // ignore
      }
      return updated
    })
  }, [])

  const clearRecentSearches = useCallback(() => {
    saveRecentSearches([])
  }, [saveRecentSearches])

  // Reset page when filter/sort/query changes
  useEffect(() => {
    setPage(1)
  }, [debouncedQuery, filter, sort])

  // Fetch results
  useEffect(() => {
    const trimmed = debouncedQuery.trim()
    if (!trimmed) {
      setResults([])
      setTotalDocs(0)
      setTotalPages(0)
      setHasNextPage(false)
      setHasPrevPage(false)
      setIsLoading(false)
      setError(null)
      return
    }

    // Cancel previous in-flight request
    if (abortRef.current) {
      abortRef.current.abort()
    }

    const controller = new AbortController()
    abortRef.current = controller

    const fetchResults = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({
          q: trimmed,
          type: filter,
          sort,
          limit: '15',
          page: String(page),
        })

        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        })

        if (!res.ok) throw new Error('Search request failed')

        const data = await res.json()

        if (!controller.signal.aborted) {
          setResults(data.results || [])
          setTotalDocs(data.totalDocs || 0)
          setTotalPages(data.totalPages || 0)
          setHasNextPage(data.hasNextPage || false)
          setHasPrevPage(data.hasPrevPage || false)
          setIsLoading(false)
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        if (!controller.signal.aborted) {
          setError('تعذر إجراء البحث حالياً. يرجى المحاولة مرة أخرى.')
          setIsLoading(false)
        }
      }
    }

    fetchResults()

    return () => {
      controller.abort()
    }
  }, [debouncedQuery, filter, sort, page])

  return {
    query,
    setQuery,
    results,
    totalDocs,
    totalPages,
    page,
    setPage,
    hasNextPage,
    hasPrevPage,
    isLoading,
    error,
    filter,
    setFilter,
    sort,
    setSort,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    removeRecentSearch,
  }
}
