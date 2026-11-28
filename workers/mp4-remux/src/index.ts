import type { Env, RemuxMetadata } from './types'
import { parseRemuxBinary, mapOutputRelToSource } from './remux'

interface R2GetResult {
  body: ReadableStream<Uint8Array> | null
  size?: number
  etag?: string
  arrayBuffer?: () => Promise<ArrayBuffer>
}

/**
 * Retrieves an object or byte-range from R2 using either direct bucket binding or public URL.
 */
async function fetchR2Asset(
  env: Env,
  key: string,
  range?: { offset: number; length?: number },
  preferPublic = false,
): Promise<R2GetResult | null> {
  // 1. Prefer direct R2 bucket binding if configured (small objects only; the binding
  // prefetches data into Worker memory, which is unsafe for large streaming reads)
  if (env.VIDEO_BUCKET && !preferPublic) {
    try {
      const obj = await env.VIDEO_BUCKET.get(key, range ? { range } : undefined)
      if (obj) {
        return {
          body: obj.body,
          size: obj.size,
          etag: obj.httpEtag,
          arrayBuffer: async () => obj.arrayBuffer(),
        }
      }
    } catch (err) {
      console.warn(`[R2 Binding Error] key=${key}:`, err)
    }
  }

  // 2. Fallback to public R2 URL fetch
  const publicBase = (env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '')
  if (!publicBase) {
    throw new Error('R2_PUBLIC_URL or VIDEO_BUCKET binding must be configured in mp4-remux Worker.')
  }
  const fetchUrl = `${publicBase}/${key.replace(/^\/+/, '')}`

  const headers = new Headers()
  if (range) {
    if (range.length !== undefined) {
      headers.set('Range', `bytes=${range.offset}-${range.offset + range.length - 1}`)
    } else {
      headers.set('Range', `bytes=${range.offset}-`)
    }
  }

  const res = await fetch(fetchUrl, { headers })
  if (!res.ok && res.status !== 206) {
    return null
  }

  return {
    body: res.body,
    etag: res.headers.get('ETag') || undefined,
    arrayBuffer: async () => res.arrayBuffer(),
  }
}

/**
 * Loads and parses the .remux.bin sidecar for a given video key.
 */
async function loadRemuxMetadata(env: Env, mp4Key: string): Promise<RemuxMetadata | null> {
  const binKey = mp4Key.replace(/\.mp4$/i, '.remux.bin')
  const asset = await fetchR2Asset(env, binKey)
  if (!asset || !asset.arrayBuffer) return null

  const buf = await asset.arrayBuffer()
  return parseRemuxBinary(buf)
}

/**
 * Resilient, backpressure-aware source stream: reads [start, endInclusive] from R2 in
 * bounded segments and resumes from the exact byte offset if a segment ends early.
 */
