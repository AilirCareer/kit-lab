import type { PayloadRequest } from 'payload'
import {
  buildDownloadFilename,
  formatResolutionSuffix,
} from '@/core/storage/downloadFilename'
import type { HlsVariantInfo } from '@/modules/videos/lib/hlsParser'
import { extractR2KeyFromUrl, signDownloadUrl } from '@/core/storage/r2Client'

function parseVariantsField(raw: unknown): HlsVariantInfo[] {
  if (Array.isArray(raw)) return raw as HlsVariantInfo[]
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as HlsVariantInfo[]) : []
    } catch {
      return []
    }
  }
  return []
}

/**
 * Generates a temporary R2 presigned URL with `Content-Disposition: attachment`
 * so downloaded files use `Video Title - Resolution.mp4` on all browsers without
 * proxying gigabytes of video traffic through Next.js / Vercel.
 *
 * Route: GET /api/videos/download?id=<videoId>&q=<qualityOrResolution>
 */
export const downloadVideoHandler = async (req: PayloadRequest): Promise<Response> => {
  try {
    const url = new URL(req.url || '', 'http://localhost')
    const rawId = (url.searchParams.get('id') || '').trim()
    const rawQuality = (url.searchParams.get('q') || '').trim()

    if (!rawId) {
      return Response.json({ error: 'Missing video id parameter' }, { status: 400 })
    }

    const normalizedId = /^\d+$/.test(rawId) ? Number(rawId) : rawId

    let video: any = null
    try {
      video = await req.payload.findByID({
        collection: 'videos',
        id: normalizedId,
        depth: 1,
        overrideAccess: false,
        user: req.user,
        req,
      })
    } catch {
      video = null
    }

    if (!video) {
      return Response.json({ error: 'Video not found' }, { status: 404 })
    }

    const title = String(video.title || video.slug || `video-${video.id}`).trim()
    let objectKey: string | null = null
    let resSuffix: string | null = null
    let downloadFilename = buildDownloadFilename(title, video.quality, video.resolution)

    // 1. Prefer HLS variant MP4 when video uses HLS (or external/mp4 not forced)
    if (video.videoSourceType !== 'mp4' && video.videoSourceType !== 'external') {
      const variants = parseVariantsField(video.hlsStream?.variants)
      if (variants.length > 0) {
        const sortedVariants = [...variants].sort((a, b) => (b.height || 0) - (a.height || 0))
        const targetQuery = rawQuality.toLowerCase()
        const targetRes = formatResolutionSuffix(rawQuality)

        const matched = targetQuery
          ? sortedVariants.find((v) => {
              const vQual = String(v.quality || '').toLowerCase()
              const vSuffix = formatResolutionSuffix(v.height || v.quality, v.resolution)
              const vHeightStr = v.height ? `${v.height}p` : ''
              return (
                vQual === targetQuery ||
                vHeightStr.toLowerCase() === targetQuery ||
                (vSuffix && vSuffix.toLowerCase() === targetQuery) ||
                (targetRes && vSuffix && vSuffix.toLowerCase() === targetRes.toLowerCase())
              )
            }) || sortedVariants[0]
          : sortedVariants[0]

        if (matched) {
          objectKey = extractR2KeyFromUrl(matched.mp4Url)
          if (!objectKey && video.hlsStream?.folderKey && matched.mp4Filename) {
            const folderKey = String(video.hlsStream.folderKey).replace(/^\/+|\/+$/g, '')
            objectKey = extractR2KeyFromUrl(`${folderKey}/${matched.mp4Filename}`)
          }
          resSuffix = formatResolutionSuffix(matched.height || matched.quality, matched.resolution)
          downloadFilename = buildDownloadFilename(
            title,
            matched.height || matched.quality,
            matched.resolution,
          )
        }
      }
    }

    // 2. Fallback to linked single-MP4 Media file
    if (!objectKey && video.videoFile) {
      const vf = video.videoFile
      let mediaDoc = typeof vf === 'object' && vf !== null ? vf : null
      if (!mediaDoc && (typeof vf === 'number' || typeof vf === 'string')) {
        try {
          mediaDoc = await req.payload.findByID({
            collection: 'media',
            id: vf,
            depth: 0,
            overrideAccess: false,
            user: req.user,
            req,
          })
        } catch {
          mediaDoc = null
        }
      }

      if (mediaDoc) {
        objectKey =
          extractR2KeyFromUrl(mediaDoc.filename) || extractR2KeyFromUrl(mediaDoc.url)
        resSuffix = formatResolutionSuffix(video.quality, video.resolution)
        downloadFilename = buildDownloadFilename(title, video.quality, video.resolution)
      }
    }

    if (!objectKey) {
      return Response.json(
        { error: 'No downloadable video file is available for this entry' },
        { status: 404 },
      )
    }

    // 3. If video is an HLS variant and Remux Worker is configured, route download to the Worker
    // so it assembles progressive MP4 with moov atom on-the-fly (enabling seeking in Windows Media Player).
    const remuxWorkerUrl =
      process.env.REMUX_WORKER_URL ||
      process.env.NEXT_PUBLIC_REMUX_WORKER_URL ||
      ''

    const isHlsVariant = video.videoSourceType !== 'mp4' && video.videoSourceType !== 'external'
    if (isHlsVariant && remuxWorkerUrl && remuxWorkerUrl.trim()) {
      const cleanWorkerBase = remuxWorkerUrl.trim().replace(/\/+$/, '')
      const workerDownloadUrl = `${cleanWorkerBase}/dl?key=${encodeURIComponent(objectKey)}&filename=${encodeURIComponent(downloadFilename)}`

      return new Response(null, {
        status: 302,
        headers: {
          Location: workerDownloadUrl,
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      })
    }

    const signedUrl = await signDownloadUrl({
      key: objectKey,
      downloadFilename,
      fallbackId: video.id,
      resSuffix,
      expiresInSeconds: 3600,
    })

    return new Response(null, {
      status: 302,
      headers: {
        Location: signedUrl,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    })
  } catch (err: any) {
    console.error('[downloadVideoHandler] error:', err)
    return Response.json(
      { error: err?.message || 'Failed to prepare video download' },
      { status: 500 },
    )
  }
}
