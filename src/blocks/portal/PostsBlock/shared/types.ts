import type { Category, Media, Post } from '@/payload-types'

export type PostStyle =
  | 'portalNewsGrid'
  | 'modernGrid'
  | 'magazineBento'
  | 'horizontalStream'
  | 'heroMatrix'
  | 'filterableMasonry'
  | 'timelineStream'
  | 'darkGlassGrid'

export type GridColumns = '2' | '3' | '4'
export type DateStyle = 'long' | 'short'
export type ExcerptLines = '1' | '2' | '3'
export type PaginationType = 'loadMore' | 'pageNumbers' | 'none'

export type PostsBlockProps = {
  id?: string
  style?: PostStyle
  columns?: GridColumns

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
  showCategories?: boolean
  showAuthor?: boolean
  showDate?: boolean
  showExcerpt?: boolean
  showReadTime?: boolean
  showReadCta?: boolean
  excerptLines?: ExcerptLines | null
  dateStyle?: DateStyle | null
  ctaLabel?: string | null
  fallbackAuthor?: string | null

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
  populateBy?: 'all' | 'currentCategory' | 'categories' | 'selection'
  categories?: (string | number | { id: string | number })[]
  categoryContextId?: string | number

  // Data props passed down from Component
  posts: Post[]
  categoriesList?: Category[]
}

export type StyleComponentProps = PostsBlockProps
