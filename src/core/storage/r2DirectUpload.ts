export type UploadStatus =
  | 'idle'
  | 'prechecking'
  | 'pending'
  | 'initiating'
  | 'uploading'
  | 'completing'
  | 'completed'
  | 'paused'
  | 'error'
  | 'aborted'

export interface UploadItemTelemetry {
  id: string
  file: File
  status: UploadStatus
  progress: number // 0 to 100
  bytesUploaded: number
  bytesRemaining: number
  totalBytes: number
  speedBps: number // bytes per second
  etaSeconds: number | null
  currentChunk?: number
  totalChunks?: number
  isDirectR2?: boolean
  isDuplicate?: boolean
  isResumed?: boolean
  resumedFromChunk?: number
  error?: string
  doc?: any
}

export interface DirectUploadOptions {
  chunkSize?: number // default 10MB
  concurrentParts?: number // default 4
  forceDirectR2?: boolean
  force?: boolean // If true, bypasses duplicate file detection
  folder?: number | string | null // Target folder ID
  hlsFolderKey?: string // Preserve HLS folder prefix on R2 (`hls/<folder-key>/...`)
  skipMediaRegistration?: boolean // Skip creating a Payload `media` document after R2 upload
  onProgress?: (telemetry: UploadItemTelemetry) => void
  maxPartRetries?: number // default 6
  signBatchSize?: number // default 40
  stallTimeoutMs?: number // default 18_000
  responseWaitTimeoutMs?: number // default 35_000
  slowCheckWarmupMs?: number // default 8_000
  slowWindowMs?: number // default 8_000
  partHardTimeoutMs?: number // default 90_000 when observed peak >= 2 MB/s, else 240_000
  progressThrottleMs?: number // default 200
  heartbeatIntervalMs?: number // default 1_000
  watchdogCheckIntervalMs?: number // default 2_000
  retryBaseDelayMs?: number // default 1_000
}

export interface StoredUploadSession {
  key: string
  uploadId: string
  filename: string
  filesize: number
  lastModified: number
  chunkSize: number
  totalChunks: number
  createdAt: number
}

const SESSION_STORAGE_PREFIX = 'r2_upl_session_'
const MAX_SESSION_AGE_MS = 48 * 60 * 60 * 1000 // 48 hours

export function getFileSessionFingerprint(file: File): string {
  return `${file.name}_${file.size}_${file.lastModified}`
}

export function saveUploadSession(
  file: File,
  session: {
    key: string
    uploadId: string
    chunkSize: number
    totalChunks: number
  },
): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    const storageKey = `${SESSION_STORAGE_PREFIX}${getFileSessionFingerprint(file)}`
    const data: StoredUploadSession = {
      ...session,
      filename: file.name,
      filesize: file.size,
      lastModified: file.lastModified,
      createdAt: Date.now(),
    }
    window.localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    // Ignore localStorage quota / private browsing restriction
  }
}

export function getUploadSession(file: File): StoredUploadSession | null {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const storageKey = `${SESSION_STORAGE_PREFIX}${getFileSessionFingerprint(file)}`
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const session = JSON.parse(raw) as StoredUploadSession
    if (Date.now() - session.createdAt > MAX_SESSION_AGE_MS) {
      window.localStorage.removeItem(storageKey)
      return null
    }
    return session
  } catch {
    return null
  }
}

export function clearUploadSession(file: File): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    const storageKey = `${SESSION_STORAGE_PREFIX}${getFileSessionFingerprint(file)}`
    window.localStorage.removeItem(storageKey)
  } catch {}
}

export async function abortR2Multipart(
  key: string,
  uploadId: string,
  file?: File,
): Promise<void> {
  if (file) clearUploadSession(file)
  if (!key || !uploadId) return
  try {
    await fetch('/api/media/multipart/abort', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ key, uploadId }),
    })
  } catch {}
}

const DEFAULT_CHUNK_SIZE = 10 * 1024 * 1024 // 10MB
const DEFAULT_CONCURRENT_PARTS = 4
const DEFAULT_MAX_PART_RETRIES = 6
const DEFAULT_SIGN_BATCH_SIZE = 40
const SIGNED_URL_MAX_AGE_MS = 40 * 60 * 1000 // 40 min (safely under 60 min R2 presign expiry)
const RECENT_TAB_PEAK_TTL_MS = 15 * 60 * 1000
const DEFAULT_STALL_TIMEOUT_MS = 18_000
const DEFAULT_RESPONSE_WAIT_TIMEOUT_MS = 35_000
const DEFAULT_SLOW_CHECK_WARMUP_MS = 8_000
const DEFAULT_SLOW_WINDOW_MS = 8_000
const DEFAULT_PROGRESS_THROTTLE_MS = 200
const DEFAULT_HEARTBEAT_INTERVAL_MS = 1_000
const DEFAULT_WATCHDOG_CHECK_INTERVAL_MS = 2_000
const DEFAULT_RETRY_BASE_DELAY_MS = 1_000

