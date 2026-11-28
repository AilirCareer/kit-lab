'use client'

import React, { useEffect, useState } from 'react'
import { useListQuery } from '@payloadcms/ui'
import { CheckCircle2, Clock, Layers, MessageSquare } from 'lucide-react'
import './index.scss'

export interface TweetStats {
  all: number
  published: number
  draft: number
}

export type TweetFilterType = 'all' | 'published' | 'draft'

interface FilterCardDef {
  id: TweetFilterType
  label: string
  Icon: React.ComponentType<{ className?: string; size?: number }>
  countKey: keyof TweetStats
  accentClass: string
}

const CARDS: FilterCardDef[] = [
  {
    id: 'all',
    label: 'جميع التدوينات',
    Icon: MessageSquare,
    countKey: 'all',
    accentClass: 'all',
  },
  {
    id: 'published',
    label: 'التدوينات المنشورة',
    Icon: CheckCircle2,
    countKey: 'published',
    accentClass: 'published',
  },
  {
    id: 'draft',
    label: 'المسودات قيد المراجعة',
    Icon: Clock,
    countKey: 'draft',
    accentClass: 'draft',
  },
]

const getActiveFilter = (where: any): TweetFilterType => {
  if (!where) return 'all'

  if (where._status?.equals) {
    const val = String(where._status.equals).toLowerCase()
    if (val === 'published') return 'published'
    if (val === 'draft') return 'draft'
  }

  if (Array.isArray(where.and)) {
    for (const cond of where.and) {
      if (cond?._status?.equals) {
        const val = String(cond._status.equals).toLowerCase()
        if (val === 'published') return 'published'
        if (val === 'draft') return 'draft'
      }
    }
  }

  return 'all'
}

export const TweetStatsFilter: React.FC = () => {
  const { query, refineListData } = useListQuery()
  const [stats, setStats] = useState<TweetStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    fetch('/api/tweets/stats')
      .then((res) => (res.ok ? res.json() : null))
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
  }, [])

  const currentWhere = (query?.where || {}) as Record<string, any>
  const activeType = getActiveFilter(currentWhere)

  const handleSelectFilter = (type: TweetFilterType) => {
    const newWhere: Record<string, any> = { ...currentWhere }
    delete newWhere._status

    if (Array.isArray(newWhere.and)) {
      newWhere.and = newWhere.and.filter((cond: any) => !cond?._status)
      if (newWhere.and.length === 0) delete newWhere.and
    }

    if (type !== 'all') {
      newWhere._status = { equals: type }
    }

    refineListData({
      where: Object.keys(newWhere).length > 0 ? newWhere : undefined,
      page: 1,
    })
  }

  return (
    <div className="tweet-stats-filter">
      <div className="tweet-stats-filter__grid">
        {CARDS.map(({ id, label, Icon, countKey, accentClass }) => {
          const isActive = activeType === id
          const count = stats ? stats[countKey] : null

          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectFilter(id)}
              className={`tweet-stats-filter__card tweet-stats-filter__card--${accentClass} ${
                isActive ? 'tweet-stats-filter__card--active' : ''
              }`}
            >
              <div
                className={`tweet-stats-filter__icon-wrap tweet-stats-filter__icon-wrap--${accentClass}`}
              >
                <Icon size={18} />
              </div>
              <div className="tweet-stats-filter__body">
                <span className="tweet-stats-filter__label">{label}</span>
                <span className="tweet-stats-filter__count">
                  {loading ? '—' : count?.toLocaleString('ar-EG') || '0'}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default TweetStatsFilter
