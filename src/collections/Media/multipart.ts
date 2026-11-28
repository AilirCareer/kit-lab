import type { PayloadRequest } from 'payload'
import {
  initiateMultipartUpload,
  signMultipartParts,
  completeMultipartUpload,
  abortMultipartUpload,
  listMultipartParts,
  sanitizeHlsFolderKey,
  validateHlsFolderKey,
  sanitizeHlsFilename,
  getHlsAssetHeaders,
  signHlsPutUrl,
} from '@/core/storage/r2Client'

export const checkDuplicatesBatchHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { items, folder } = body || {}
  if (!Array.isArray(items) || items.length === 0) {
    return Response.json({ duplicates: {} })
  }

  const validSizes = Array.from(
    new Set(
      items
        .map((i: any) => Number(i?.filesize))
        .filter((s: number) => Number.isFinite(s) && s > 0),
    ),
  )

  if (validSizes.length === 0) {
    return Response.json({ duplicates: {} })
  }

  try {
    // Fetch potential matches in one batch query
    const found = await req.payload.find({
      collection: 'media',
      where: {
        filesize: {
          in: validSizes,
        },
      },
      limit: 1000,
      depth: 0,
      req,
    })

    const foundDocs = found.docs || []
    const duplicates: Record<
      string,
      {
        doc: any
        matchReason: string
      }
    > = {}

    const targetFolderNum =
      folder != null && folder !== '' && folder !== 'none' && folder !== 'all' && !isNaN(Number(folder))
        ? Number(folder)
        : null

    for (const item of items) {
      const clientId = String(item.clientId || item.id || item.filename)
      const sizeNumber = Number(item.filesize)
      const filename = typeof item.filename === 'string' ? item.filename.trim() : ''
      if (!sizeNumber || !filename) continue

      const cleanBase = filename.replace(/\.[^/.]+$/, '').trim().toLowerCase()

      // Look for a matching doc in foundDocs
      const matched = foundDocs.find((doc: any) => {
        if (Number(doc.filesize) !== sizeNumber) return false

        const docFilename = (doc.filename || '').toLowerCase()
        const docAlt = (doc.alt || '').toLowerCase()

        // Exact filename match
        if (docFilename === filename.toLowerCase()) return true
        if (docAlt === filename.toLowerCase()) return true

        // Base name match
        if (cleanBase.length > 2) {
          if (docFilename.includes(cleanBase)) return true
          if (docAlt === cleanBase || docAlt.includes(cleanBase)) return true
        }

        // Exact size match for large files (> 5MB)
        if (sizeNumber > 5 * 1024 * 1024) {
          return true
        }

        return false
      })

      if (matched) {
        duplicates[clientId] = {
          doc: matched,
          matchReason: sizeNumber > 5 * 1024 * 1024 ? 'size_or_name' : 'name_and_size',
        }

        // Auto-assign folder if the existing file had no folder and user is uploading into a folder
        if (targetFolderNum !== null && matched.folder == null) {
          req.payload
            .update({
              collection: 'media',
              id: matched.id,
              data: {
                folder: targetFolderNum,
              },
              req,
            })
            .then((updated) => {
              matched.folder = targetFolderNum
            })
            .catch(() => {})
        }
      }
    }

    return Response.json({
      success: true,
      duplicates,
      duplicateCount: Object.keys(duplicates).length,
    })
  } catch (err: any) {
    req.payload.logger.error(`[Media Check Duplicates Batch Error]: ${err.message}`)
    return Response.json({ duplicates: {}, error: err.message }, { status: 500 })
  }
}

export const checkDuplicateHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { filename, filesize } = body || {}
  const sizeNumber = Number(filesize)

  if (!sizeNumber || sizeNumber <= 0 || !filename || typeof filename !== 'string') {
    return Response.json({ exists: false })
  }

  const cleanBase = filename.replace(/\.[^/.]+$/, '').trim()

  try {
    // 1. Primary check: exact filesize + matching filename or alt
    const found = await req.payload.find({
      collection: 'media',
      where: {
        and: [
          { filesize: { equals: sizeNumber } },
          {
            or: [
              { filename: { equals: filename } },
              { filename: { contains: cleanBase } },
              { alt: { equals: filename } },
              { alt: { equals: cleanBase } },
            ],
          },
        ],
      },
      limit: 1,
      depth: 0,
      req,
    })

    if (found.docs.length > 0) {
      return Response.json({
        exists: true,
        doc: found.docs[0],
        matchReason: 'size_and_name',
      })
    }

    // 2. Large files (> 5MB) with exact byte size match
    if (sizeNumber > 5 * 1024 * 1024) {
      const exactSizeMatch = await req.payload.find({
        collection: 'media',
        where: {
          filesize: { equals: sizeNumber },
        },
        limit: 1,
        depth: 0,
        req,
      })

      if (exactSizeMatch.docs.length > 0) {
        return Response.json({
          exists: true,
          doc: exactSizeMatch.docs[0],
          matchReason: 'exact_size',
        })
      }
    }

    return Response.json({ exists: false })
  } catch (err: any) {
    req.payload.logger.error(`[Media Check Duplicate Error]: ${err.message}`)
    return Response.json({ exists: false, error: err.message })
  }
}

