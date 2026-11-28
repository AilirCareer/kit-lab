import type { Book, LibraryCategory } from '@/payload-types'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { mockFallbackBooks } from '@/blocks/portal/shared/mockFallbacks'
import { compareBooksByDisplayOrder, resolveBookSort } from '@/modules/books/ui/sort'

import type { BooksBlockProps } from './shared/types'
import { WoodenShelfStyle } from './styles/WoodenShelf'
import { DigitalGridStyle } from './styles/DigitalGrid'
import { RowStreamStyle } from './styles/RowStream'
import { SpotlightShowcaseStyle } from './styles/SpotlightShowcase'
import { InteractiveCatalogStyle } from './styles/InteractiveCatalog'
import { DarkVaultStyle } from './styles/DarkVault'

export type BooksBlockServerProps = BooksBlockProps & {
  id?: string
  populateBy?: 'all' | 'categories' | 'selection'
  libraryCategories?: (string | number | { id: string | number })[]
  selectedDocs?: Array<{ value: string | number | Book }>
  limit?: number
  searchParams?: Promise<{ page?: string }> | { page?: string }
}

export const BooksBlock: React.FC<BooksBlockServerProps> = async (props) => {
  const {
    id,
    style = 'woodenShelf',
    populateBy = 'all',
    libraryCategories,
    selectedDocs,
    limit: limitFromProps,
    sort,
    searchParams: rawSearchParams,
  } = props

  const limit = style === 'digitalGrid' ? 100 : limitFromProps || 8
  let books: Book[] = []
  let libraryCategoriesList: LibraryCategory[] = []
  let page = 1
  let totalPages = 1
  let totalDocs = 0
  let hasNextPage = false
  let hasPrevPage = false

  const searchParams = rawSearchParams ? await Promise.resolve(rawSearchParams) : {}
  page = parseInt(searchParams?.page || '1', 10)

  if (populateBy === 'selection' && selectedDocs?.length) {
    books = selectedDocs
      .map((doc) => (typeof doc.value === 'object' ? doc.value : null))
      .filter(Boolean) as Book[]
    books.sort(compareBooksByDisplayOrder)
    totalDocs = books.length
    totalPages = 1
  } else {
    try {
      const payload = await getPayload({ config: configPromise })

      let targetCategoryIds: (string | number)[] = []

      if (populateBy === 'categories' && libraryCategories?.length) {
        targetCategoryIds = libraryCategories.map((cat) => (typeof cat === 'object' ? cat.id : cat))
      }

      const [fetchedBooks, fetchedCats] = await Promise.all([
        payload.find({
          collection: 'books',
          depth: 2,
          limit,
          page,
          sort: resolveBookSort(sort),
          ...(targetCategoryIds.length > 0
            ? {
                where: {
                  libraryCategories: {
                    in: targetCategoryIds,
                  },
                },
              }
            : {}),
        }),
        payload.find({
          collection: 'libraryCategories',
          depth: 0,
          limit: 50,
          sort: 'id',
        }),
      ])

      books = fetchedBooks.docs
      libraryCategoriesList = fetchedCats.docs
      page = fetchedBooks.page || 1
      totalPages = fetchedBooks.totalPages || 1
      totalDocs = fetchedBooks.totalDocs || books.length
      hasNextPage = fetchedBooks.hasNextPage || false
      hasPrevPage = fetchedBooks.hasPrevPage || false
    } catch (err) {
      console.error('Error fetching books in BooksBlock:', err)
      books = []
    }
  }

  if (!books || books.length === 0) {
    books = mockFallbackBooks.slice(0, limit)
    totalDocs = books.length
    totalPages = 1
  }

  const styleProps: BooksBlockProps = {
    ...props,
    books,
    libraryCategoriesList,
    page,
    totalPages,
    totalDocs,
    hasNextPage,
    hasPrevPage,
    limit,
  }

  return (
    <div id={id ? `block-${id}` : undefined} className="container my-6 sm:my-8">
      {style === 'digitalGrid' && <DigitalGridStyle {...styleProps} />}
      {style === 'rowStream' && <RowStreamStyle {...styleProps} />}
      {style === 'spotlightShowcase' && <SpotlightShowcaseStyle {...styleProps} />}
      {style === 'interactiveCatalog' && <InteractiveCatalogStyle {...styleProps} />}
      {style === 'darkVault' && <DarkVaultStyle {...styleProps} />}
      {(!style || style === 'woodenShelf') && <WoodenShelfStyle {...styleProps} />}
    </div>
  )
}