let recentTabPeak = { speedBps: 0, updatedAt: 0 }

export function resetRecentTabPeakForTests(): void {
  recentTabPeak = { speedBps: 0, updatedAt: 0 }
}

type UploadPartErrorReason =
  | 'http'
  | 'network'
  | 'timeout'
  | 'stall'
  | 'response_timeout'
  | 'slow_collapse'
  | 'hard_timeout'

class UploadPartError extends Error {
  public readonly status?: number
  public readonly shouldResign: boolean
  public readonly reason: UploadPartErrorReason

  constructor(
    message: string,
    options: {
      status?: number
      shouldResign: boolean
      reason: UploadPartErrorReason
    },
  ) {
    super(message)
    this.name = 'UploadPartError'
    this.status = options.status
    this.shouldResign = options.shouldResign
    this.reason = options.reason
  }
}

interface PartWatchdogConfig {
  getObservedPeakSpeedBps: () => number
  stallTimeoutMs: number
  responseWaitTimeoutMs: number
  slowCheckWarmupMs: number
  slowWindowMs: number
  partHardTimeoutMs?: number
  watchdogCheckIntervalMs: number
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'))
  }
  if (ms <= 0) return Promise.resolve()
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | null = null
    const onAbort = () => {
      if (timer !== null) clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs: number,
  parentSignal?: AbortSignal,
): Promise<Response> {
  if (parentSignal?.aborted) {
    throw new DOMException('Aborted', 'AbortError')
  }
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onParentAbort = () => controller.abort()
  parentSignal?.addEventListener('abort', onParentAbort, { once: true })

  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } catch (err: any) {
    if (timedOut && !parentSignal?.aborted) {
      throw new Error('انتهت مهلة الاتصال بالخادم')
    }
    if (parentSignal?.aborted && err?.name !== 'AbortError') {
      throw new DOMException('Aborted', 'AbortError')
    }
    throw err
  } finally {
    clearTimeout(timer)
    parentSignal?.removeEventListener('abort', onParentAbort)
  }
}

/**
 * Tracks 5-second rolling transfer speed (bytes/sec), ETA (seconds), and peak observed throughput.
 */
export class SpeedTracker {
  private static readonly WINDOW_MS = 5_000
  private readonly startedAt: number
  private peakSpeedBps = 0
  private samples: Array<{ t: number; bytes: number }> = []

  constructor(now = Date.now()) {
    this.startedAt = now
  }

  public addBytes(delta: number, now = Date.now()): void {
    if (!Number.isFinite(delta) || delta <= 0) return
    const cutoff = now - SpeedTracker.WINDOW_MS
    if (this.samples.length > 0 && this.samples[0]!.t < cutoff) {
      this.samples = this.samples.filter((s) => s.t >= cutoff)
    }
    this.samples.push({ t: now, bytes: delta })
  }

  public getStats(
    remainingBytes: number,
    now = Date.now(),
  ): {
    speedBps: number
    etaSeconds: number | null
  } {
    const cutoff = now - SpeedTracker.WINDOW_MS
    this.samples = this.samples.filter((s) => s.t >= cutoff)

    let bytesInWindow = 0
    for (const s of this.samples) {
      bytesInWindow += s.bytes
    }

    if (bytesInWindow <= 0) {
      return { speedBps: 0, etaSeconds: null }
    }

    const windowStart = Math.max(this.startedAt, now - SpeedTracker.WINDOW_MS)
    const spanSec = Math.max(0.25, (now - windowStart) / 1000)
    const speedBps = Math.round(bytesInWindow / spanSec)

    if (now - this.startedAt >= 1_500) {
      this.peakSpeedBps = Math.max(this.peakSpeedBps, speedBps)
      if (
        speedBps > recentTabPeak.speedBps ||
        now - recentTabPeak.updatedAt > RECENT_TAB_PEAK_TTL_MS
      ) {
        recentTabPeak = { speedBps, updatedAt: now }
      }
    }

    const etaSeconds =
      speedBps > 1024 ? Math.ceil(Math.max(0, remainingBytes) / speedBps) : null

    return { speedBps, etaSeconds }
  }

  public getObservedPeakSpeedBps(now = Date.now()): number {
    const tabPeak =
      now - recentTabPeak.updatedAt <= RECENT_TAB_PEAK_TTL_MS ? recentTabPeak.speedBps : 0
    return Math.max(this.peakSpeedBps, tabPeak)
  }
}

/**
 * Uploads a single part to R2 with real-time XHR progress tracking and stall/slow-straggler watchdogs.
 */
