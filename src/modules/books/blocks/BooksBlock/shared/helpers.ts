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
        bg: 'bg-stone-950 border-amber-950/50 text-amber-50',
        ambient:
          'bg-[radial-gradient(ellipse_at_top,_rgba(120,80,40,0.25),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(0,0,0,0.45),_transparent_60%)]',
        shelfLedge:
          'h-3 bg-gradient-to-b from-amber-800 via-amber-950 to-stone-950 border-t border-amber-700/40 shadow-[0_12px_24px_rgba(0,0,0,0.65)]',
        shelfFace:
          'h-2 bg-gradient-to-r from-amber-950 via-amber-900 to-amber-950 border-b border-black/40',
        titleHover: 'group-hover:text-amber-200',
        shadow: 'shadow-2xl shadow-black/80',
      }
    case 'glassmorphic':
      return {
        bg: 'bg-zinc-950/85 backdrop-blur-xl border-white/10 text-white',
        ambient:
          'bg-[radial-gradient(ellipse_at_30%_0%,_rgba(255,255,255,0.08),_transparent_50%),radial-gradient(ellipse_at_70%_100%,_rgba(180,160,120,0.08),_transparent_55%)]',
        shelfLedge:
          'h-3 bg-white/10 backdrop-blur-xl border-t border-white/25 shadow-[0_10px_30px_rgba(0,0,0,0.45)]',
        shelfFace: 'h-1.5 bg-white/5 border-b border-white/10',
        titleHover: 'group-hover:text-white',
        shadow: 'shadow-xl shadow-black/50',
      }
    case 'minimalSlate':
      return {
        bg: 'bg-zinc-900 border-zinc-800 text-zinc-100',
        ambient:
          'bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.04),_transparent_50%)]',
        shelfLedge:
          'h-3 bg-gradient-to-b from-zinc-700 via-zinc-800 to-zinc-950 border-t border-zinc-600/50 shadow-[0_10px_22px_rgba(0,0,0,0.55)]',
        shelfFace: 'h-1.5 bg-zinc-800 border-b border-zinc-950',
        titleHover: 'group-hover:text-zinc-50',
        shadow: 'shadow-lg shadow-black/60',
      }
    case 'oakWood':
    default:
      return {
        bg: 'bg-[#2a1a0e] border-amber-900/50 text-amber-50',
        ambient:
          'bg-[radial-gradient(ellipse_at_top,_rgba(180,120,50,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom,_rgba(40,20,8,0.5),_transparent_60%)]',
        shelfLedge:
          'h-3.5 bg-gradient-to-b from-amber-600 via-amber-800 to-amber-950 border-t border-amber-400/35 shadow-[0_14px_28px_rgba(0,0,0,0.7)]',
        shelfFace:
          'h-2 bg-gradient-to-r from-amber-900 via-amber-700 to-amber-900 border-b border-amber-950/80',
        titleHover: 'group-hover:text-amber-200',
        shadow: 'shadow-2xl shadow-black/70',
      }
  }
}

export const bookGridColumnsClass = (columns?: BookColumns | null): string => {
  if (columns === '3') return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  if (columns === '5') return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
  if (columns === '6') return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
  return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
}
