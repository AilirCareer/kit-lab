'use client'

import React, { useEffect, useState } from 'react'
import { useListQuery } from '@payloadcms/ui'
import { CheckCircle2, Clock, Headphones, Images, Link2 } from 'lucide-react'
import './index.scss'

export interface ContentStats {
  all: number
  published: number
  draft: number
  linked: number
}

export type ContentFilterType = 'all' | 'published' | 'draft' | 'linked'

interface ContentStatsFilterProps {
  collectionSlug: 'audio' | 'galleries'
  allLabel: string
  publishedLabel: string
  draftLabel: string
  linkedLabel: string
}

const getActiveFilter = (where: any): ContentFilterType => {
  if (!where) return 'all'

  if (where.contentBundle?.exists === true) return 'linked'
  if (where._status?.equals) {
    const val = String(where._status.equals).toLowerCase()
    if (val === 'published') return 'published'
    if (val === 'draft') return 'draft'
  }

  if (Array.isArray(where.and)) {
    for (const cond of where.and) {
      if (cond?.contentBundle?.exists === true) return 'linked'
      if (cond?._status?.equals) {
        const val = String(cond._status.equals).toLowerCase()
        if (val === 'published') return 'published'
        if (val === 'draft') return 'draft'
      }
    }
  }

  return 'all'
}

export const ContentStatsFilter: React.FC<ContentStatsFilterProps> = ({
  collectionSlug,
  allLabel,
  publishedLabel,
  draftLabel,
  linkedLabel,
}) => {
  const { query, refineListData } = useListQuery()
  const [stats, setStats] = useState<ContentStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    fetch(`/api/${collectionSlug}/stats`, { credentials: 'include' })
      .then((res): Promise<ContentStats | null> =>
        res.ok ? (res.json() as Promise<ContentStats>) : Promise.resolve(null),
      )
      .then((data) => {
        if (isMounted && data) {
          setStats(data)
          setLoading(false)
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [collectionSlug])

  const currentWhere = (query?.where || {}) as Record<string, any>
  const activeType = getActiveFilter(currentWhere)

  const AllIcon = collectionSlug === 'audio' ? Headphones : Images

  const cards: Array<{
    id: ContentFilterType
    label: string
    Icon: React.ComponentType<{ className?: string; size?: number }>
    countKey: keyof ContentStats
    accentClass: string
  }> = [
    { id: 'all', label: allLabel, Icon: AllIcon, countKey: 'all', accentClass: 'all' },
    {
      id: 'published',
      label: publishedLabel,
      Icon: CheckCircle2,
      countKey: 'published',
      accentClass: 'published',
    },
    { id: 'draft', label: draftLabel, Icon: Clock, countKey: 'draft', accentClass: 'draft' },
    { id: 'linked', label: linkedLabel, Icon: Link2, countKey: 'linked', accentClass: 'linked' },
  ]

  const handleSelectFilter = (type: ContentFilterType) => {
    const newWhere: Record<string, any> = { ...currentWhere }

    delete newWhere._status
    delete newWhere.contentBundle
    if (Array.isArray(newWhere.and)) {
      newWhere.and = newWhere.and.filter((cond: any) => !cond?._status && !cond?.contentBundle)
      if (newWhere.and.length === 0) {
        delete newWhere.and
      }
    }

    if (type === 'published' || type === 'draft') {
      newWhere._status = { equals: type }
    } else if (type === 'linked') {
      newWhere.contentBundle = { exists: true }
    }

    void refineListData({
      page: 1,
      where: newWhere,
    })
  }

  return (
    <div className="content-stats-filter">
      <div className="content-stats-filter__grid">
        {cards.map(({ id, label, Icon, countKey, accentClass }) => {
          const isActive = activeType === id
          const count = stats ? stats[countKey] ?? 0 : 0

          return (
            <button
              key={id}
              type="button"
              className={`content-stats-filter__card content-stats-filter__card--${accentClass} ${
                isActive ? 'content-stats-filter__card--active' : ''
              }`}
              onClick={() => handleSelectFilter(id)}
              aria-pressed={isActive}
            >
              <div
                className={`content-stats-filter__icon-wrap content-stats-filter__icon-wrap--${accentClass}`}
              >
                <Icon size={20} className="content-stats-filter__icon" />
              </div>
              <div className="content-stats-filter__meta">
                <span className="content-stats-filter__label">{label}</span>
                <span className="content-stats-filter__count">
                  {loading ? '—' : count.toLocaleString('en-US')}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ContentStatsFilter
