'use client'

import React from 'react'
import { Calendar } from 'lucide-react'
import './index.scss'

export interface DateCellProps {
  cellData?: string | Date | null
  rowData?: Record<string, any>
  field?: { name: string }
}

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

function formatArabicDate(dateStr: string | Date): { formattedDate: string; formattedTime: string; relativeTime: string } {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) {
    return { formattedDate: String(dateStr), formattedTime: '', relativeTime: '' }
  }

  const day = d.getDate()
  const month = ARABIC_MONTHS[d.getMonth()]
  const year = d.getFullYear()
  const formattedDate = `${day} ${month} ${year}`

  let hours = d.getHours()
  const minutes = d.getMinutes().toString().padStart(2, '0')
  const ampm = hours >= 12 ? 'م' : 'ص'
  hours = hours % 12 || 12
  const formattedTime = `${hours}:${minutes} ${ampm}`

  // Calculate relative time
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000)
  let relativeTime = ''

  if (diffSec < 60) {
    relativeTime = 'الآن'
  } else if (diffSec < 3600) {
    const mins = Math.floor(diffSec / 60)
    relativeTime = `منذ ${mins} دقيقة`
  } else if (diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600)
    relativeTime = `منذ ${hrs} ساعة`
  } else if (diffSec < 2592000) {
    const days = Math.floor(diffSec / 86400)
    relativeTime = `منذ ${days} يوم`
  } else if (diffSec < 31536000) {
    const months = Math.floor(diffSec / 2592000)
    relativeTime = `منذ ${months} شهر`
  } else {
    const years = Math.floor(diffSec / 31536000)
    relativeTime = `منذ ${years} سنة`
  }

  return { formattedDate, formattedTime, relativeTime }
}

export const DateCell: React.FC<DateCellProps> = ({ cellData, rowData, field }) => {
  const rawDate =
    cellData !== undefined && cellData !== null
      ? cellData
      : field?.name && rowData?.[field.name]
        ? rowData[field.name]
        : null

  if (!rawDate) {
    return (
      <span className="date-cell date-cell--empty" title="لم يتم تحديد تاريخ">
        <span className="date-cell__empty-dash">—</span>
      </span>
    )
  }

  const { formattedDate, formattedTime, relativeTime } = formatArabicDate(rawDate)
  const fullTooltip = `${formattedDate} الساعة ${formattedTime} (${relativeTime})`

  return (
    <div className="date-cell" title={fullTooltip}>
      <div className="date-cell__main">
        <Calendar size={12} className="date-cell__icon" />
        <span className="date-cell__date">{formattedDate}</span>
      </div>
      {formattedTime && (
        <span className="date-cell__time">{formattedTime}</span>
      )}
    </div>
  )
}

export default DateCell
