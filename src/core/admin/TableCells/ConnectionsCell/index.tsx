'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookOpen, FileText, Film, Headphones, Images, Link2 } from 'lucide-react'
import './index.scss'

type LinkableCollection = 'posts' | 'videos' | 'audio' | 'galleries' | 'books'

export interface BundleSummary {
  posts: number
  videos: number
  audio: number
  galleries: number
  books: number
}

export interface ConnectionsCellProps {
  cellData?: unknown
  rowData?: Record<string, any>
  field?: { name?: string }
  collectionSlug?: string
}

const FORMAT_ITEMS: Array<{
  key: LinkableCollection
  label: string
  Icon: React.FC<{ size?: number }>
}> = [
  { key: 'posts', label: 'مقالات', Icon: FileText },
  { key: 'videos', label: 'فيديوهات', Icon: Film },
  { key: 'audio', label: 'صوتيات', Icon: Headphones },
  { key: 'galleries', label: 'تغطيات مصورة', Icon: Images },
  { key: 'books', label: 'كتب', Icon: BookOpen },
]

const bundleCache = new Map<string, BundleSummary | null>()
const listeners = new Set<() => void>()
const pendingIds = new Set<string>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

const notify = () => {
  listeners.forEach((fn) => fn())
}

const scheduleFlush = () => {
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    flushTimer = null
    const ids = [...pendingIds].filter((id) => !bundleCache.has(id))
    pendingIds.clear()
    if (ids.length === 0) return

    const params = new URLSearchParams()
    params.set('bundleIds', ids.join(','))

    fetch(`/api/content-links/batch-summary?${params.toString()}`, {
      credentials: 'include',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { bundles?: Record<string, BundleSummary> } | null) => {
        const map = data?.bundles || {}
        for (const id of ids) {
          bundleCache.set(id, map[id] || null)
        }
        notify()
      })
      .catch(() => {
        for (const id of ids) bundleCache.set(id, null)
        notify()
      })
  }, 30)
}

const requestBundle = (id: string) => {
  if (bundleCache.has(id) || pendingIds.has(id)) return
  pendingIds.add(id)
  scheduleFlush()
}

const extractBundleId = (val: unknown): string | null => {
  if (typeof val === 'number' && Number.isFinite(val)) return String(val)
  if (typeof val === 'string' && val.trim()) return val.trim()
  if (val && typeof val === 'object' && 'id' in val && (val as any).id != null) {
    return String((val as any).id)
  }
  return null
}

export const ConnectionsCell: React.FC<ConnectionsCellProps> = ({
  cellData,
  rowData,
  field,
  collectionSlug,
}) => {
  const [, setTick] = useState(0)

  const isBundleList =
    collectionSlug === 'content-bundles' || field?.name === 'bundleSummary'

  const bundleId = isBundleList
    ? extractBundleId(rowData?.id)
    : extractBundleId(cellData ?? rowData?.contentBundle)

  useEffect(() => {
    const onUpdate = () => setTick((t) => t + 1)
    listeners.add(onUpdate)
    if (bundleId) requestBundle(bundleId)
    return () => {
      listeners.delete(onUpdate)
    }
  }, [bundleId])

  if (!bundleId) {
    return <span className="connections-cell__empty">—</span>
  }

  const cached = bundleCache.get(bundleId)
  if (cached === undefined) {
    return <span className="connections-cell__loading">•••</span>
  }

  if (!cached) {
    return <span className="connections-cell__empty">—</span>
  }

  const visibleItems = FORMAT_ITEMS.map(({ key, label, Icon }) => {
    const rawCount = cached[key] || 0
    const count = !isBundleList && collectionSlug === key ? Math.max(0, rawCount - 1) : rawCount
    return { key, label, Icon, count }
  }).filter((item) => item.count > 0)

  const tooltip = visibleItems.length
    ? `مرتبط بـ: ${visibleItems.map((i) => `${i.label} (${i.count})`).join('، ')}`
    : 'ضمن ملف مرتبط'

  return (
    <Link
      href={`/admin/collections/content-bundles/${bundleId}`}
      className="connections-cell"
      title={tooltip}
      onClick={(e) => e.stopPropagation()}
    >
      {visibleItems.length > 0 ? (
        visibleItems.map(({ key, label, Icon, count }) => (
          <span key={key} className="connections-cell__pill" title={`${label}: ${count}`}>
            <Icon size={12} />
            <span>{count}</span>
          </span>
        ))
      ) : (
        <span className="connections-cell__pill">
          <Link2 size={12} />
          <span>مرتبط</span>
        </span>
      )}
    </Link>
  )
}

export default ConnectionsCell
