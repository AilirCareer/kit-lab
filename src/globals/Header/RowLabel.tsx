'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { RowLabelProps, useRowLabel } from '@payloadcms/ui'

import { loadCategories, loadPages, relationTitle } from './adminLookups'

const wrapStyle: React.CSSProperties = {
  display: 'flex',
  minWidth: 0,
  width: '100%',
  alignItems: 'center',
  gap: 10,
}

const indexStyle: React.CSSProperties = {
  display: 'inline-flex',
  width: 22,
  height: 22,
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 999,
  background: 'var(--theme-elevation-100)',
  color: 'var(--theme-elevation-600)',
  fontSize: 11,
  fontWeight: 700,
}

const titleStyle: React.CSSProperties = {
  minWidth: 0,
  flex: 1,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: 14,
  fontWeight: 700,
  color: 'var(--theme-text)',
}

const chipsStyle: React.CSSProperties = {
  display: 'inline-flex',
  flexShrink: 0,
  alignItems: 'center',
  gap: 6,
}

const chipStyle: React.CSSProperties = {
  padding: '3px 8px',
  borderRadius: 999,
  background: 'var(--theme-elevation-100)',
  color: 'var(--theme-elevation-700)',
  fontSize: 11,
  fontWeight: 600,
  whiteSpace: 'nowrap',
}

function useTitleMaps() {
  const [categories, setCategories] = useState<Map<number, string>>(new Map())
  const [pages, setPages] = useState<Map<number, string>>(new Map())

  useEffect(() => {
    let mounted = true
    Promise.all([loadCategories(), loadPages()])
      .then(([categoryDocs, pageDocs]) => {
        if (!mounted) return
        setCategories(new Map(categoryDocs.map((doc) => [doc.id, doc.title])))
        setPages(
          new Map(
            pageDocs
              .filter((doc) => doc.title)
              .map((doc) => [doc.id, doc.title as string]),
          ),
        )
      })
      .catch(() => undefined)
    return () => {
      mounted = false
    }
  }, [])

  return { categories, pages }
}

function resolveItemTitle(
  data: any,
  maps: { categories: Map<number, string>; pages: Map<number, string> },
) {
  if (data?.label) return String(data.label)

  if (data?.type === 'page' || data?.page) {
    return relationTitle(data.page, maps.pages) || 'صفحة'
  }
  if (data?.type === 'custom' || data?.customUrl) {
    return data.customUrl || 'رابط مخصص'
  }
  if (data?.link?.label) return data.link.label
  return relationTitle(data?.category, maps.categories) || 'بدون تصنيف'
}

export const MenuItemRowLabel: React.FC<RowLabelProps> = () => {
  const { data, rowNumber } = useRowLabel<any>()
  const { categories, pages } = useTitleMaps()
  const index = rowNumber !== undefined ? rowNumber + 1 : ''

  const title = useMemo(
    () => resolveItemTitle(data, { categories, pages }),
    [data, categories, pages],
  )

  if (!data) return <span>عنصر {index}</span>

  const typeChip =
    data.type === 'page' ? 'صفحة' : data.type === 'custom' ? 'رابط' : 'تصنيف'

  const manualCount = data.manualSubcategories?.length || 0
  const customCount = data.subItems?.length || 0
  const subCount = manualCount + customCount
  const modeChip = (() => {
    if (data.type !== 'category') return subCount > 0 ? `${subCount} فرعي` : ''
    if (data.subcategoriesMode === 'none') return 'بدون قائمة'
    if (data.subcategoriesMode === 'manual') {
      return subCount > 0 ? `${subCount} فرعي` : 'يدوي'
    }
    return 'فروع تلقائية'
  })()

  return (
    <div style={wrapStyle} title={title}>
      <span style={indexStyle}>{index}</span>
      <span style={titleStyle}>{title}</span>
      <span style={chipsStyle}>
        <span style={chipStyle}>{typeChip}</span>
        {modeChip ? <span style={chipStyle}>{modeChip}</span> : null}
      </span>
    </div>
  )
}

export const SubItemRowLabel: React.FC<RowLabelProps> = () => {
  const { data, rowNumber } = useRowLabel<any>()
  const { categories, pages } = useTitleMaps()
  const index = rowNumber !== undefined ? rowNumber + 1 : ''
  const title = useMemo(
    () => resolveItemTitle(data, { categories, pages }),
    [data, categories, pages],
  )

  if (!data) return <span>عنصر فرعي {index}</span>

  return (
    <div style={{ ...wrapStyle, gap: 8 }} title={title}>
      <span style={indexStyle}>{index}</span>
      <span style={titleStyle}>{title}</span>
    </div>
  )
}

export const RowLabel = MenuItemRowLabel