function createChunkedR2Stream(
  env: Env,
  key: string,
  start: number,
  endInclusive: number,
  segmentSize = 64 * 1024 * 1024,
): ReadableStream<Uint8Array> {
  let pos = start
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null
  let segEnd = -1 // inclusive end of current segment

  let failures = 0

  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        while (true) {
          if (pos > endInclusive) {
            controller.close()
            return
          }
          try {
            if (!reader) {
              segEnd = Math.min(endInclusive, pos + segmentSize - 1)
              // alternate between public URL and binding on retries
              const res = await fetchR2Asset(
                env,
                key,
                { offset: pos, length: segEnd - pos + 1 },
                failures % 2 === 0,
              )
              if (!res || !res.body) throw new Error(`R2 read failed at offset ${pos}`)
              reader = res.body.getReader()
            }
            const { done, value } = await reader.read()
            if (done) {
              reader = null
              if (pos <= segEnd) throw new Error(`segment ended early at ${pos}/${segEnd}`)
              continue
            }
            failures = 0
            pos += value.byteLength
            controller.enqueue(value)
            return
          } catch (err) {
            try {
              await reader?.cancel()
            } catch {
              // ignore
            }
            reader = null
            if (++failures > 8) {
              controller.error(err)
              return
            }
            await new Promise((r) => setTimeout(r, 150 * failures))
          }
        }
      },
      cancel() {
        return reader?.cancel()
      },
    },
    { highWaterMark: 1 },
  )
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(p: Promise<unknown>): void },
  ): Promise<Response> {
    const url = new URL(request.url)

    // Health check
    if (url.pathname === '/health' || url.pathname === '/ping') {
      return new Response(JSON.stringify({ status: 'ok', service: 'mp4-remux' }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': env.ALLOWED_ORIGINS || '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Range, Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      })
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 })
    }

    // Extract video object key and download filename
    let objectKey: string | null = null
    let downloadFilename = 'video.mp4'

    if (url.pathname.startsWith('/dl/')) {
      objectKey = decodeURIComponent(url.pathname.slice(4))
    } else if (url.searchParams.has('key')) {
      objectKey = url.searchParams.get('key')
    }

    if (url.searchParams.has('filename')) {
      downloadFilename = url.searchParams.get('filename')!
    } else if (objectKey) {
      const baseName = objectKey.split('/').pop() || 'video.mp4'
      downloadFilename = baseName
    }

    if (!objectKey) {
      return new Response('Missing video object key parameter (?key=...)', { status: 400 })
    }

    // Clean up key
    const cleanKey = objectKey.replace(/^\/+/, '')

    // 1. Try to load the .remux.bin sidecar
    const remuxMeta = await loadRemuxMetadata(env, cleanKey)

    // If no remux sidecar exists, fallback to streaming the raw file from R2
    if (!remuxMeta) {
      const rawAsset = await fetchR2Asset(env, cleanKey)
      if (!rawAsset || !rawAsset.body) {
        return new Response('Video file not found', { status: 404 })
      }
      return new Response(rawAsset.body, {
        headers: {
          'Content-Type': 'video/mp4',
          'Access-Control-Allow-Origin': env.ALLOWED_ORIGINS || '*',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(downloadFilename)}"`,
        },
      })
    }

    const totalSize = remuxMeta.totalOutputSize
    const hdrLen = remuxMeta.headerLength

    // 2. Parse Range header
    const rangeHeader = request.headers.get('Range')
    let start = 0
    let end = totalSize - 1
    let isPartial = false

    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const parts = rangeHeader.slice(6).split('-')
      const rawStart = parts[0]?.trim()
      const rawEnd = parts[1]?.trim()

      if (rawStart && rawEnd) {
        start = parseInt(rawStart, 10)
        end = parseInt(rawEnd, 10)
      } else if (rawStart) {
        start = parseInt(rawStart, 10)
        end = totalSize - 1
      } else if (rawEnd) {
        const suffix = parseInt(rawEnd, 10)
        start = Math.max(0, totalSize - suffix)
        end = totalSize - 1
      }

      if (isNaN(start) || isNaN(end) || start < 0 || start > end || start >= totalSize) {
        return new Response(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${totalSize}`,
            'Access-Control-Allow-Origin': env.ALLOWED_ORIGINS || '*',
          },
        })
      }

      if (end >= totalSize) {
        end = totalSize - 1
      }

      isPartial = true
    }

    const contentLength = end - start + 1

    const responseHeaders: Record<string, string> = {
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Length': contentLength.toString(),
      'Content-Disposition': `attachment; filename="${downloadFilename.replace(/["\r\n]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(downloadFilename)}`,
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGINS || '*',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges',
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: `"remux-${remuxMeta.headerLength}-${totalSize}"`,
    }

    if (isPartial) {
      responseHeaders['Content-Range'] = `bytes ${start}-${end}/${totalSize}`
    }

    // If HEAD request, return headers only
    if (request.method === 'HEAD') {
      return new Response(null, {
        status: isPartial ? 206 : 200,
        headers: responseHeaders,
      })
    }

    // 3. Assemble and stream the response
    // Case A: Range falls entirely within the progressive header
    if (end < hdrLen) {
      const slice = remuxMeta.headerBytes.subarray(start, end + 1)
      return new Response(slice, {
        status: isPartial ? 206 : 200,
        headers: responseHeaders,
      })
    }

    // Case B: Range spans header and media, OR media only
    const headerSlice =
      start < hdrLen ? remuxMeta.headerBytes.subarray(start, hdrLen) : null

    const outMediaStart = Math.max(0, start - hdrLen)
    const outMediaEnd = end - hdrLen
    const mediaBytesNeeded = outMediaEnd - outMediaStart + 1

    const { srcOffset: srcStart, skipIdx: initialSkipIdx } = mapOutputRelToSource(
      outMediaStart,
      remuxMeta.skipRanges,
    )
    const { srcOffset: srcEnd } = mapOutputRelToSource(
      outMediaEnd,
      remuxMeta.skipRanges,
    )

    const r2Body = createChunkedR2Stream(env, cleanKey, srcStart, srcEnd)

    const skipRanges = remuxMeta.skipRanges
    const COALESCE = 512 * 1024

    const FixedLengthStreamCtor = (globalThis as any).FixedLengthStream
    const fls = new FixedLengthStreamCtor(contentLength)
    const writer: WritableStreamDefaultWriter<Uint8Array> = fls.writable.getWriter()

    const pump = (async () => {
      const reader = r2Body.getReader()
      let buf = new Uint8Array(COALESCE)
      let fill = 0
      let currentSrc = srcStart
      let skipIdx = initialSkipIdx
      let emitted = 0

      const emit = async (piece: Uint8Array) => {
        let off = 0
        while (off < piece.byteLength) {
          const n = Math.min(COALESCE - fill, piece.byteLength - off)
          buf.set(piece.subarray(off, off + n), fill)
          fill += n
          off += n
          if (fill === COALESCE) {
            await writer.write(buf)
            buf = new Uint8Array(COALESCE)
            fill = 0
          }
        }
      }

      try {
        if (headerSlice && headerSlice.byteLength > 0) await emit(headerSlice)

        while (emitted < mediaBytesNeeded) {
          const { done, value } = await reader.read()
          if (done) break
          let off = 0
          const len = value.byteLength
          while (off < len && emitted < mediaBytesNeeded) {
            if (skipIdx >= skipRanges.length) {
              const take = Math.min(len - off, mediaBytesNeeded - emitted)
              await emit(value.subarray(off, off + take))
              emitted += take
              currentSrc += take
              off += take
              break
            }
            const sk = skipRanges[skipIdx]!
            const skEnd = sk.start + sk.length
            if (currentSrc < sk.start) {
              const take = Math.min(sk.start - currentSrc, len - off, mediaBytesNeeded - emitted)
              await emit(value.subarray(off, off + take))
              emitted += take
              currentSrc += take
              off += take
            } else if (currentSrc < skEnd) {
              const drop = Math.min(skEnd - currentSrc, len - off)
              currentSrc += drop
              off += drop
              if (currentSrc >= skEnd) skipIdx++
            } else {
              skipIdx++
            }
          }
        }
        if (fill > 0) await writer.write(buf.subarray(0, fill))
        await writer.close()
      } catch (err) {
        try {
          await writer.abort(err)
        } catch {
          // ignore
        }
        try {
          await reader.cancel()
        } catch {
          // ignore
        }
      }
    })()
    ctx.waitUntil(pump)

    return new Response(fls.readable, {
      status: isPartial ? 206 : 200,
      headers: responseHeaders,
    })
  },
}