function uploadPartWithXhr(
  url: string,
  chunk: Blob,
  onProgress: (loaded: number) => void,
  watchdog: PartWatchdogConfig,
  signal?: AbortSignal,
): Promise<{ etag: string }> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new DOMException('Aborted', 'AbortError'))
    }

    const xhr = new XMLHttpRequest()
    let settled = false
    const startedAt = Date.now()
    let lastProgressAt = startedAt
    let lastLoaded = 0
    let bodyCompleteAt: number | null = null
    let partSamples: Array<{ t: number; bytes: number }> = []
    let watchdogInterval: ReturnType<typeof setInterval> | null = null
    let onAbort: (() => void) | null = null

    const cleanup = () => {
      if (watchdogInterval !== null) {
        clearInterval(watchdogInterval)
        watchdogInterval = null
      }
      if (signal && onAbort) {
        signal.removeEventListener('abort', onAbort)
        onAbort = null
      }
    }

    const abortWithWatchdog = (err: UploadPartError) => {
      if (settled) return
      settled = true
      cleanup()
      try {
        xhr.abort()
      } catch {}
      reject(err)
    }

    xhr.open('PUT', url)

    xhr.upload.onprogress = (event) => {
      if (settled || !event.lengthComputable) return
      const now = Date.now()
      const loaded = Math.min(chunk.size, Math.max(0, event.loaded))
      const delta = loaded - lastLoaded
      if (delta > 0) {
        lastLoaded = loaded
        lastProgressAt = now
        partSamples.push({ t: now, bytes: delta })
        if (loaded >= chunk.size && bodyCompleteAt === null) {
          bodyCompleteAt = now
        }
        onProgress(loaded)
      } else if (loaded >= chunk.size && bodyCompleteAt === null) {
        bodyCompleteAt = now
      }
    }

    watchdogInterval = setInterval(() => {
      if (settled) return
      const now = Date.now()
      const cutoff = now - watchdog.slowWindowMs
      partSamples = partSamples.filter((s) => s.t >= cutoff)

      const observedPeak = watchdog.getObservedPeakSpeedBps()
      const effectiveHardTimeout =
        watchdog.partHardTimeoutMs ?? (observedPeak >= 2 * 1024 * 1024 ? 90_000 : 240_000)

      if (now - startedAt >= effectiveHardTimeout) {
        abortWithWatchdog(
          new UploadPartError('انتهت المهلة القصوى لرفع الجزء', {
            shouldResign: true,
            reason: 'hard_timeout',
          }),
        )
        return
      }

      if (bodyCompleteAt !== null && now - bodyCompleteAt >= watchdog.responseWaitTimeoutMs) {
        abortWithWatchdog(
          new UploadPartError('تأخر الخادم في تأكيد استلام الجزء', {
            shouldResign: true,
            reason: 'response_timeout',
          }),
        )
        return
      }

      if (bodyCompleteAt === null && now - lastProgressAt >= watchdog.stallTimeoutMs) {
        abortWithWatchdog(
          new UploadPartError('توقف تدفق بيانات الجزء دون استجابة', {
            shouldResign: true,
            reason: 'stall',
          }),
        )
        return
      }

      if (
        bodyCompleteAt === null &&
        now - startedAt >= watchdog.slowCheckWarmupMs &&
        observedPeak >= 1024 * 1024
      ) {
        const winStart = Math.max(startedAt, now - watchdog.slowWindowMs)
        const windowElapsedMs = now - winStart
        const minEvalMs = Math.min(watchdog.slowWindowMs, watchdog.slowCheckWarmupMs) * 0.75
        if (windowElapsedMs >= minEvalMs) {
          let bytesInWindow = 0
          for (const s of partSamples) bytesInWindow += s.bytes
          const partSpeedBps = bytesInWindow / (windowElapsedMs / 1000)
          const floorBps = Math.min(250 * 1024, Math.max(80 * 1024, observedPeak * 0.04))
          if (partSpeedBps < floorBps) {
            abortWithWatchdog(
              new UploadPartError('انهارت سرعة رفع الجزء مقارنة بسرعة الاتصال', {
                shouldResign: true,
                reason: 'slow_collapse',
              }),
            )
          }
        }
      }
    }, watchdog.watchdogCheckIntervalMs)

    xhr.onload = () => {
      if (settled) return
      settled = true
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        let etag = xhr.getResponseHeader('ETag') || xhr.getResponseHeader('etag') || ''
        etag = etag.replace(/^"+|"+$/g, '')
        if (!etag) {
          etag = 'none'
        }
        resolve({ etag })
      } else {
        reject(
          new UploadPartError(`فشل رفع الجزء (HTTP ${xhr.status})`, {
            status: xhr.status,
            shouldResign: xhr.status === 400 || xhr.status === 403,
            reason: 'http',
          }),
        )
      }
    }

    xhr.onerror = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new UploadPartError('انقطع الاتصال أثناء رفع الجزء', {
          shouldResign: false,
          reason: 'network',
        }),
      )
    }

    xhr.ontimeout = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new UploadPartError('انتهت مهلة الاتصال أثناء رفع الجزء', {
          shouldResign: true,
          reason: 'timeout',
        }),
      )
    }

    if (signal) {
      onAbort = () => {
        if (settled) return
        settled = true
        cleanup()
        try {
          xhr.abort()
        } catch {}
        reject(new DOMException('Aborted', 'AbortError'))
      }
      signal.addEventListener('abort', onAbort, { once: true })
    }

    xhr.send(chunk)
  })
}

