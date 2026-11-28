import type { Media } from '@/payload-types'

export type GalleryStyle = 'masonry' | 'photoGrid' | 'filmstrip'

export type GalleryOrientation = 'landscape' | 'portrait'

export type NormalizedGalleryItem = {
  id: string
  image: Media
  title?: string | null
  caption?: string | null
  href?: string | null
}

export type GalleryViewProps = {
  style?: GalleryStyle | null
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  columns?: '2' | '3' | '4' | null
  orientation?: GalleryOrientation | null
  items: NormalizedGalleryItem[]
  enablePagination?: boolean | null
  page?: number
  totalPages?: number
  totalDocs?: number
  hasNextPage?: boolean
  hasPrevPage?: boolean
  limit?: number
  populateBy?: 'categories' | 'currentCategory' | 'selection' | null
  categories?: (string | number | { id: string | number })[] | null
  categoryContextId?: string | number
}
