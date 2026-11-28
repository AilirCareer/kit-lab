/**
 * Hijri (Islamic) date formatting and conversion utilities.
 * Uses native Intl.DateTimeFormat with islamic-umalqura calendar,
 * with fallbacks and text parser for extracting dates from speech/video titles.
 */

export const HIJRI_MONTHS = [
  { value: 'محرم', label: '1. محرم الحرام' },
  { value: 'صفر', label: '2. صفر الخير' },
  { value: 'ربيع الأول', label: '3. ربيع الأول' },
  { value: 'ربيع الثاني', label: '4. ربيع الثاني' },
  { value: 'جمادى الأولى', label: '5. جمادى الأولى' },
  { value: 'جمادى الآخرة', label: '6. جمادى الآخرة' },
  { value: 'رجب', label: '7. رجب الأصب' },
  { value: 'شعبان', label: '8. شعبان المعظم' },
  { value: 'شهر رمضان', label: '9. شهر رمضان المبارك' },
  { value: 'شوال', label: '10. شوال المكرم' },
  { value: 'ذو القعدة', label: '11. ذو القعدة الحرام' },
  { value: 'ذو الحجة', label: '12. ذو الحجة الحرام' },
] as const

const HIJRI_MONTH_NAMES_AR: Record<number, string> = {
  1: 'محرم',
  2: 'صفر',
  3: 'ربيع الأول',
  4: 'ربيع الثاني',
  5: 'جمادى الأولى',
  6: 'جمادى الآخرة',
  7: 'رجب',
  8: 'شعبان',
  9: 'شهر رمضان',
  10: 'شوال',
  11: 'ذو القعدة',
  12: 'ذو الحجة',
}

export interface HijriDateInfo {
  day?: number
  month?: string
  monthNumber?: number
  year?: number
  formatted?: string
}

/**
 * Converts a Gregorian Date into an Umm al-Qura Hijri date object.
 */
export function gregorianToHijri(dateInput: Date | string | number): HijriDateInfo {
  const date = typeof dateInput === 'object' ? dateInput : new Date(dateInput)
  if (isNaN(date.getTime())) {
    return {}
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'Asia/Bahrain',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })

    const parts = formatter.formatToParts(date)
    const dayStr = parts.find((p) => p.type === 'day')?.value
    const monthStr = parts.find((p) => p.type === 'month')?.value
    const yearStr = parts.find((p) => p.type === 'year')?.value

    const day = dayStr ? parseInt(dayStr, 10) : undefined
    const monthNumber = monthStr ? parseInt(monthStr, 10) : undefined
    const year = yearStr ? parseInt(yearStr, 10) : undefined

    const monthName = monthNumber ? HIJRI_MONTH_NAMES_AR[monthNumber] || `شهر ${monthNumber}` : undefined
    const formatted = day && monthName && year ? `${day} ${monthName} ${year} هـ` : year ? `${year} هـ` : undefined

    return {
      day,
      month: monthName,
      monthNumber,
      year,
      formatted,
    }
  } catch {
    return {}
  }
}

/**
 * Parses Hijri date information embedded in an Arabic title or filename.
 * E.g.: "الحديث القرآني – 1 شهر رمضان 1440 هـ" -> { day: 1, month: "شهر رمضان", year: 1440 }
 * E.g.: "خطاب ليلة العاشر من محرم 1442 هـ" -> { day: 10, month: "محرم", year: 1442 }
 */
export function parseHijriFromArabicText(text: string): HijriDateInfo | null {
  if (!text) return null

  // Normalize numbers: convert Eastern Arabic digits (٠-٩) to Western (0-9)
  const normalized = text.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))

  let year: number | undefined
  const yearMatch = normalized.match(/(\d{4})\s*هـ?/)
  if (yearMatch) {
    const y = parseInt(yearMatch[1], 10)
    if (y >= 1350 && y <= 1500) {
      year = y
    }
  }

  let day: number | undefined
  let monthName: string | undefined
  let monthNumber: number | undefined

  // Match special phrases like "ليلة العاشر" -> 10, "ليلة التاسع" -> 9
  if (normalized.includes('العاشر') && normalized.includes('محرم')) {
    day = 10
    monthName = 'محرم'
    monthNumber = 1
  } else if (normalized.includes('التاسع') && normalized.includes('محرم')) {
    day = 9
    monthName = 'محرم'
    monthNumber = 1
  } else if (normalized.includes('ليلة القدر') || normalized.includes('ليالي القدر')) {
    monthName = 'شهر رمضان'
    monthNumber = 9
  } else if (normalized.includes('عيد الغدير')) {
    day = 18
    monthName = 'ذو الحجة'
    monthNumber = 12
  } else if (normalized.includes('أربعين') || normalized.includes('اربعون')) {
    day = 20
    monthName = 'صفر'
    monthNumber = 2
  }

  // Match explicit day and month e.g. "1 شهر رمضان" or "14 رمضان" or "4 محرم"
  const dayMonthMatch = normalized.match(
    /(\d{1,2})\s*(شهر رمضان|رمضان|محرم|صفر|ربيع الأول|ربيع الثاني|جمادى الأولى|جمادى الآخرة|جمادى الثانية|رجب|شعبان|شوال|ذو القعدة|ذو الحجة)/i,
  )

  if (dayMonthMatch) {
    day = parseInt(dayMonthMatch[1], 10)
    const rawMonth = dayMonthMatch[2].trim()
    for (const [mNumStr, mName] of Object.entries(HIJRI_MONTH_NAMES_AR)) {
      const num = parseInt(mNumStr, 10)
      if (rawMonth.includes(mName) || (mName === 'شهر رمضان' && rawMonth.includes('رمضان'))) {
        monthNumber = num
        monthName = mName
        break
      }
    }
  }

  if (!day && !monthName && !year) return null

  const formatted =
    day && monthName && year
      ? `${day} ${monthName} ${year} هـ`
      : monthName && year
        ? `${monthName} ${year} هـ`
        : year
          ? `${year} هـ`
          : undefined

  return {
    day,
    month: monthName,
    monthNumber,
    year,
    formatted,
  }
}
