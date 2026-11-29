import type { LibraryCategory, Media, Book } from '@/payload-types'
import type { BookColumns, ShelfTheme } from './types'

export type ExtendedBook = Book & {
  bookFile?: (string | Media) | null
  images?: Array<{ image?: (string | Media) | null }> | null
  libraryCategories?: (string | LibraryCategory)[] | null
}

export const getBookHref = (book: Pick<Book, 'slug'>): string => `/books/${book.slug}`

export const getBookCoverImage = (book: Book): Media | null => {
  if (book.coverImage && typeof book.coverImage === 'object') return book.coverImage as Media
  return null
}

export const getBookPdfFile = (book: Book): Media | null => {
  const ext = book as ExtendedBook
  if (ext.bookFile && typeof ext.bookFile === 'object') return ext.bookFile as Media
  return null
}

export const getBookPdfUrl = (book: Book): string | null => {
  const pdfMedia = getBookPdfFile(book)
  if (pdfMedia?.url) return pdfMedia.url
  return null
}

export const getBookCategories = (book: Book): LibraryCategory[] => {
  const ext = book as ExtendedBook
  if (!ext.libraryCategories || !Array.isArray(ext.libraryCategories)) return []
  return ext.libraryCategories.filter((cat): cat is LibraryCategory => typeof cat === 'object')
}

export const getBookCategoryTitles = (book: Book): string[] => {
  const cats = getBookCategories(book)
  return cats.map((cat) => cat.title).filter(Boolean) as string[]
}

export const shelfThemeClasses = (theme: ShelfTheme = 'oakWood'): {
  bg: string
  ambient: string
  shelfLedge: string
  shelfFace: string
  titleHover: string
  shadow: string
} => {
  switch (theme) {
    case 'darkWalnut':
      return {
        bg: 'bg-zinc-950 border-zinc-800 text-zinc-50',
        ambient: '',
        shelfLedge: 'h-2 bg-zinc-800 border-t border-zinc-700',
        shelfFace: 'h-1 bg-zinc-900',
        titleHover: 'group-hover:text-zinc-200',
        shadow: 'shadow-sm',
      }
    case 'glassmorphic':
      return {
        bg: 'bg-background border-border text-foreground',
        ambient: '',
        shelfLedge: 'h-2 bg-muted border-t border-border',
        shelfFace: 'h-1 bg-muted/60',
        titleHover: 'group-hover:text-primary',
        shadow: 'shadow-sm',
      }
    case 'minimalSlate':
      return {
        bg: 'bg-muted/40 border-border text-foreground',
        ambient: '',
        shelfLedge: 'h-2 bg-border',
        shelfFace: 'h-1 bg-muted',
        titleHover: 'group-hover:text-primary',
        shadow: 'shadow-sm',
      }
    case 'oakWood':
    default:
      return {
        bg: 'bg-card border-border text-card-foreground',
        ambient: '',
        shelfLedge: 'h-2 bg-border',
        shelfFace: 'h-1 bg-muted',
        titleHover: 'group-hover:text-primary',
        shadow: 'shadow-sm',
      }
  }
}

export const bookGridColumnsClass = (columns?: BookColumns | null): string => {
  if (columns === '3') return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  if (columns === '5') return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
  if (columns === '6') return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
  return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
}
