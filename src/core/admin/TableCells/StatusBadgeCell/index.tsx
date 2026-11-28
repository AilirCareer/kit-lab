'use client'

import React from 'react'
import { CheckCircle2, Clock, RefreshCw } from 'lucide-react'
import './index.scss'

export interface StatusBadgeCellProps {
  cellData?: string
  rowData?: Record<string, any>
}

export const StatusBadgeCell: React.FC<StatusBadgeCellProps> = ({ cellData, rowData }) => {
  const status = (cellData || rowData?._displayStatus || rowData?._status || 'draft').toLowerCase()

  if (status === 'published') {
    return (
      <span className="status-badge-cell status-badge-cell--published" title="مقال منشور في الموقع">
        <span className="status-badge-cell__dot" />
        <CheckCircle2 size={13} className="status-badge-cell__icon" />
        <span className="status-badge-cell__label">منشور</span>
      </span>
    )
  }

  if (status === 'changed') {
    return (
      <span
        className="status-badge-cell status-badge-cell--changed"
        title="منشور سابقاً مع وجود مسودة أحدث قيد المراجعة"
      >
        <span className="status-badge-cell__dot" />
        <RefreshCw size={13} className="status-badge-cell__icon" />
        <span className="status-badge-cell__label">مسودة معدّلة</span>
      </span>
    )
  }

  // Default to draft
  return (
    <span className="status-badge-cell status-badge-cell--draft" title="مسودة غير منشورة">
      <span className="status-badge-cell__dot" />
      <Clock size={13} className="status-badge-cell__icon" />
      <span className="status-badge-cell__label">مسودة</span>
    </span>
  )
}

export default StatusBadgeCell
