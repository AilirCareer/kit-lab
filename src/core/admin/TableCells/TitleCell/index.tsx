'use client'

import React from 'react'
import Link from 'next/link'
import './index.scss'

export interface TitleCellProps {
  cellData?: string
  rowData?: Record<string, any>
  collectionSlug?: string
  linkURL?: string
}

export const TitleCell: React.FC<TitleCellProps> = ({
  cellData,
  rowData,
  collectionSlug,
  linkURL,
}) => {
  const title = cellData || 'بدون عنوان'
  const id = rowData?.id
  const slug = collectionSlug || 'posts'

  if (!id && !linkURL) {
    return <span className="title-cell-text">{title}</span>
  }

  const href = linkURL || `/admin/collections/${slug}/${id}`

  return (
    <Link href={href} className="title-cell-link" title={`فتح وتعديل: ${title}`}>
      {title}
    </Link>
  )
}

export default TitleCell