export const initiateMultipartHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { filename, mimeType, prefix, filesize, force, hlsFolderKey } = body || {}

  if (!filename || typeof filename !== 'string') {
    return Response.json({ error: 'Missing or invalid filename' }, { status: 400 })
  }

  let exactKey: string | undefined
  let resolvedMimeType = typeof mimeType === 'string' ? mimeType : 'video/mp4'
  let cacheControl: string | undefined

  if (typeof hlsFolderKey === 'string' && hlsFolderKey.trim()) {
    try {
      const cleanFolderKey = validateHlsFolderKey(hlsFolderKey)
      const cleanFilename = sanitizeHlsFilename(filename)
      exactKey = `${cleanFolderKey}/${cleanFilename}`
      const headers = getHlsAssetHeaders(cleanFilename, resolvedMimeType)
      resolvedMimeType = headers.contentType
      cacheControl = headers.cacheControl
    } catch (err: any) {
      return Response.json({ error: err?.message || 'Invalid HLS folder or filename' }, { status: 400 })
    }
  }

  const sizeNumber = Number(filesize)

  // Automated duplicate detection: If not forced, not an HLS folder upload, and file with exact size and name exists, return existing doc
  if (!exactKey && !force && sizeNumber > 0) {
    const cleanBase = filename.replace(/\.[^/.]+$/, '').trim()
    try {
      const found = await req.payload.find({
        collection: 'media',
        where: {
          and: [
            { filesize: { equals: sizeNumber } },
            {
              or: [
                { filename: { equals: filename } },
                { filename: { contains: cleanBase } },
                { alt: { equals: filename } },
                { alt: { equals: cleanBase } },
              ],
            },
          ],
        },
        limit: 1,
        depth: 0,
        req,
      })

      if (found.docs.length > 0) {
        return Response.json({
          alreadyExists: true,
          doc: found.docs[0],
        })
      }

      if (sizeNumber > 5 * 1024 * 1024) {
        const exactSizeMatch = await req.payload.find({
          collection: 'media',
          where: {
            filesize: { equals: sizeNumber },
          },
          limit: 1,
          depth: 0,
          req,
        })

        if (exactSizeMatch.docs.length > 0) {
          return Response.json({
            alreadyExists: true,
            doc: exactSizeMatch.docs[0],
          })
        }
      }
    } catch (checkErr: any) {
      req.payload.logger.warn(`[Duplicate Precheck Warn]: ${checkErr.message}`)
    }
  }

  try {
    const result = await initiateMultipartUpload({
      filename,
      mimeType: resolvedMimeType,
      prefix: typeof prefix === 'string' ? prefix : 'videos',
      exactKey,
      cacheControl,
    })

    return Response.json(result)
  } catch (err: any) {
    req.payload.logger.error(`[R2 Multipart Initiate Error]: ${err.message}`)
    return Response.json(
      { error: err.message || 'Failed to initiate multipart upload' },
      { status: 500 },
    )
  }
}

export const signPartsHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { key, uploadId, partNumbers } = body || {}

  if (!key || typeof key !== 'string' || !uploadId || typeof uploadId !== 'string') {
    return Response.json({ error: 'Missing key or uploadId' }, { status: 400 })
  }

  if (!Array.isArray(partNumbers) || partNumbers.length === 0) {
    return Response.json({ error: 'Missing or empty partNumbers' }, { status: 400 })
  }

  // Validate partNumbers are positive integers up to 10000
  const validPartNumbers = partNumbers
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10000)

  if (validPartNumbers.length === 0) {
    return Response.json({ error: 'No valid part numbers provided' }, { status: 400 })
  }

  try {
    const result = await signMultipartParts({
      key,
      uploadId,
      partNumbers: validPartNumbers,
    })

    return Response.json(result)
  } catch (err: any) {
    req.payload.logger.error(`[R2 Multipart Sign Parts Error]: ${err.message}`)
    return Response.json(
      { error: err.message || 'Failed to sign multipart parts' },
      { status: 500 },
    )
  }
}

