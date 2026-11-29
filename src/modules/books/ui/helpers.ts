import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import type { Book, Media } from '@/payload-types'
import {
  getBookCategories,
  getBookCoverImage,
  getBookPdfFile,
  getBookPdfUrl,
} from '@/modules/books/blocks/BooksBlock/shared/helpers'

export type BookPageImage = {
  id?: string | null
  image: Media
}

export const getBookPageImages = (book: Book): BookPageImage[] => {
  if (!book.images || !Array.isArray(book.images)) return []

  const pages: BookPageImage[] = []

  for (const item of book.images) {
    if (!item?.image || typeof item.image !== 'object') continue
    pages.push({
      id: item.id,
      image: item.image as Media,
    })
  }

  return pages
}

export const getBookReaderMode = (book: Book): 'images' | 'pdf' | 'none' => {
  if (getBookPageImages(book).length > 0) return 'images'

  const hasFile =
    book.bookFile && typeof book.bookFile === 'object' && Boolean((book.bookFile as Media).url)
  if (hasFile) return 'pdf'

  return 'none'
}

export const formatBookFileSize = (bytes?: number | null): string | null => {
  if (!bytes || typeof bytes !== 'number' || bytes <= 0) return null
  if (bytes < 1024 * 1024) {
    const val = (bytes / 1024).toFixed(1)
    return tLabel(`${val} KB`, `${val} ك.ب`)
  }
  const val = (bytes / (1024 * 1024)).toFixed(1)
  return tLabel(`${val} MB`, `${val} م.ب`)
}

export const getBookFileSize = (book: Book): string | null => {
  const pdfMedia = getBookPdfFile(book)
  if (pdfMedia?.filesize) {
    return formatBookFileSize(pdfMedia.filesize)
  }
  return null
}

export const formatBookDate = (dateString?: string | null): string => {
  if (!dateString) return ''
  try {
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return ''
    const locale = siteConfig.locale.defaultLanguage === 'ar' ? 'ar-BH' : 'en-US'
    return d.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  } catch {
    return ''
  }
}

export const getBookModeLabel = (mode: 'images' | 'pdf' | 'none'): string => {
  switch (mode) {
    case 'pdf':
      return tLabel('PDF Document', 'نسخة PDF إلكترونية')
    case 'images':
      return tLabel('Scanned Pages', 'ألبوم صفحات مصورة')
    default:
      return tLabel('Print Edition', 'إصدار مطبوع')
  }
}

export { getBookCategories, getBookCoverImage, getBookPdfFile, getBookPdfUrl }
