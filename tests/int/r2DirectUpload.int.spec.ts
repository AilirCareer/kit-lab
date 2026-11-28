import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SpeedTracker,
  resetRecentTabPeakForTests,
  uploadFileToR2,
} from '@/core/storage/r2DirectUpload'

class MockXMLHttpRequest {
  public static instances: MockXMLHttpRequest[] = []
  public static onSend: ((xhr: MockXMLHttpRequest) => void) | null = null

  public method = ''
  public url = ''
  public body: Blob | null = null
  public status = 0
  public responseText = ''
  public aborted = false
  public responseHeaders: Record<string, string> = {}

  public upload: { onprogress: ((ev: ProgressEvent) => void) | null } = {
    onprogress: null,
  }
  public onload: (() => void) | null = null
  public onerror: (() => void) | null = null
  public ontimeout: (() => void) | null = null
  public onabort: (() => void) | null = null

  constructor() {
    MockXMLHttpRequest.instances.push(this)
  }

  public open(method: string, url: string) {
    this.method = method
    this.url = url
  }

  public getResponseHeader(name: string): string | null {
    return this.responseHeaders[name.toLowerCase()] ?? this.responseHeaders[name] ?? null
  }

  public send(body: Blob) {
    this.body = body
    MockXMLHttpRequest.onSend?.(this)
  }

  public abort() {
    this.aborted = true
    this.onabort?.()
  }

  public emitProgress(loaded: number, total?: number) {
    this.upload.onprogress?.({
      lengthComputable: true,
      loaded,
      total: total ?? this.body?.size ?? 0,
    } as ProgressEvent)
  }

  public succeed(etag = '"etag-ok"') {
    this.status = 200
    this.responseHeaders['etag'] = etag
    this.onload?.()
  }

  public failHttp(status: number) {
    this.status = status
    this.onload?.()
  }
}

function makeFakeFile(sizeBytes: number, name = 'test-video.mp4', type = 'video/mp4'): File {
  return new File([new Uint8Array(sizeBytes)], name, {
    type,
    lastModified: 1_700_000_000_000,
  })
}

function getPartNumberFromUrl(url: string): number {
  const match = url.match(/partNumber=(\d+)/)
  return match ? Number(match[1]) : 0
}

