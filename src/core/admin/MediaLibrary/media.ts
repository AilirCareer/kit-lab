import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'

export type MediaFilter = 'all' | 'image' | 'pdf' | 'video' | 'audio'
export type MediaViewMode = 'grid' | 'compact' | 'table'

export type MediaDoc = {
  id: number | string
  alt?: string | null
  filename?: string | null
  filesize?: number | null
  mimeType?: string | null
  url?: string | null
  thumbnailURL?: string | null
  folder?: number | { id: number; name: string } | null
  createdAt?: string | null
  updatedAt?: string | null
  width?: number | null
  height?: number | null
  sizes?: {
    thumbnail?: { url?: string | null } | null
  } | null
}

export type FolderItem = {
  id: number
  name: string
  folder?: number | { id: number; name: string } | null
}

export const MEDIA_FILTERS: { id: MediaFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'image', label: 'صور' },
  { id: 'video', label: 'فيديو' },
  { id: 'pdf', label: 'PDF' },
  { id: 'audio', label: 'صوت' },
]

export const isMediaFilter = (value: unknown): value is MediaFilter => {
  return MEDIA_FILTERS.some((filter) => filter.id === value)
}

export const isImageMime = (mimeType?: string | null): boolean => {
  return Boolean(mimeType?.startsWith('image/'))
}

export const mediaKind = (mimeType?: string | null): Exclude<MediaFilter, 'all'> | 'file' => {
  if (!mimeType) return 'file'
  if (mimeType.startsWith('image/')) return 'image'
  if (mimeType.startsWith('video/')) return 'video'
  if (mimeType.startsWith('audio/')) return 'audio'
  if (mimeType.includes('pdf')) return 'pdf'
  return 'file'
}

export const mediaOriginalUrl = (doc: MediaDoc | null | undefined): string => {
  if (!doc) return ''

  const raw =
    doc.url ||
    (doc.filename ? `/api/media/file/${doc.filename}` : '') ||
    doc.thumbnailURL ||
    doc.sizes?.thumbnail?.url

  return getMediaUrl(raw)
}

export const mediaThumbUrl = (doc: MediaDoc | null | undefined): string => {
  if (!doc) return ''

  const raw =
    doc.url ||
    (doc.filename ? `/api/media/file/${doc.filename}` : '') ||
    doc.thumbnailURL ||
    doc.sizes?.thumbnail?.url

  return getMediaUrl(raw, null, mediaImagePresets.thumb)
}

export const mediaLabel = (doc: MediaDoc): string => {
  return doc.alt?.trim() || doc.filename?.trim() || 'ملف'
}

export const acceptForFilter = (filter: MediaFilter): string | undefined => {
  if (filter === 'image') return 'image/*'
  if (filter === 'video') return 'video/*'
  if (filter === 'audio') return 'audio/*'
  if (filter === 'pdf') return 'application/pdf,.pdf,.epub'
  return undefined
}

export const emptyLabel = (filter: MediaFilter): string => {
  if (filter === 'image') return 'لا توجد صور'
  if (filter === 'video') return 'لا توجد فيديوهات'
  if (filter === 'pdf') return 'لا توجد ملفات PDF'
  if (filter === 'audio') return 'لا توجد ملفات صوت'
  return 'لا توجد ملفات'
}

export const extractDocFolderId = (folder?: number | { id: number; name: string } | null): number | null => {
  if (folder == null) return null
  if (typeof folder === 'number') return folder
  if (typeof folder === 'object' && typeof folder.id === 'number') return folder.id
  return null
}

export const formatArabicDate = (dateString?: string | null): string => {
  if (!dateString) return '—'
  try {
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return '—'
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d)
  } catch {
    return '—'
  }
}
