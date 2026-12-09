import {
  S3Client,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  ListPartsCommand,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { siteConfig } from '@/config/site.config'
import { buildContentDispositionAttachment } from './downloadFilename'
import { formatDeterministicHlsFolderKeyFromName } from './hlsKeys'

export interface R2Config {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  publicUrl: string
}

export function getR2Config(): R2Config {
  const endpoint = process.env.R2_ENDPOINT
  const bucket = process.env.R2_BUCKET
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  const publicUrl = (
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    process.env.R2_PUBLIC_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '')

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Cloudflare R2 is not fully configured (missing R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY)',
    )
  }

  return { endpoint, bucket, accessKeyId, secretAccessKey, publicUrl }
}

let cachedClient: S3Client | null = null

export function getR2S3Client(): S3Client {
  if (cachedClient) return cachedClient
  const config = getR2Config()
  cachedClient = new S3Client({
    region: 'auto',
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  return cachedClient
}

/**
 * Creates a clean, safe R2 storage key while preserving file extension and unique timestamp prefix.
 * Flat format (timestamp-random-name.ext) aligns directly with Payload's filename scheme and generateFileURL.
 */
export function sanitizeR2Key(filename: string): string {
  const ext = filename.includes('.') ? filename.split('.').pop()?.toLowerCase() : ''
  const baseName = filename.replace(/\.[^/.]+$/, '')

  const safeBase =
    baseName
      .replace(/[^\w\d-_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'media-file'

  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const cleanExt = ext ? `.${ext}` : ''
  return `${unique}-${safeBase}${cleanExt}`
}

/**
 * Creates a clean, unique R2 folder prefix for a Single-File HLS video package (e.g. `hls/1794500-ab12c-my-video`).
 */
export function sanitizeHlsFolderKey(folderName: string): string {
  const clean =
    folderName
      .trim()
      .replace(/[/\\]+/g, '-')
      .replace(/[^\w\d-_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'hls-video'

  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  return `hls/${unique}-${clean}`
}

/**
 * Generates a deterministic R2 folder key (`hls/video-<id>`) when the video ID is known
 * so interrupted uploads resume idempotently without leaving orphaned partial folders.
 */
export function formatDeterministicHlsFolderKey(
  videoId?: number | string | null,
  folderName?: string,
): string {
  if (videoId !== undefined && videoId !== null) {
    const cleanId = String(videoId)
      .trim()
      .replace(/[^\w\d-_]/g, '')
    if (cleanId) {
      return `hls/video-${cleanId}`
    }
  }
  const cleanFolderName = typeof folderName === 'string' ? folderName.trim() : ''
  if (cleanFolderName) {
    return formatDeterministicHlsFolderKeyFromName(cleanFolderName)
  }
  return sanitizeHlsFolderKey('hls-video')
}

/**
 * Validates and normalizes an existing HLS folder key (must start with `hls/` and have no traversal segments).
 */
export function validateHlsFolderKey(folderKey: string): string {
  const cleaned = folderKey.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!cleaned.startsWith('hls/') || cleaned.includes('..') || cleaned.length < 5) {
    throw new Error('Invalid HLS folder key')
  }
  return cleaned
}

/**
 * Sanitizes an HLS file basename (e.g. `master.m3u8`, `2160p.mp4`, `720p.m3u8`) without altering relative playlist filenames.
 */
export function sanitizeHlsFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop()?.trim() || ''
  if (!base || base === '.' || base === '..' || base.includes('..')) {
    throw new Error('Invalid HLS filename')
  }
  return base.replace(/\s+/g, '_').replace(/[^\w\d._-]/g, '_')
}

/**
 * Resolves the appropriate Content-Type and Cache-Control headers for HLS assets.
 */
export function getHlsAssetHeaders(filename: string, explicitMimeType?: string): {
  contentType: string
  cacheControl: string
} {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.m3u8')) {
    return {
      contentType: 'application/vnd.apple.mpegurl',
      cacheControl: 'public, max-age=3600',
    }
  }
  if (lower.endsWith('.mp4') || lower.endsWith('.m4s') || lower.endsWith('.bin')) {
    return {
      contentType: explicitMimeType || (lower.endsWith('.bin') ? 'application/octet-stream' : 'video/mp4'),
      cacheControl: 'public, max-age=31536000, immutable',
    }
  }
  if (lower.endsWith('.json')) {
    return {
      contentType: explicitMimeType || 'application/json; charset=utf-8',
      cacheControl: 'public, max-age=3600',
    }
  }
  return {
    contentType: explicitMimeType || 'application/octet-stream',
    cacheControl: 'public, max-age=3600',
  }
}

/**
 * Initiates an S3/R2 Multipart Upload.
 * When `exactKey` is provided (for HLS folder uploads), preserves the folder-prefixed path on R2.
 */
export async function initiateMultipartUpload(params: {
  filename: string
  mimeType: string
  prefix?: string
  exactKey?: string
  cacheControl?: string
}): Promise<{ uploadId: string; key: string; filename: string; publicUrl: string }> {
  const { bucket, publicUrl } = getR2Config()
  const client = getR2S3Client()
  const cleanFilename = sanitizeR2Key(params.filename)
  const storageCfg = (siteConfig as typeof siteConfig & { storage?: { s3Prefix?: string } }).storage
  const configuredPrefix = (storageCfg?.s3Prefix || '').replace(/^\/+|\/+$/g, '')
  const key =
    params.exactKey || (configuredPrefix ? `${configuredPrefix}/${cleanFilename}` : cleanFilename)

  const command = new CreateMultipartUploadCommand({
    Bucket: bucket,
    Key: key,
    ContentType: params.mimeType || 'video/mp4',
    ...(params.cacheControl ? { CacheControl: params.cacheControl } : {}),
    Metadata: {
      originalName: encodeURIComponent(params.filename),
    },
  })

  const res = await client.send(command)
  if (!res.UploadId) {
    throw new Error('Failed to initiate multipart upload on Cloudflare R2.')
  }

  return {
    uploadId: res.UploadId,
    key,
    filename: cleanFilename,
    publicUrl: `${publicUrl.replace(/\/$/, '')}/${key}`,
  }
}

/**
 * Generates a presigned PUT URL for uploading a single small HLS file (e.g. `master.m3u8` or `720p.m3u8`) directly to R2.
 */
export async function signHlsPutUrl(params: {
  key: string
  contentType?: string
  cacheControl?: string
}): Promise<{ uploadUrl: string; key: string; publicUrl: string }> {
  const { bucket, publicUrl } = getR2Config()
  const client = getR2S3Client()
  const defaults = getHlsAssetHeaders(params.key, params.contentType)

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType || defaults.contentType,
    CacheControl: params.cacheControl || defaults.cacheControl,
  })

  const uploadUrl = await getSignedUrl(client as any, command as any, { expiresIn: 3600 })

  return {
    uploadUrl,
    key: params.key,
    publicUrl: `${publicUrl.replace(/\/$/, '')}/${params.key}`,
  }
}

/**
 * Generates presigned PUT URLs for individual multipart parts.
 * Allows client to upload parts directly to R2 in parallel.
 */
export async function signMultipartParts(params: {
  key: string
  uploadId: string
  partNumbers: number[]
}): Promise<{ urls: Record<number, string> }> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()

  const urls: Record<number, string> = {}
  await Promise.all(
    params.partNumbers.map(async (partNumber) => {
      const command = new UploadPartCommand({
        Bucket: bucket,
        Key: params.key,
        UploadId: params.uploadId,
        PartNumber: partNumber,
      })
      // Valid for 1 hour
      const url = await getSignedUrl(client as any, command as any, { expiresIn: 3600 })
      urls[partNumber] = url
    }),
  )

  return { urls }
}