/**
 * Uploads a file via Payload's standard /api/media endpoint using XHR
 * so that real-time byte progress, remaining bytes, speed, and ETA work smoothly.
 */
export function uploadViaStandardApiWithProgress(
  file: File,
  options: DirectUploadOptions = {},
  signal?: AbortSignal,
): Promise<any> {
  return new Promise(async (resolve, reject) => {
    if (signal?.aborted) {
      return reject(new DOMException('Aborted', 'AbortError'))
    }

    // 0. Pre-check for duplicate file in library if not forced
    if (!options.force) {
      try {
        const checkRes = await fetch('/api/media/check-duplicate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            filename: file.name,
            filesize: file.size,
          }),
          signal,
        })
        if (checkRes.ok) {
          const checkData = (await checkRes.json()) as any
          if (checkData.exists && checkData.doc) {
            options.onProgress?.({
              id: file.name,
              file,
              status: 'completed',
              progress: 100,
              bytesUploaded: file.size,
              bytesRemaining: 0,
              totalBytes: file.size,
              speedBps: 0,
              etaSeconds: 0,
              currentChunk: 1,
              totalChunks: 1,
              isDirectR2: false,
              isDuplicate: true,
              doc: checkData.doc,
            })
            return resolve(checkData.doc)
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return reject(err)
      }
    }

    const tracker = new SpeedTracker()
    const progressThrottleMs = options.progressThrottleMs ?? DEFAULT_PROGRESS_THROTTLE_MS
    const stallTimeoutMs = options.stallTimeoutMs ?? DEFAULT_STALL_TIMEOUT_MS
    const responseWaitTimeoutMs = options.responseWaitTimeoutMs ?? DEFAULT_RESPONSE_WAIT_TIMEOUT_MS
    const watchdogCheckIntervalMs =
      options.watchdogCheckIntervalMs ?? DEFAULT_WATCHDOG_CHECK_INTERVAL_MS

    const formData = new FormData()
    formData.append('file', file)
    const cleanAlt = file.name.replace(/\.[^/.]+$/, '').trim()
    if (cleanAlt) {
      formData.append('alt', cleanAlt)
    }
    if (
      options.folder != null &&
      options.folder !== '' &&
      options.folder !== 'none' &&
      options.folder !== 'all'
    ) {
      formData.append('folder', String(options.folder))
    }

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/media')
    xhr.withCredentials = true

    let settled = false
    let prevLoaded = 0
    let lastEmitAt = Date.now()
    let lastProgressAt = Date.now()
    let bodyCompleteAt: number | null = null
    let watchdogInterval: ReturnType<typeof setInterval> | null = null
    let onAbort: (() => void) | null = null

    const cleanup = () => {
      if (watchdogInterval !== null) {
        clearInterval(watchdogInterval)
        watchdogInterval = null
      }
      if (signal && onAbort) {
        signal.removeEventListener('abort', onAbort)
        onAbort = null
      }
    }

    options.onProgress?.({
      id: file.name,
      file,
      status: 'uploading',
      progress: 1,
      bytesUploaded: 0,
      bytesRemaining: file.size,
      totalBytes: file.size,
      speedBps: 0,
      etaSeconds: null,
      currentChunk: 1,
      totalChunks: 1,
      isDirectR2: false,
    })

    xhr.upload.onprogress = (event) => {
      if (settled || !event.lengthComputable) return
      const now = Date.now()
      const loaded = Math.min(file.size, Math.max(0, event.loaded))
      const delta = Math.max(0, loaded - prevLoaded)
      if (delta > 0) {
        prevLoaded = loaded
        lastProgressAt = now
        tracker.addBytes(delta, now)
      }
      if (loaded >= file.size && bodyCompleteAt === null) {
        bodyCompleteAt = now
      }

      if (loaded < file.size && now - lastEmitAt < progressThrottleMs) {
        return
      }
      lastEmitAt = now

      const remaining = Math.max(0, file.size - loaded)
      const percent = file.size > 0 ? Math.min(99, Math.round((loaded / file.size) * 100)) : 99
      const { speedBps, etaSeconds } = tracker.getStats(remaining, now)

      options.onProgress?.({
        id: file.name,
        file,
        status: loaded >= file.size ? 'completing' : 'uploading',
        progress: percent,
        bytesUploaded: loaded,
        bytesRemaining: remaining,
        totalBytes: file.size,
        speedBps,
        etaSeconds,
        currentChunk: 1,
        totalChunks: 1,
        isDirectR2: false,
      })
    }

    watchdogInterval = setInterval(() => {
      if (settled) return
      const now = Date.now()
      if (bodyCompleteAt !== null && now - bodyCompleteAt >= responseWaitTimeoutMs) {
        settled = true
        cleanup()
        try {
          xhr.abort()
        } catch {}
        reject(new Error('تأخر الخادم في تأكيد استلام الملف'))
        return
      }
      if (bodyCompleteAt === null && now - lastProgressAt >= stallTimeoutMs) {
        settled = true
        cleanup()
        try {
          xhr.abort()
        } catch {}
        reject(new Error('توقف رفع الملف دون استجابة'))
      }
    }, watchdogCheckIntervalMs)

    xhr.onload = () => {
      if (settled) return
      settled = true
      cleanup()
      try {
        const json = JSON.parse(xhr.responseText || '{}')
        if (xhr.status >= 200 && xhr.status < 300 && json.doc?.id) {
          options.onProgress?.({
            id: file.name,
            file,
            status: 'completed',
            progress: 100,
            bytesUploaded: file.size,
            bytesRemaining: 0,
            totalBytes: file.size,
            speedBps: 0,
            etaSeconds: 0,
            currentChunk: 1,
            totalChunks: 1,
            isDirectR2: false,
            doc: json.doc,
          })
          resolve(json.doc)
        } else {
          const msg =
            json.errors?.[0]?.message ||
            json.error ||
            `تعذّر رفع الملف (HTTP ${xhr.status})`
          reject(new Error(msg))
        }
      } catch {
        reject(new Error(`تعذّر قراءة استجابة الخادم (HTTP ${xhr.status})`))
      }
    }

    xhr.onerror = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error('حدث خطأ في الشبكة أثناء رفع الملف'))
    }
    xhr.ontimeout = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error('انتهت مهلة الاتصال بالخادم'))
    }

    if (signal) {
      onAbort = () => {
        if (settled) return
        settled = true
        cleanup()
        try {
          xhr.abort()
        } catch {}
        reject(new DOMException('Aborted', 'AbortError'))
      }
      signal.addEventListener('abort', onAbort, { once: true })
    }

    xhr.send(formData)
  })
}

