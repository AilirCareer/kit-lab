'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Book } from '@/payload-types'
import type { BooksBlockProps } from './types'

type LoadMoreInput = Pick<
  BooksBlockProps,
  | 'books'
  | 'page'
  | 'hasNextPage'
  | 'hasPrevPage'
  | 'totalPages'
  | 'totalDocs'
  | 'limit'
  | 'populateBy'
  | 'libraryCategories'
  | 'sort'
>

export const useBooksLoadMore = (props: LoadMoreInput) => {
  const {
    books: initialBooks,
    page: serverPage = 1,
    hasNextPage: serverHasNextPage = false,
    hasPrevPage: serverHasPrevPage = false,
    totalPages: serverTotalPages = 1,
    totalDocs: serverTotalDocs = 0,
    limit = 8,
    populateBy = 'all',
    libraryCategories: propCategories,
    sort,
  } = props

  const [booksList, setBooksList] = useState<Book[]>(initialBooks || [])
  const [currentPage, setCurrentPage] = useState(serverPage)
  const [hasNext, setHasNext] = useState(serverHasNextPage)
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  useEffect(() => {
    setBooksList(initialBooks || [])
    setCurrentPage(serverPage)
    setHasNext(serverHasNextPage)
  }, [initialBooks, serverPage, serverHasNextPage])

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasNext) return
    setIsLoadingMore(true)

    try {
      const nextPage = currentPage + 1
      const categoryIds =
        propCategories?.map((cat) => (typeof cat === 'object' ? cat.id : cat)).join(',') || ''

      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: limit.toString(),
        populateBy: populateBy || 'all',
        categories: categoryIds,
        sort: sort || 'displayOrder',
      })

      const res = await fetch(`/api/books-block?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load more books')

      const data = (await res.json()) as {
        docs?: Book[]
        page?: number
        hasNextPage?: boolean
      }
      const docs = data.docs
      if (Array.isArray(docs)) {
        setBooksList((prev) => [...prev, ...docs])
        setCurrentPage(data.page ?? nextPage)
        setHasNext(Boolean(data.hasNextPage))
      }
    } catch (err) {
      console.error('Error loading more books:', err)
    } finally {
      setIsLoadingMore(false)
    }
  }, [isLoadingMore, hasNext, currentPage, limit, populateBy, propCategories, sort])

  return {
    booksList,
    currentPage,
    hasNext,
    hasPrev: serverHasPrevPage,
    totalPages: serverTotalPages,
    totalDocs: serverTotalDocs,
    isLoadingMore,
    handleLoadMore,
  }
}
