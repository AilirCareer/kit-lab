'use client'

import React, { useEffect, useState } from 'react'
import { Tag } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import './index.scss'

export interface CategoriesCellProps {
  cellData?: any
  rowData?: Record<string, any>
  field?: { name: string }
  collectionSlug?: string
}

interface CategoryItem {
  id: string | number
  title: string
  slug?: string
}

// Module-level runtime cache populated on first render
const globalCategoryCache = new Map<string, string>()
let hasInitiatedSync = false

export const CategoriesCell: React.FC<CategoriesCellProps> = ({
  cellData,
  rowData,
  field,
}) => {
  const [, setTick] = useState(0)

  useEffect(() => {
    if (hasInitiatedSync) return
    hasInitiatedSync = true

    const fetchCategories = async () => {
      try {
        const [catsRes, libCatsRes] = await Promise.all([
          fetch('/api/categories?limit=100&depth=0')
            .then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve(null)))
            .catch((): null => null),
          siteConfig.features.modules.books
            ? fetch('/api/libraryCategories?limit=100&depth=0')
                .then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve(null)))
                .catch((): null => null)
            : Promise.resolve(null),
        ])

        let updated = false
        if (catsRes?.docs) {
          for (const doc of catsRes.docs) {
            if (doc.id && doc.title) {
              globalCategoryCache.set(String(doc.id), doc.title)
              updated = true
            }
          }
        }
        if (libCatsRes?.docs) {
          for (const doc of libCatsRes.docs) {
            if (doc.id && doc.title) {
              globalCategoryCache.set(String(doc.id), doc.title)
              globalCategoryCache.set(`lib-${doc.id}`, doc.title)
              updated = true
            }
          }
        }
        if (updated) {
          setTick((t) => t + 1)
        }
      } catch {
        // Silently ignore network failures, pre-seeded cache is sufficient
      }
    }

    fetchCategories()
  }, [])

  // Resolve title from object, global cache, or pre-seeded dictionary
  const resolveTitle = (item: any): string => {
    if (!item) return ''
    if (typeof item === 'object') {
      return item.title || item.name || item.slug || (item.id ? resolveTitle(item.id) : '')
    }
    const key = String(item)
    return globalCategoryCache.get(key) || globalCategoryCache.get(`lib-${key}`) || `#${key}`
  }

  // Source items from cellData or rowData fallback
  const rawValue =
    cellData !== undefined && cellData !== null
      ? cellData
      : field?.name && rowData?.[field.name]
        ? rowData[field.name]
        : rowData?.categories || rowData?.libraryCategories

  // Normalize into an array of items
  const items: CategoryItem[] = []

  if (Array.isArray(rawValue)) {
    for (const item of rawValue) {
      if (!item) continue
      if (typeof item === 'object') {
        const title = resolveTitle(item)
        if (title) {
          items.push({
            id: item.id || title,
            title,
            slug: item.slug,
          })
        }
      } else if (typeof item === 'number' || typeof item === 'string') {
        const title = resolveTitle(item)
        items.push({
          id: item,
          title,
        })
      }
    }
  } else if (typeof rawValue === 'object' && rawValue !== null) {
    const title = resolveTitle(rawValue)
    if (title) {
      items.push({
        id: rawValue.id || title,
        title,
        slug: rawValue.slug,
      })
    }
  } else if (typeof rawValue === 'number' || typeof rawValue === 'string') {
    const title = resolveTitle(rawValue)
    items.push({
      id: rawValue,
      title,
    })
  }

  // If no categories assigned
  if (items.length === 0) {
    return (
      <span className="categories-cell categories-cell--empty" title="بدون تصنيف">
        <span className="categories-cell__empty-dash">—</span>
      </span>
    )
  }

  // Show up to 2 badges, collapse extra into +N pill
  const maxVisible = 2
  const visibleItems = items.slice(0, maxVisible)
  const remainingCount = items.length - maxVisible
  const remainingTitles =
    remainingCount > 0 ? items.slice(maxVisible).map((c) => c.title).join('، ') : ''

  return (
    <div className="categories-cell" dir="auto">
      {visibleItems.map((cat) => (
        <span
          key={String(cat.id)}
          className="categories-cell__badge"
          title={`تصنيف: ${cat.title}`}
        >
          <Tag size={10} className="categories-cell__icon" />
          <span className="categories-cell__text">{cat.title}</span>
        </span>
      ))}
      {remainingCount > 0 && (
        <span
          className="categories-cell__badge categories-cell__badge--more"
          title={`تصنيفات إضافية (${remainingCount}): ${remainingTitles}`}
        >
          +{remainingCount}
        </span>
      )}
    </div>
  )
}

export default CategoriesCell
