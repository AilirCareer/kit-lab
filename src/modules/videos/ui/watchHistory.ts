export interface WatchProgressEntry {
  videoId: number
  slug?: string | null
  currentTime: number
  duration: number
  progress: number
  updatedAt: number
}

const STORAGE_KEY = 'kit_video_progress_v1'
const MAX_ENTRIES = 24

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function sanitizeEntries(raw: unknown): Record<number, WatchProgressEntry> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: Record<number, WatchProgressEntry> = {}

  for (const value of Object.values(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue
    const item = value as Partial<WatchProgressEntry>
    if (
      typeof item.videoId !== 'number' ||
      !Number.isFinite(item.videoId) ||
      typeof item.currentTime !== 'number' ||
      !Number.isFinite(item.currentTime) ||
      typeof item.duration !== 'number' ||
      !Number.isFinite(item.duration) ||
      typeof item.progress !== 'number' ||
      !Number.isFinite(item.progress)
    ) {
      continue
    }

    out[item.videoId] = {
      videoId: item.videoId,
      slug: typeof item.slug === 'string' ? item.slug : null,
      currentTime: Math.max(0, item.currentTime),
      duration: Math.max(0, item.duration),
      progress: Math.min(100, Math.max(0, item.progress)),
      updatedAt:
        typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt)
          ? item.updatedAt
          : Date.now(),
    }
  }

  return out
}

function persistEntries(entries: Record<number, WatchProgressEntry>): void {
  if (!isBrowser()) return
  try {
    const sorted = Object.values(entries)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_ENTRIES)
    const trimmed: Record<number, WatchProgressEntry> = {}
    for (const entry of sorted) {
      trimmed[entry.videoId] = entry
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // Ignore storage quota or private-browsing failures
  }
}

export function readAllWatchProgress(): Record<number, WatchProgressEntry> {
  if (!isBrowser()) return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return sanitizeEntries(JSON.parse(raw))
  } catch {
    return {}
  }
}

export function getVideoProgress(videoId: number): WatchProgressEntry | null {
  if (!Number.isFinite(videoId)) return null
  const all = readAllWatchProgress()
  return all[videoId] ?? null
}

export function saveVideoProgress(input: {
  videoId: number
  slug?: string | null
  currentTime: number
  duration: number
}): void {
  if (!isBrowser()) return
  const { videoId, slug, currentTime, duration } = input
  if (!Number.isFinite(videoId) || !Number.isFinite(currentTime) || !Number.isFinite(duration)) {
    return
  }
  if (duration <= 0 || currentTime < 5) {
    return
  }

  const ratio = currentTime / duration
  const progress = ratio >= 0.95 ? 100 : Math.min(94, Math.max(1, Math.round(ratio * 100)))

  const all = readAllWatchProgress()
  all[videoId] = {
    videoId,
    slug: slug ?? all[videoId]?.slug ?? null,
    currentTime: Math.min(currentTime, duration),
    duration,
    progress,
    updatedAt: Date.now(),
  }
  persistEntries(all)
}

export function removeVideoProgress(videoId: number): void {
  if (!isBrowser() || !Number.isFinite(videoId)) return
  const all = readAllWatchProgress()
  if (videoId in all) {
    delete all[videoId]
    persistEntries(all)
  }
}

export function clearAllWatchProgress(): void {
  if (!isBrowser()) return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage failures
  }
}

/**
 * Parses URL `?t=` timestamp parameter.
 * Supports plain numeric seconds (e.g. "845") or YouTube-style "1h2m3s" / "14m5s" / "45s".
 */
export function parseStartTimeParam(raw?: string | null): number | null {
  if (!raw) return null
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return null

  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const secs = Math.floor(Number(trimmed))
    return Number.isFinite(secs) && secs >= 0 ? secs : null
  }

  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  if (!match) return null

  const [, h, m, s] = match
  if (!h && !m && !s) return null

  const total =
    (h ? parseInt(h, 10) * 3600 : 0) +
    (m ? parseInt(m, 10) * 60 : 0) +
    (s ? parseInt(s, 10) : 0)

  return Number.isFinite(total) && total >= 0 ? total : null
}

/**
 * Formats seconds into mm:ss or h:mm:ss for clock labels.
 */
export function formatSecondsClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00'
  const total = Math.floor(seconds)
  const hrs = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  const secs = total % 60

  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')

  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}