/**
 * Completes an S3/R2 Multipart Upload after all parts are uploaded.
 */
export async function completeMultipartUpload(params: {
  key: string
  uploadId: string
  parts: { PartNumber: number; ETag: string }[]
}): Promise<{ success: boolean; key: string; publicUrl: string }> {
  const { bucket, publicUrl } = getR2Config()
  const client = getR2S3Client()

  // S3 requires parts to be strictly ordered by PartNumber ascending
  const sortedParts = [...params.parts].sort((a, b) => a.PartNumber - b.PartNumber)

  const command = new CompleteMultipartUploadCommand({
    Bucket: bucket,
    Key: params.key,
    UploadId: params.uploadId,
    MultipartUpload: {
      Parts: sortedParts,
    },
  })

  await client.send(command)

  return {
    success: true,
    key: params.key,
    publicUrl: `${publicUrl.replace(/\/$/, '')}/${params.key}`,
  }
}

/**
 * Aborts an active S3/R2 Multipart Upload, cleaning up any stored parts.
 */
export async function abortMultipartUpload(params: {
  key: string
  uploadId: string
}): Promise<{ success: boolean }> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()

  const command = new AbortMultipartUploadCommand({
    Bucket: bucket,
    Key: params.key,
    UploadId: params.uploadId,
  })

  await client.send(command)
  return { success: true }
}

export interface ListedMultipartPart {
  partNumber: number
  etag: string
  size?: number
}

/**
 * Lists already uploaded parts for an in-progress S3/R2 Multipart Upload.
 * Enables seamless resumption after network disconnection, pause, or browser restart.
 */
