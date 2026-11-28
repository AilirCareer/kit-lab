import type { LibraryCategory, Media, Book } from '@/payload-types'

export type BookStyle =
  | 'woodenShelf'
  | 'digitalGrid'
  | 'rowStream'
  | 'spotlightShowcase'
  | 'interactiveCatalog'
  | 'darkVault'

export type ShelfTheme = 'oakWood' | 'darkWalnut' | 'glassmorphic' | 'minimalSlate'
export type BookColumns = '3' | '4' | '5' | '6'
export type PaginationType = 'loadMore' | 'pageNumbers' | 'none'

export type BooksBlockProps = {
  id?: string
  style?: BookStyle
  shelfTheme?: ShelfTheme
  columns?: BookColumns

  // Header options
  showHeader?: boolean
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  titleAlign?: 'start' | 'center' | null
  titleSize?: 'sm' | 'md' | 'lg' | null
  headerLinkLabel?: string | null
  headerLinkUrl?: string | null

  // Card toggles
  showCoverImage?: boolean
  showDescription?: boolean
  showDownloadCta?: boolean
  downloadCtaLabel?: string | null

  // Pagination fields
  enablePagination?: boolean
  paginationType?: PaginationType | null
  page?: number
  totalPages?: number
  totalDocs?: number
  hasNextPage?: boolean
  hasPrevPage?: boolean
  limit?: number
  sort?: string | null
  populateBy?: 'all' | 'categories' | 'selection'
  libraryCategories?: (string | number | { id: string | number })[]

  // Data props
  books: Book[]
  libraryCategoriesList?: LibraryCategory[]
}

export type StyleComponentProps = BooksBlockProps