/**
 * Smart, resilient uploader:
 * - Uses Direct-to-R2 S3 Multipart for PDFs/books, video, audio, and files > 5MB
 * - Reports granular byte-level progress (uploaded, remaining, speed, ETA, chunks)
 * - Falls back gracefully to XHR standard upload for small files or local dev without R2 env
 */
export async function uploadFileToR2(
  file: File,
  options: DirectUploadOptions = {},
  signal?: AbortSignal,
): Promise<any> {
  const chunkSize = options.chunkSize || DEFAULT_CHUNK_SIZE
  const concurrentParts = options.concurrentParts || DEFAULT_CONCURRENT_PARTS
  const maxPartRetries = options.maxPartRetries ?? DEFAULT_MAX_PART_RETRIES
  const signBatchSize = Math.max(1, options.signBatchSize ?? DEFAULT_SIGN_BATCH_SIZE)
  const stallTimeoutMs = options.stallTimeoutMs ?? DEFAULT_STALL_TIMEOUT_MS
  const responseWaitTimeoutMs = options.responseWaitTimeoutMs ?? DEFAULT_RESPONSE_WAIT_TIMEOUT_MS
  const slowCheckWarmupMs = options.slowCheckWarmupMs ?? DEFAULT_SLOW_CHECK_WARMUP_MS
  const slowWindowMs = options.slowWindowMs ?? DEFAULT_SLOW_WINDOW_MS
  const partHardTimeoutMs = options.partHardTimeoutMs
  const progressThrottleMs = options.progressThrottleMs ?? DEFAULT_PROGRESS_THROTTLE_MS
  const heartbeatIntervalMs = options.heartbeatIntervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS
  const watchdogCheckIntervalMs =
    options.watchdogCheckIntervalMs ?? DEFAULT_WATCHDOG_CHECK_INTERVAL_MS
  const retryBaseDelayMs = options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS

  const lowerName = file.name.toLowerCase()
  const isPdfOrBook =
    file.type === 'application/pdf' ||
    file.type === 'application/epub+zip' ||
    lowerName.endsWith('.pdf') ||
    lowerName.endsWith('.epub')
  const isVideoOrAudio =
    file.type.startsWith('video/') || file.type.startsWith('audio/')
  const isLargeFile = file.size > 5 * 1024 * 1024
  const shouldUseDirectR2 =
    options.forceDirectR2 ||
    Boolean(options.hlsFolderKey) ||
    isVideoOrAudio ||
    isPdfOrBook ||
    isLargeFile

  if (!shouldUseDirectR2) {
    return uploadViaStandardApiWithProgress(file, options, signal)
  }

  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize))
  const tracker = new SpeedTracker()

  // 1. Notify initiating state
  options.onProgress?.({
    id: file.name,
    file,
    status: 'initiating',
    progress: 0,
    bytesUploaded: 0,
    bytesRemaining: file.size,
    totalBytes: file.size,
    speedBps: 0,
    etaSeconds: null,
    currentChunk: 0,
    totalChunks,
    isDirectR2: true,
  })

  // 2. Check for previously interrupted or paused session to resume
  const rawSavedSession = !options.force ? getUploadSession(file) : null
  const savedSession =
    rawSavedSession &&
    options.hlsFolderKey &&
    !rawSavedSession.key.startsWith(`${options.hlsFolderKey}/`)
      ? null
      : rawSavedSession
  let uploadId = savedSession?.uploadId || ''
  let key = savedSession?.key || ''
  let isResumed = false
  const uploadedPartsMap = new Map<number, string>()
  const partLoadedBytes: Record<number, number> = {}

  if (savedSession && uploadId && key) {
    try {
      const listRes = await fetch('/api/media/multipart/list-parts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ key, uploadId }),
        signal,
      })

      if (listRes.ok) {
        const listData = (await listRes.json()) as any
        if (listData.valid && Array.isArray(listData.parts) && listData.parts.length > 0) {
          isResumed = true
          for (const p of listData.parts) {
            uploadedPartsMap.set(p.partNumber, p.etag)
            const start = (p.partNumber - 1) * chunkSize
            const end = Math.min(file.size, start + chunkSize)
            partLoadedBytes[p.partNumber] = end - start
          }
        } else if (!listData.valid) {
          clearUploadSession(file)
          uploadId = ''
          key = ''
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err
      uploadId = ''
      key = ''
    }
  }

  // 3. If no resumable session, initiate a new Multipart Upload on R2
  if (!uploadId || !key) {
    const initRes = await fetch('/api/media/multipart/initiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type || 'video/mp4',
        filesize: file.size,
        prefix: file.type.startsWith('video/') ? 'videos' : 'media',
        force: Boolean(options.force),
        ...(options.hlsFolderKey ? { hlsFolderKey: options.hlsFolderKey } : {}),
      }),
      signal,
    })

    if (!initRes.ok) {
      if (file.size <= 25 * 1024 * 1024) {
        return uploadViaStandardApiWithProgress(file, options, signal)
      }
      const errData = (await initRes.json().catch(() => ({}))) as { error?: string }
      throw new Error(
        errData.error || `تعذّر بدء الرفع السحابي المباشر (HTTP ${initRes.status})`,
      )
    }

    const initData = (await initRes.json()) as any

    // Automated duplicate detection: If identical file already exists in library, reuse it immediately
    if (initData.alreadyExists && initData.doc) {
      options.onProgress?.({
        id: file.name,
        file,
        status: 'completed',
        progress: 100,
        bytesUploaded: file.size,
        bytesRemaining: 0,
        totalBytes: file.size,
        speedBps: 0,
        etaSeconds: 0,
        currentChunk: totalChunks,
        totalChunks,
        isDirectR2: true,
        isDuplicate: true,
        doc: initData.doc,
      })
      return initData.doc
    }

    uploadId = initData.uploadId
    key = initData.key
    saveUploadSession(file, { key, uploadId, chunkSize, totalChunks })
  }

  // 4. Determine missing parts to upload
  const allPartNumbers: number[] = []
  for (let i = 1; i <= totalChunks; i++) {
    allPartNumbers.push(i)
  }

  const partsToUpload = allPartNumbers.filter((num) => !uploadedPartsMap.has(num))
  let completedChunksCount = uploadedPartsMap.size
  let lastEmitAt = 0

  const emitProgress = (force = false) => {
    const now = Date.now()
    if (!force && now - lastEmitAt < progressThrottleMs) {
      return
    }
    lastEmitAt = now

    let totalLoaded = 0
    for (const num of allPartNumbers) {
      totalLoaded += partLoadedBytes[num] || 0
    }
    totalLoaded = Math.min(file.size, totalLoaded)
    const remaining = Math.max(0, file.size - totalLoaded)
    const percent =
      file.size > 0 ? Math.min(99, Math.round((totalLoaded / file.size) * 100)) : 99
    const { speedBps, etaSeconds } = tracker.getStats(remaining, now)

    options.onProgress?.({
      id: file.name,
      file,
      status: 'uploading',
      progress: percent,
      bytesUploaded: totalLoaded,
      bytesRemaining: remaining,
      totalBytes: file.size,
      speedBps,
      etaSeconds,
      currentChunk: Math.min(totalChunks, completedChunksCount + 1),
      totalChunks,
      isDirectR2: true,
      isResumed,
      resumedFromChunk: isResumed ? completedChunksCount + 1 : undefined,
    })
  }

  // Emit initial / resumed progress
  emitProgress(true)

  // 5. Upload missing parts in parallel with batched signing, watchdogs, and concurrency pool
  if (partsToUpload.length > 0) {
    const urlCache = new Map<number, { url: string; signedAt: number }>()
    let inFlightSign: Promise<void> | null = null

    const fetchSignedBatch = async (partNumbers: number[]): Promise<void> => {
      const signRes = await fetchWithTimeout(
        '/api/media/multipart/sign-parts',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ key, uploadId, partNumbers }),
        },
        20_000,
        signal,
      )

      if (!signRes.ok) {
        const errData = (await signRes.json().catch(() => ({}))) as { error?: string }
        throw new Error(errData.error || 'تعذّر توليد روابط الرفع السحابية المجزأة')
      }

      const { urls } = (await signRes.json()) as { urls: Record<number, string> }
      const signedAt = Date.now()
      for (const num of partNumbers) {
        const signedUrl = urls?.[num]
        if (signedUrl) {
          urlCache.set(num, { url: signedUrl, signedAt })
        }
      }
    }

    const getPresignedUrl = async (partNum: number, forceResign = false): Promise<string> => {
      while (true) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

        if (!forceResign) {
          const existing = urlCache.get(partNum)
          if (existing && Date.now() - existing.signedAt < SIGNED_URL_MAX_AGE_MS) {
            return existing.url
          }
        }

        if (inFlightSign) {
          try {
            await inFlightSign
          } catch {
            // Re-check or retry signing on the next loop iteration
          }
          if (!forceResign) {
            const populated = urlCache.get(partNum)
            if (populated && Date.now() - populated.signedAt < SIGNED_URL_MAX_AGE_MS) {
              return populated.url
            }
          }
        }

        let batchToSign: number[]
        if (forceResign) {
          batchToSign = [partNum]
        } else {
          const startIndex = Math.max(0, partsToUpload.indexOf(partNum))
          const now = Date.now()
          batchToSign = []
          for (
            let i = startIndex;
            i < partsToUpload.length && batchToSign.length < signBatchSize;
            i++
          ) {
            const candidate = partsToUpload[i]!
            const cached = urlCache.get(candidate)
            if (!cached || now - cached.signedAt >= SIGNED_URL_MAX_AGE_MS) {
              batchToSign.push(candidate)
            }
          }
          if (!batchToSign.includes(partNum)) {
            batchToSign.unshift(partNum)
          }
        }

        const signTask = fetchSignedBatch(batchToSign)
        inFlightSign = signTask
        try {
          await signTask
        } finally {
          if (inFlightSign === signTask) {
            inFlightSign = null
          }
        }

        const entry = urlCache.get(partNum)
        if (!entry) {
          throw new Error(`الرابط السحابي للجزء ${partNum} غير متوفر`)
        }
        return entry.url
      }
    }

    const watchdogConfig: PartWatchdogConfig = {
      getObservedPeakSpeedBps: () => tracker.getObservedPeakSpeedBps(),
      stallTimeoutMs,
      responseWaitTimeoutMs,
      slowCheckWarmupMs,
      slowWindowMs,
      partHardTimeoutMs,
      watchdogCheckIntervalMs,
    }

    let currentPartIndex = 0

    async function uploadWorker(): Promise<void> {
      while (currentPartIndex < partsToUpload.length) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

        const partNum = partsToUpload[currentPartIndex++]!
        const start = (partNum - 1) * chunkSize
        const end = Math.min(file.size, start + chunkSize)
        const chunk = file.slice(start, end)

        let attempt = 0
        let success = false
        let lastErr: any = null
        let forceResign = false

        while (attempt < maxPartRetries && !success) {
          if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
          attempt++
          let prevLoaded = 0
          try {
            const presignedUrl = await getPresignedUrl(partNum, forceResign)
            forceResign = false

            const { etag } = await uploadPartWithXhr(
              presignedUrl,
              chunk,
              (loaded) => {
                const delta = Math.max(0, loaded - prevLoaded)
                prevLoaded = loaded
                tracker.addBytes(delta)
                partLoadedBytes[partNum] = loaded
                emitProgress()
              },
              watchdogConfig,
              signal,
            )

            const remainingChunkDelta = Math.max(0, chunk.size - prevLoaded)
            if (remainingChunkDelta > 0) {
              tracker.addBytes(remainingChunkDelta)
            }
            uploadedPartsMap.set(partNum, etag)
            partLoadedBytes[partNum] = chunk.size
            completedChunksCount++
            emitProgress(true)
            success = true
          } catch (err: any) {
            lastErr = err
            if (err?.name === 'AbortError' || signal?.aborted) throw err
            partLoadedBytes[partNum] = 0
            emitProgress(true)
            if (
              (err instanceof UploadPartError && err.shouldResign) ||
              err?.status === 403 ||
              err?.status === 400
            ) {
              forceResign = true
              urlCache.delete(partNum)
            }
            if (attempt < maxPartRetries) {
              const baseDelay = Math.min(
                8_000,
                Math.round(retryBaseDelayMs * Math.pow(1.6, attempt - 1)),
              )
              const jitter = Math.floor(Math.random() * Math.min(500, retryBaseDelayMs))
              await sleepWithAbort(baseDelay + jitter, signal)
            }
          }
        }

        if (!success) {
          throw new Error(
            `تعذّر رفع الجزء ${partNum} بعد ${maxPartRetries} محاولات: ${lastErr?.message || ''}`,
          )
        }
      }
    }

    const heartbeatInterval = setInterval(() => {
      if (Date.now() - lastEmitAt >= heartbeatIntervalMs) {
        emitProgress(true)
      }
    }, heartbeatIntervalMs)

    try {
      const workers = Array.from(
        { length: Math.min(concurrentParts, partsToUpload.length) },
        () => uploadWorker(),
      )
      await Promise.all(workers)
    } catch (err: any) {
      if (
        err?.name !== 'AbortError' &&
        !signal?.aborted &&
        file.size <= 25 * 1024 * 1024 &&
        !options.skipMediaRegistration &&
        !options.hlsFolderKey
      ) {
        void abortR2Multipart(key, uploadId, file)
        return uploadViaStandardApiWithProgress(file, options, signal)
      }
      // NOTE: Do NOT abort remote multipart upload for large/HLS files!
      // Keeping it on R2 allows the user to resume at any time from this exact point!
      throw err
    } finally {
      clearInterval(heartbeatInterval)
    }
  }

  // 6. Complete Multipart Upload and register doc in Payload D1
  const compiledParts: { PartNumber: number; ETag: string }[] = []
  for (let i = 1; i <= totalChunks; i++) {
    const etag = uploadedPartsMap.get(i)
    if (!etag) {
      throw new Error(`تعذّر إكمال الرفع: الجزء ${i} غير مكتمل`)
    }
    compiledParts.push({ PartNumber: i, ETag: etag })
  }

  options.onProgress?.({
    id: file.name,
    file,
    status: 'completing',
    progress: 99,
    bytesUploaded: file.size,
    bytesRemaining: 0,
    totalBytes: file.size,
    speedBps: 0,
    etaSeconds: 1,
    currentChunk: totalChunks,
    totalChunks,
    isDirectR2: true,
  })

  const skipMediaReg = Boolean(options.skipMediaRegistration || options.hlsFolderKey)

  const completeRes = await fetch('/api/media/multipart/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      key,
      uploadId,
      parts: compiledParts,
      filename: file.name,
      filesize: file.size,
      mimeType: file.type || 'video/mp4',
      alt: file.name.replace(/\.[^/.]+$/, ''),
      skipMediaRegistration: skipMediaReg,
      folder:
        options.folder != null &&
        options.folder !== '' &&
        options.folder !== 'none' &&
        options.folder !== 'all'
          ? Number(options.folder)
          : undefined,
    }),
    signal,
  })

  if (!completeRes.ok) {
    const errData = (await completeRes.json().catch(() => ({}))) as { error?: string }
    throw new Error(errData.error || 'تعذّر إتمام تجميع الملف في السحابة')
  }

  const completeData = (await completeRes.json()) as any
  // Upload complete! Clean up the local session storage
  clearUploadSession(file)

  const resolvedDoc = completeData.doc || {
    key: completeData.key || key,
    url: completeData.publicUrl,
  }

  options.onProgress?.({
    id: file.name,
    file,
    status: 'completed',
    progress: 100,
    bytesUploaded: file.size,
    bytesRemaining: 0,
    totalBytes: file.size,
    speedBps: 0,
    etaSeconds: 0,
    currentChunk: totalChunks,
    totalChunks,
    isDirectR2: true,
    doc: resolvedDoc,
  })

  return resolvedDoc
}

