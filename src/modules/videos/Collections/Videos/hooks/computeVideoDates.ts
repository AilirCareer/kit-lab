import type { CollectionBeforeChangeHook } from 'payload'
import { gregorianToHijri, parseHijriFromArabicText } from '../../../../arabic-editorial/lib/hijriDate'

export const computeVideoDates: CollectionBeforeChangeHook = async ({ data }) => {
  if (!data) return data

  // 1. If publishedAt is missing and status is published, default to now
  if (data._status === 'published' && !data.publishedAt) {
    data.publishedAt = new Date().toISOString()
  }

  // 2. Handle Hijri date auto-computation
  const currentHijri = data.hijriDate || {}
  const hasFormatted = Boolean(currentHijri.formatted && currentHijri.formatted.trim())
  const hasParts = Boolean(currentHijri.day || currentHijri.month || currentHijri.year)

  // If already manually entered, ensure formatted string exists
  if (hasParts && !hasFormatted) {
    const day = currentHijri.day ? `${currentHijri.day} ` : ''
    const month = currentHijri.month ? `${currentHijri.month} ` : ''
    const year = currentHijri.year ? `${currentHijri.year} هـ` : ''
    data.hijriDate = {
      ...currentHijri,
      formatted: `${day}${month}${year}`.trim(),
    }
    return data
  }

  // If not manually entered, try to extract from title
  if (!hasFormatted && !hasParts && data.title) {
    const parsedFromTitle = parseHijriFromArabicText(data.title)
    if (parsedFromTitle && (parsedFromTitle.day || parsedFromTitle.month || parsedFromTitle.year)) {
      data.hijriDate = {
        day: parsedFromTitle.day,
        month: parsedFromTitle.month,
        year: parsedFromTitle.year,
        formatted: parsedFromTitle.formatted,
      }
      return data
    }
  }

  // If still not entered, calculate from Gregorian publishedAt
  if (!hasFormatted && !hasParts && data.publishedAt) {
    const converted = gregorianToHijri(data.publishedAt)
    if (converted.year) {
      data.hijriDate = {
        day: converted.day,
        month: converted.month,
        year: converted.year,
        formatted: converted.formatted,
      }
    }
  }

  return data
}