describe('r2DirectUpload resilience and SpeedTracker', () => {
  const OriginalXHR = globalThis.XMLHttpRequest
  const OriginalFetch = globalThis.fetch

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_700_000_000_000)
    localStorage.clear()
    resetRecentTabPeakForTests()
    MockXMLHttpRequest.instances = []
    MockXMLHttpRequest.onSend = null
    globalThis.XMLHttpRequest = MockXMLHttpRequest as unknown as typeof XMLHttpRequest
  })

  afterEach(() => {
    vi.useRealTimers()
    globalThis.XMLHttpRequest = OriginalXHR
    globalThis.fetch = OriginalFetch
    vi.restoreAllMocks()
  })

  it('computes 5s rolling window speed, decays to 0 after stall, preserves peak, and avoids resume/retry spikes', () => {
    const tracker = new SpeedTracker()

    vi.advanceTimersByTime(2_000)
    tracker.addBytes(20 * 1024 * 1024)

    const initialStats = tracker.getStats(50 * 1024 * 1024)
    expect(initialStats.speedBps).toBe(10 * 1024 * 1024)
    expect(initialStats.etaSeconds).toBe(5)
    expect(tracker.getObservedPeakSpeedBps()).toBe(10 * 1024 * 1024)

    // After >5s of zero progress, rolling speed decays to 0 and ETA becomes null while peak remains
    vi.advanceTimersByTime(5_100)
    const stalledStats = tracker.getStats(50 * 1024 * 1024)
    expect(stalledStats.speedBps).toBe(0)
    expect(stalledStats.etaSeconds).toBeNull()
    expect(tracker.getObservedPeakSpeedBps()).toBe(10 * 1024 * 1024)

    // Additive delta tracking: adding 2 MB in 2s reports 1 MB/s regardless of large pre-resumed offset
    const resumedTracker = new SpeedTracker()
    vi.advanceTimersByTime(2_000)
    resumedTracker.addBytes(2 * 1024 * 1024)
    const resumedStats = resumedTracker.getStats(500 * 1024 * 1024)
    expect(resumedStats.speedBps).toBe(1024 * 1024)
  })

  it('detects zero-progress part stall, aborts stalled XHR, re-signs the part, and retries to completion', async () => {
    const file = makeFakeFile(2 * 1024 * 1024, 'stall-test.mp4')
    const signCalls: number[][] = []
    let part1Attempts = 0

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/media/multipart/initiate') {
        return new Response(JSON.stringify({ uploadId: 'u-stall', key: 'videos/stall.mp4' }), {
          status: 200,
        })
      }
      if (url === '/api/media/multipart/sign-parts') {
        const body = JSON.parse(String(init?.body || '{}'))
        signCalls.push(body.partNumbers)
        const urls: Record<number, string> = {}
        for (const n of body.partNumbers as number[]) {
          urls[n] = `https://r2.test/put?partNumber=${n}&gen=${signCalls.length}`
        }
        return new Response(JSON.stringify({ urls }), { status: 200 })
      }
      if (url === '/api/media/multipart/complete') {
        return new Response(
          JSON.stringify({
            success: true,
            doc: { id: 101, filename: 'videos/stall.mp4', url: 'https://cdn.test/stall.mp4' },
          }),
          { status: 200 },
        )
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }) as typeof fetch

    let stalledXhr: MockXMLHttpRequest | null = null
    MockXMLHttpRequest.onSend = (xhr) => {
      const partNum = getPartNumberFromUrl(xhr.url)
      if (partNum === 2) {
        queueMicrotask(() => {
          xhr.emitProgress(1024 * 1024)
          xhr.succeed('"etag-2"')
        })
        return
      }
      part1Attempts++
      if (part1Attempts === 1) {
        stalledXhr = xhr // Never emits progress -> triggers stall watchdog
      } else {
        queueMicrotask(() => {
          xhr.emitProgress(1024 * 1024)
          xhr.succeed('"etag-1"')
        })
      }
    }

    const uploadPromise = uploadFileToR2(file, {
      chunkSize: 1024 * 1024,
      concurrentParts: 2,
      forceDirectR2: true,
      stallTimeoutMs: 5_000,
      watchdogCheckIntervalMs: 500,
      retryBaseDelayMs: 100,
      progressThrottleMs: 0,
    })

    // Flush initiate + sign-parts + initial sends (part 2 succeeds, part 1 hangs)
    await vi.advanceTimersByTimeAsync(100)
    expect(stalledXhr).not.toBeNull()
    expect(stalledXhr!.aborted).toBe(false)

    // Advance past stallTimeoutMs (5_000 ms) so watchdog aborts part 1
    await vi.advanceTimersByTimeAsync(5_500)
    expect(stalledXhr!.aborted).toBe(true)

    // Advance past retry backoff so part 1 re-signs and completes
    await vi.advanceTimersByTimeAsync(1_000)
    const doc = await uploadPromise

    expect(doc.id).toBe(101)
    expect(part1Attempts).toBe(2)
    expect(signCalls).toEqual([[1, 2], [1]])
  })

  it('aborts collapsed ~40 KB/s straggler when tab/file peak speed is high (>= 1 MB/s) and retries to completion', async () => {
    // 12 MB file with 4 MB parts = 3 parts (concurrentParts: 2)
    const partSize = 4 * 1024 * 1024
    const file = makeFakeFile(3 * partSize, 'slow-collapse.mp4')
    const signCalls: number[][] = []
    let part3Attempts = 0
    let firstPart3Xhr: MockXMLHttpRequest | null = null

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/media/multipart/initiate') {
        return new Response(JSON.stringify({ uploadId: 'u-slow', key: 'videos/slow.mp4' }), {
          status: 200,
        })
      }
      if (url === '/api/media/multipart/sign-parts') {
        const body = JSON.parse(String(init?.body || '{}'))
        signCalls.push(body.partNumbers)
        const urls: Record<number, string> = {}
        for (const n of body.partNumbers as number[]) {
          urls[n] = `https://r2.test/put?partNumber=${n}&gen=${signCalls.length}`
        }
        return new Response(JSON.stringify({ urls }), { status: 200 })
      }
      if (url === '/api/media/multipart/complete') {
        return new Response(
          JSON.stringify({
            success: true,
            doc: { id: 202, filename: 'videos/slow.mp4', url: 'https://cdn.test/slow.mp4' },
          }),
          { status: 200 },
        )
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }) as typeof fetch

    MockXMLHttpRequest.onSend = (xhr) => {
      const partNum = getPartNumberFromUrl(xhr.url)
      if (partNum === 1 || partNum === 2) {
        // Upload 4 MB each over 1.6s -> combined 5 MB/s peak recorded at t=1.6s
        setTimeout(() => xhr.emitProgress(2 * 1024 * 1024), 800)
        setTimeout(() => {
          xhr.emitProgress(partSize)
          xhr.succeed(`"etag-${partNum}"`)
        }, 1_600)
        return
      }

      part3Attempts++
      if (part3Attempts === 1) {
        firstPart3Xhr = xhr
        // Trickle at ~40 KB/s (keeps stall watchdog happy, triggers slow_collapse)
        const trickle = (step: number) => {
          if (xhr.aborted) return
          xhr.emitProgress(step * 40 * 1024)
          setTimeout(() => trickle(step + 1), 1_000)
        }
        setTimeout(() => trickle(1), 1_000)
      } else {
        setTimeout(() => {
          xhr.emitProgress(partSize)
          xhr.succeed('"etag-3"')
        }, 500)
      }
    }

    const uploadPromise = uploadFileToR2(file, {
      chunkSize: partSize,
      concurrentParts: 2,
      forceDirectR2: true,
      stallTimeoutMs: 20_000,
      slowCheckWarmupMs: 2_000,
      slowWindowMs: 2_000,
      watchdogCheckIntervalMs: 500,
      progressThrottleMs: 0,
      retryBaseDelayMs: 50,
    })

    // First 1.6s completes parts 1 and 2 at 5 MB/s peak and starts part 3
    await vi.advanceTimersByTimeAsync(1_700)
    expect(firstPart3Xhr).not.toBeNull()
    expect(firstPart3Xhr!.aborted).toBe(false)

    // Advance 2.5s more: part 3 has been crawling at 40 KB/s past slowCheckWarmupMs (2_000 ms)
    await vi.advanceTimersByTimeAsync(2_600)
    expect(firstPart3Xhr!.aborted).toBe(true)

    // Retry re-signs part 3 and completes quickly
    await vi.advanceTimersByTimeAsync(1_500)
    const doc = await uploadPromise

    expect(doc.id).toBe(202)
    expect(part3Attempts).toBe(2)
    expect(signCalls).toEqual([[1, 2, 3], [3]])
  })

  it('does NOT abort parts on a genuinely slow (~300 KB/s) connection where peak is below 1 MB/s', async () => {
    const partSize = 1024 * 1024
    const file = makeFakeFile(2 * partSize, 'genuinely-slow.mp4')
    const signCalls: number[][] = []

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/media/multipart/initiate') {
        return new Response(JSON.stringify({ uploadId: 'u-300k', key: 'videos/300k.mp4' }), {
          status: 200,
        })
      }
      if (url === '/api/media/multipart/sign-parts') {
        const body = JSON.parse(String(init?.body || '{}'))
        signCalls.push(body.partNumbers)
        const urls: Record<number, string> = {}
        for (const n of body.partNumbers as number[]) {
          urls[n] = `https://r2.test/put?partNumber=${n}`
        }
        return new Response(JSON.stringify({ urls }), { status: 200 })
      }
      if (url === '/api/media/multipart/complete') {
        return new Response(
          JSON.stringify({
            success: true,
            doc: { id: 303, filename: 'videos/300k.mp4', url: 'https://cdn.test/300k.mp4' },
          }),
          { status: 200 },
        )
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }) as typeof fetch

    MockXMLHttpRequest.onSend = (xhr) => {
      const partNum = getPartNumberFromUrl(xhr.url)
      // ~300 KB/s (takes ~3.5s per 1 MB part, well past slowCheckWarmupMs=2000)
      setTimeout(() => xhr.emitProgress(300 * 1024), 1_000)
      setTimeout(() => xhr.emitProgress(600 * 1024), 2_000)
      setTimeout(() => xhr.emitProgress(900 * 1024), 3_000)
      setTimeout(() => {
        xhr.emitProgress(partSize)
        xhr.succeed(`"etag-${partNum}"`)
      }, 3_500)
    }

    const uploadPromise = uploadFileToR2(file, {
      chunkSize: partSize,
      concurrentParts: 1,
      forceDirectR2: true,
      stallTimeoutMs: 5_000,
      slowCheckWarmupMs: 2_000,
      slowWindowMs: 2_000,
      watchdogCheckIntervalMs: 500,
      progressThrottleMs: 0,
    })

    await vi.advanceTimersByTimeAsync(10_000)
    const doc = await uploadPromise

    expect(doc.id).toBe(303)
    expect(MockXMLHttpRequest.instances).toHaveLength(2)
    expect(MockXMLHttpRequest.instances.every((x) => !x.aborted)).toBe(true)
    expect(signCalls).toEqual([[1, 2]])
  })

  it('signs parts in configured batches and re-signs a part after HTTP 403 before retrying', async () => {
    const partSize = 1024 * 1024
    const file = makeFakeFile(5 * partSize, 'batched-403.mp4')
    const signCalls: number[][] = []
    let part3Attempts = 0

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/media/multipart/initiate') {
        return new Response(JSON.stringify({ uploadId: 'u-batch', key: 'videos/batch.mp4' }), {
          status: 200,
        })
      }
      if (url === '/api/media/multipart/sign-parts') {
        const body = JSON.parse(String(init?.body || '{}'))
        signCalls.push(body.partNumbers)
        const urls: Record<number, string> = {}
        for (const n of body.partNumbers as number[]) {
          urls[n] = `https://r2.test/put?partNumber=${n}&batch=${signCalls.length}`
        }
        return new Response(JSON.stringify({ urls }), { status: 200 })
      }
      if (url === '/api/media/multipart/complete') {
        return new Response(
          JSON.stringify({
            success: true,
            doc: { id: 404, filename: 'videos/batch.mp4', url: 'https://cdn.test/batch.mp4' },
          }),
          { status: 200 },
        )
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }) as typeof fetch

    MockXMLHttpRequest.onSend = (xhr) => {
      const partNum = getPartNumberFromUrl(xhr.url)
      queueMicrotask(() => {
        if (partNum === 3) {
          part3Attempts++
          if (part3Attempts === 1) {
            xhr.failHttp(403)
            return
          }
        }
        xhr.emitProgress(partSize)
        xhr.succeed(`"etag-${partNum}"`)
      })
    }

    const uploadPromise = uploadFileToR2(file, {
      chunkSize: partSize,
      concurrentParts: 1,
      signBatchSize: 2,
      forceDirectR2: true,
      retryBaseDelayMs: 50,
    })

    await vi.advanceTimersByTimeAsync(2_000)
    const doc = await uploadPromise

    expect(doc.id).toBe(404)
    expect(part3Attempts).toBe(2)
    expect(signCalls).toEqual([[1, 2], [3, 4], [3], [5]])
  })

  it('aborts all in-flight XHRs immediately on user AbortController.abort() and rejects with AbortError without retrying', async () => {
    const partSize = 1024 * 1024
    const file = makeFakeFile(2 * partSize, 'cancel-me.mp4')
    const signCalls: number[][] = []

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/media/multipart/initiate') {
        return new Response(JSON.stringify({ uploadId: 'u-abort', key: 'videos/abort.mp4' }), {
          status: 200,
        })
      }
      if (url === '/api/media/multipart/sign-parts') {
        const body = JSON.parse(String(init?.body || '{}'))
        signCalls.push(body.partNumbers)
        const urls: Record<number, string> = {}
        for (const n of body.partNumbers as number[]) {
          urls[n] = `https://r2.test/put?partNumber=${n}`
        }
        return new Response(JSON.stringify({ urls }), { status: 200 })
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }) as typeof fetch

    const userController = new AbortController()
    const uploadPromise = uploadFileToR2(
      file,
      {
        chunkSize: partSize,
        concurrentParts: 2,
        forceDirectR2: true,
        retryBaseDelayMs: 50,
      },
      userController.signal,
    )
    const caught = uploadPromise.catch((err) => err)

    await vi.advanceTimersByTimeAsync(50)
    expect(MockXMLHttpRequest.instances).toHaveLength(2)

    userController.abort()
    await vi.advanceTimersByTimeAsync(200)

    const err = await caught
    expect(err?.name).toBe('AbortError')
    expect(MockXMLHttpRequest.instances).toHaveLength(2)
    expect(MockXMLHttpRequest.instances.every((x) => x.aborted)).toBe(true)
    expect(signCalls).toEqual([[1, 2]])
  })
})