export const completeMultipartHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const {
    key,
    uploadId,
    parts,
    filename,
    filesize,
    mimeType,
    alt,
    folder,
    skipMediaRegistration,
  } = body || {}

  if (!key || !uploadId || !Array.isArray(parts) || parts.length === 0) {
    return Response.json({ error: 'Missing key, uploadId, or parts array' }, { status: 400 })
  }

  try {
    // 1. Complete Multipart Upload on R2
    const completeResult = await completeMultipartUpload({
      key,
      uploadId,
      parts,
    })

    if (skipMediaRegistration === true) {
      return Response.json({
        success: true,
        key: completeResult.key,
        publicUrl: completeResult.publicUrl,
      })
    }

    // 2. Register media in Payload CMS
    // Important: DO NOT pass `url` in `data`. When `url` is passed in `data`, Payload's safeFetch
    // treats it as an external file to download into server memory.
    // Instead, Payload's storage-s3 beforeChange hook automatically generates `doc.url`.
    const sizeNumber = Number(filesize) || 0
    const targetFolder =
      folder != null && folder !== '' && folder !== 'none' && folder !== 'all'
        ? Number(folder)
        : undefined

    const doc = await req.payload.create({
      collection: 'media',
      req,
      context: {
        skipCloudStorage: true,
      },
      data: {
        filename: key,
        filesize: sizeNumber,
        mimeType: typeof mimeType === 'string' ? mimeType : 'video/mp4',
        alt: typeof alt === 'string' && alt.trim() ? alt.trim() : filename || key,
        sourceUrl: completeResult.publicUrl,
        folder: targetFolder,
      },
    })

    return Response.json({
      success: true,
      doc: {
        ...doc,
        url: doc.url || completeResult.publicUrl,
      },
      publicUrl: completeResult.publicUrl,
    })
  } catch (err: any) {
    req.payload.logger.error(`[R2 Multipart Complete Error]: ${err.message}`)
    return Response.json(
      { error: err.message || 'Failed to complete multipart upload' },
      { status: 500 },
    )
  }
}

export const abortMultipartHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { key, uploadId } = body || {}

  if (!key || !uploadId) {
    return Response.json({ error: 'Missing key or uploadId' }, { status: 400 })
  }

  try {
    await abortMultipartUpload({ key, uploadId })
    return Response.json({ success: true })
  } catch (err: any) {
    req.payload.logger.error(`[R2 Multipart Abort Error]: ${err.message}`)
    return Response.json(
      { error: err.message || 'Failed to abort multipart upload' },
      { status: 500 },
    )
  }
}

export const listPartsHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { key, uploadId } = body || {}

  if (!key || typeof key !== 'string' || !uploadId || typeof uploadId !== 'string') {
    return Response.json({ error: 'Missing key or uploadId' }, { status: 400 })
  }

  try {
    const result = await listMultipartParts({ key, uploadId })
    return Response.json(result)
  } catch (err: any) {
    req.payload.logger.error(`[R2 Multipart List Parts Error]: ${err.message}`)
    return Response.json(
      { error: err.message || 'Failed to list multipart parts' },
      { status: 500 },
    )
  }
}

export const signHlsFileHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { action, folderName, hlsFolderKey, filename, mimeType } = body || {}

  try {
    if (action === 'create-folder') {
      const folderKey = sanitizeHlsFolderKey(
        typeof folderName === 'string' && folderName.trim() ? folderName : 'hls-video',
      )

      if (typeof filename === 'string' && filename.trim()) {
        const cleanFilename = sanitizeHlsFilename(filename)
        const key = `${folderKey}/${cleanFilename}`
        const headers = getHlsAssetHeaders(
          cleanFilename,
          typeof mimeType === 'string' ? mimeType : undefined,
        )
        const signed = await signHlsPutUrl({
          key,
          contentType: headers.contentType,
          cacheControl: headers.cacheControl,
        })
        return Response.json({ folderKey, ...signed })
      }

      return Response.json({ folderKey })
    }

    if (
      typeof hlsFolderKey !== 'string' ||
      !hlsFolderKey.trim() ||
      typeof filename !== 'string' ||
      !filename.trim()
    ) {
      return Response.json({ error: 'Missing hlsFolderKey or filename' }, { status: 400 })
    }

    const cleanFolderKey = validateHlsFolderKey(hlsFolderKey)
    const cleanFilename = sanitizeHlsFilename(filename)
    const key = `${cleanFolderKey}/${cleanFilename}`
    const headers = getHlsAssetHeaders(
      cleanFilename,
      typeof mimeType === 'string' ? mimeType : undefined,
    )

    const signed = await signHlsPutUrl({
      key,
      contentType: headers.contentType,
      cacheControl: headers.cacheControl,
    })

    return Response.json({
      folderKey: cleanFolderKey,
      ...signed,
    })
  } catch (err: any) {
    req.payload.logger.error(`[R2 HLS Sign File Error]: ${err?.message || err}`)
    return Response.json(
      { error: err?.message || 'Failed to sign HLS upload URL' },
      { status: 500 },
    )
  }
}

