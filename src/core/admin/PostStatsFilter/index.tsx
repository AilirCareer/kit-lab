'use client'

import React, { useEffect, useState } from 'react'
import { useListQuery } from '@payloadcms/ui'
import { CheckCircle2, Clock, Layers, Link2 } from 'lucide-react'
import './index.scss'

export interface PostStats {
  all: number
  published: number
  draft: number
  linked?: number
}

export type PostFilterType = 'all' | 'published' | 'draft' | 'linked'

interface FilterCardDef {
  id: PostFilterType
  label: string
  Icon: React.ComponentType<{ className?: string; size?: number }>
  countKey: keyof PostStats
  accentClass: string
}

const CARDS: FilterCardDef[] = [
  {
    id: 'all',
    label: 'جميع المقالات',
    Icon: Layers,
    countKey: 'all',
    accentClass: 'all',
  },
  {
    id: 'published',
    label: 'المقالات المنشورة',
    Icon: CheckCircle2,
    countKey: 'published',
    accentClass: 'published',
  },
  {
    id: 'draft',
    label: 'المسودات قيد التحرير',
    Icon: Clock,
    countKey: 'draft',
    accentClass: 'draft',
  },
  {
    id: 'linked',
    label: 'مرتبطة بملف',
    Icon: Link2,
    countKey: 'linked',
    accentClass: 'linked',
  },
]

const getActiveFilter = (where: any): PostFilterType => {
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

export const PostStatsFilter: React.FC = () => {
  const { query, refineListData } = useListQuery()
  const [stats, setStats] = useState<PostStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    fetch('/api/posts/stats')
      .then((res): Promise<PostStats | null> =>
        res.ok ? (res.json() as Promise<PostStats>) : Promise.resolve(null),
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
  }, [])

  const currentWhere = (query?.where || {}) as Record<string, any>
  const activeType = getActiveFilter(currentWhere)

  const handleSelectFilter = (type: PostFilterType) => {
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
      newWhere._status = {
        equals: type,
      }
    } else if (type === 'linked') {
      newWhere.contentBundle = {
        exists: true,
      }
    }

    void refineListData({
      page: 1,
      where: newWhere,
    })
  }

  return (
    <div className="post-stats-filter">
      <div className="post-stats-filter__grid">
        {CARDS.map(({ id, label, Icon, countKey, accentClass }) => {
          const isActive = activeType === id
          const count = stats ? stats[countKey] ?? 0 : 0

          return (
            <button
              key={id}
              type="button"
              className={`post-stats-filter__card post-stats-filter__card--${accentClass} ${
                isActive ? 'post-stats-filter__card--active' : ''
              }`}
              onClick={() => handleSelectFilter(id)}
              aria-pressed={isActive}
            >
              <div
                className={`post-stats-filter__icon-wrap post-stats-filter__icon-wrap--${accentClass}`}
              >
                <Icon size={20} className="post-stats-filter__icon" />
              </div>
              <div className="post-stats-filter__meta">
                <span className="post-stats-filter__label">{label}</span>
                <span className="post-stats-filter__count">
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

export default PostStatsFilter