export async function listMultipartParts(params: {
  key: string
  uploadId: string
}): Promise<{ valid: boolean; parts: ListedMultipartPart[] }> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()

  try {
    const command = new ListPartsCommand({
      Bucket: bucket,
      Key: params.key,
      UploadId: params.uploadId,
      MaxParts: 10000,
    })

    const response = await client.send(command)
    const rawParts = response.Parts || []

    const parts: ListedMultipartPart[] = rawParts
      .filter((p) => p.PartNumber != null && p.ETag != null)
      .map((p) => ({
        partNumber: p.PartNumber!,
        etag: (p.ETag || '').replace(/^"+|"+$/g, ''),
        size: p.Size,
      }))
      .sort((a, b) => a.partNumber - b.partNumber)

    return { valid: true, parts }
  } catch (err: any) {
    // If the upload was aborted, finished, or doesn't exist
    if (
      err.name === 'NoSuchUpload' ||
      err.$metadata?.httpStatusCode === 404 ||
      err.message?.includes('NoSuchUpload')
    ) {
      return { valid: false, parts: [] }
    }
    throw err
  }
}

/**
 * Extracts the R2 object key from a public R2 URL, Payload media path, or raw object key.
 */
export function extractR2KeyFromUrl(urlOrKey?: string | null): string | null {
  if (!urlOrKey || typeof urlOrKey !== 'string') return null
  const trimmed = urlOrKey.trim()
  if (!trimmed) return null

  const bucketName = (process.env.R2_BUCKET || '').trim()
  let rawPath = trimmed

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed)
      rawPath = parsed.pathname
    } catch {
      rawPath = trimmed
    }
  }

  rawPath = rawPath.split('?')[0]?.split('#')[0] || ''
  try {
    rawPath = decodeURIComponent(rawPath)
  } catch {
    // Keep rawPath if malformed URI escape
  }

  rawPath = rawPath.replace(/^\/+/, '')

  if (rawPath.startsWith('api/media/file/')) {
    rawPath = rawPath.slice('api/media/file/'.length)
  } else if (rawPath.startsWith('media/')) {
    rawPath = rawPath.slice('media/'.length)
  }

  if (bucketName && rawPath.startsWith(`${bucketName}/`)) {
    rawPath = rawPath.slice(bucketName.length + 1)
  }

  rawPath = rawPath.replace(/^\/+/, '')
  if (!rawPath || rawPath.includes('..')) return null

  return rawPath
}

/**
 * Generates a presigned GET URL for R2 that overrides Content-Disposition so browsers
 * save cross-origin video downloads with the exact `Video Title - Resolution.mp4` filename.
 */
export async function signDownloadUrl(params: {
  key: string
  downloadFilename: string
  fallbackId?: string | number
  resSuffix?: string | null
  expiresInSeconds?: number
}): Promise<string> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()
  const cleanKey = params.key.replace(/^\/+/, '')

  if (!cleanKey || cleanKey.includes('..')) {
    throw new Error('Invalid R2 object key for download')
  }

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: cleanKey,
    ResponseContentDisposition: buildContentDispositionAttachment(
      params.downloadFilename,
      params.fallbackId,
      params.resSuffix,
    ),
    ResponseContentType: 'video/mp4',
  })

  return getSignedUrl(client as any, command as any, {
    expiresIn: params.expiresInSeconds ?? 3600,
  })
}

/**
 * Lists existing files and byte sizes inside an HLS prefix on R2 (`hls/...`).
 * Returns a lowercase basename -> size map for idempotent preflight checks.
 */
export async function listPrefixObjects(prefix: string): Promise<Record<string, number>> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()
  const cleanPrefix = validateHlsFolderKey(prefix)
  const searchPrefix = `${cleanPrefix}/`

  const files: Record<string, number> = {}
  let continuationToken: string | undefined

  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: searchPrefix,
        ContinuationToken: continuationToken,
      }),
    )

    for (const item of res.Contents || []) {
      if (!item.Key || typeof item.Size !== 'number') continue
      const rel = item.Key.slice(searchPrefix.length)
      const base = rel.split('/').pop()?.trim().toLowerCase()
      if (base) {
        files[base] = item.Size
      }
    }

    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (continuationToken)

  return files
}

/**
 * Deletes all objects inside an HLS folder prefix on R2 (`hls/...`).
 * Used when an editor explicitly chooses to remove an obsolete HLS folder after replacing it.
 */
export async function deletePrefixObjects(prefix: string): Promise<number> {
  const { bucket } = getR2Config()
  const client = getR2S3Client()
  const cleanPrefix = validateHlsFolderKey(prefix)
  const searchPrefix = `${cleanPrefix}/`

  const keysToDelete: string[] = []
  let continuationToken: string | undefined

  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: searchPrefix,
        ContinuationToken: continuationToken,
      }),
    )

    for (const item of res.Contents || []) {
      if (item.Key) {
        keysToDelete.push(item.Key)
      }
    }

    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (continuationToken)

  if (keysToDelete.length === 0) return 0

  let deletedCount = 0
  for (let i = 0; i < keysToDelete.length; i += 1000) {
    const batch = keysToDelete.slice(i, i + 1000)
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: batch.map((Key) => ({ Key })),
          Quiet: true,
        },
      }),
    )
    deletedCount += batch.length
  }

  return deletedCount
}
