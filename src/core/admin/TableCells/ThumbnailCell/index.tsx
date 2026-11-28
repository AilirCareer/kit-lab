'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Image as ImageIcon } from 'lucide-react'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import './index.scss'

export interface ThumbnailCellProps {
  cellData?: unknown
  rowData?: Record<string, unknown>
  field?: { name: string }
  collectionSlug?: string
  linkURL?: string
}

type MediaDoc = {
  id?: string | number
  url?: string | null
  thumbnailURL?: string | null
  filename?: string | null
  alt?: string | null
  sizes?: Record<string, { url?: string | null } | null> | null
}

const mediaCache = new Map<string, MediaDoc | null>()
const listeners = new Set<() => void>()
const pendingIds = new Set<string>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

const notify = () => {
  listeners.forEach((listener) => listener())
}

const scheduleFlush = () => {
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    flushTimer = null
    const ids = [...pendingIds].filter((id) => !mediaCache.has(id))
    pendingIds.clear()
    if (ids.length === 0) return

    const params = new URLSearchParams()
    params.set('depth', '0')
    params.set('limit', String(ids.length))
    ids.forEach((id, index) => {
      params.append(`where[id][in][${index}]`, id)
    })

    fetch(`/api/media?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { docs?: MediaDoc[] } | null) => {
        const found = new Set<string>()
        for (const doc of data?.docs || []) {
          if (doc?.id == null) continue
          const key = String(doc.id)
          mediaCache.set(key, doc)
          found.add(key)
        }
        for (const id of ids) {
          if (!found.has(id)) mediaCache.set(id, null)
        }
        notify()
      })
      .catch(() => {
        for (const id of ids) mediaCache.set(id, null)
        notify()
      })
  }, 30)
}

const requestMedia = (id: string) => {
  if (mediaCache.has(id) || pendingIds.has(id)) return
  pendingIds.add(id)
  scheduleFlush()
}

const isAbsoluteUrl = (url: string) => url.startsWith('http://') || url.startsWith('https://')

const isPopulatedMedia = (value: unknown): value is MediaDoc => {
  if (!value || typeof value !== 'object') return false
  const media = value as MediaDoc
  return Boolean(media.url || media.filename || media.thumbnailURL)
}

const resolveMediaUrl = (media: MediaDoc | null | undefined): string | null => {
  if (!media) return null

  // Prioritize original full resolution file for crisp, high-quality rendering in table cells
  const candidates = [
    media.url,
    media.filename ? `/api/media/file/${media.filename}` : null,
    media.thumbnailURL,
  ]

  if (media.sizes) {
    for (const size of Object.values(media.sizes)) {
      if (size?.url && isAbsoluteUrl(size.url)) candidates.push(size.url)
    }
  }

  for (const candidate of candidates) {
    if (!candidate) continue
    const resolved = getMediaUrl(candidate)
    if (resolved) return resolved
  }

  return null
}

const mediaIdFrom = (value: unknown): string | null => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value && (value as MediaDoc).id != null) {
    return String((value as MediaDoc).id)
  }
  return null
}

export const ThumbnailCell: React.FC<ThumbnailCellProps> = ({
  cellData,
  rowData,
  field,
  collectionSlug,
  linkURL,
}) => {
  const [, setTick] = useState(0)

  const isBook =
    collectionSlug === 'books' ||
    field?.name === 'coverImage' ||
    Boolean(rowData?.libraryCategories) ||
    Boolean(rowData?.bookFile)

  const id = rowData?.id
  const targetCollection = collectionSlug || (isBook ? 'books' : 'posts')
  const href = linkURL || (id ? `/admin/collections/${targetCollection}/${id}` : null)

  const raw =
    cellData ??
    (field?.name ? rowData?.[field.name] : undefined) ??
    rowData?.heroImage ??
    rowData?.coverImage

  const mediaKey = mediaIdFrom(raw)

  useEffect(() => {
    const onUpdate = () => setTick((tick) => tick + 1)
    listeners.add(onUpdate)
    if (mediaKey && !isPopulatedMedia(raw)) requestMedia(mediaKey)
    return () => {
      listeners.delete(onUpdate)
    }
  }, [mediaKey, raw])

  const cached = mediaKey ? mediaCache.get(mediaKey) : undefined
  const isLoading = Boolean(mediaKey && !isPopulatedMedia(raw) && cached === undefined)
  const media = isPopulatedMedia(raw) ? raw : cached || null

  const imageUrl = resolveMediaUrl(media)
  const alt = media?.alt || (typeof rowData?.title === 'string' ? rowData.title : '')
  const shapeClass = isBook ? 'table-thumbnail-cell--portrait' : 'table-thumbnail-cell--landscape'
  const title = typeof rowData?.title === 'string' ? rowData.title : ''

  const content = isLoading ? (
    <div className={`table-thumbnail-cell table-thumbnail-cell--loading ${shapeClass}`} />
  ) : imageUrl ? (
    <div className={`table-thumbnail-cell ${shapeClass}`} title={title || alt}>
      <img
        src={imageUrl}
        alt={alt}
        className="table-thumbnail-cell__img"
        loading="lazy"
        onError={(e) => {
          const target = e.currentTarget
          target.style.display = 'none'
          const fallback = target.parentElement?.querySelector('.table-thumbnail-cell__fallback')
          if (fallback) (fallback as HTMLElement).style.display = 'flex'
        }}
      />
      <div className="table-thumbnail-cell__fallback" style={{ display: 'none' }}>
        {isBook ? <BookOpen size={22} /> : <ImageIcon size={22} />}
      </div>
    </div>
  ) : (
    <div
      className={`table-thumbnail-cell ${shapeClass}`}
      title={isBook ? 'لا يوجد غلاف مخصص' : 'لا توجد صورة بارزة'}
    >
      <div className="table-thumbnail-cell__fallback">
        {isBook ? <BookOpen size={22} /> : <ImageIcon size={22} />}
      </div>
    </div>
  )

  if (href) {
    return (
      <Link
        href={href}
        style={{ display: 'inline-block', lineHeight: 0, textDecoration: 'none' }}
        title={`فتح وتعديل: ${title || 'المستند'}`}
      >
        {content}
      </Link>
    )
  }

  return content
}

export default ThumbnailCell