/**
 * Format bytes into human readable format (KB, MB, GB) with tabular precision
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const value = bytes / Math.pow(k, i)
  // Use 2 decimals for GB+, 1 decimal for MB, 0 for KB/B
  const effectiveDecimals = i >= 3 ? 2 : i === 2 ? dm : 0
  return `${value.toFixed(effectiveDecimals)} ${sizes[i]}`
}

/**
 * Format transfer speed in bytes/sec to MB/s or KB/s
 */
export function formatSpeed(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return '—'
  return `${formatBytes(bytesPerSecond, 1)}/ث`
}

/**
 * Format remaining seconds into concise Arabic ETA string
 */
export function formatEtaArabic(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return 'جارٍ الحساب…'
  }
  if (seconds === 0) return 'اكتمل'
  if (seconds < 2) return 'أقل من ثانية'
  if (seconds < 60) return `${Math.ceil(seconds)} ثانية`

  const mins = Math.floor(seconds / 60)
  const secs = Math.ceil(seconds % 60)
  if (mins < 60) {
    return secs > 0 ? `${mins} د و ${secs} ث` : `${mins} دقيقة`
  }

  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  return remMins > 0 ? `${hours} س و ${remMins} د` : `${hours} ساعة`
}

/**
 * Pre-checks a batch of files against the server in a single bulk request.
 * Returns a map of clientId -> { doc, matchReason }.
 */
export async function checkDuplicatesBatch(
  items: Array<{ clientId: string; filename: string; filesize: number }>,
  folder?: number | string | null,
  signal?: AbortSignal,
): Promise<Record<string, { doc: any; matchReason: string }>> {
  if (!items || items.length === 0) return {}
  try {
    const res = await fetch('/api/media/check-duplicates-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ items, folder }),
      signal,
    })
    if (!res.ok) return {}
    const data = (await res.json()) as {
      duplicates?: Record<string, { doc: any; matchReason: string }>
    }
    return data.duplicates || {}
  } catch {
    return {}
  }
}
