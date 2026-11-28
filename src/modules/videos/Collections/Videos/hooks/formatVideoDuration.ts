import type { CollectionBeforeChangeHook } from 'payload'

function secondsToFormatted(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec <= 0) return '00:00'
  const hours = Math.floor(totalSec / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = Math.floor(totalSec % 60)

  const pad = (n: number) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

function formattedToSeconds(formatted: string): number | null {
  if (!formatted || typeof formatted !== 'string') return null
  const parts = formatted.trim().split(':').map((p) => parseInt(p, 10))
  if (parts.some(isNaN)) return null

  if (parts.length === 3) {
    const [h, m, s] = parts
    return h * 3600 + m * 60 + s
  }
  if (parts.length === 2) {
    const [m, s] = parts
    return m * 60 + s
  }
  return null
}

export const formatVideoDuration: CollectionBeforeChangeHook = async ({ data }) => {
  if (!data) return data

  const durationNum = typeof data.duration === 'number' ? data.duration : null
  const durationStr = typeof data.durationFormatted === 'string' && data.durationFormatted.trim() ? data.durationFormatted.trim() : null

  // If number exists but formatted does not, generate formatted
  if (durationNum && !durationStr) {
    data.durationFormatted = secondsToFormatted(durationNum)
  }
  // If formatted exists but number does not, generate number
  else if (durationStr && !durationNum) {
    const parsed = formattedToSeconds(durationStr)
    if (parsed !== null) {
      data.duration = parsed
    }
  }

  return data
}

