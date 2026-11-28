import type { PayloadRequest } from 'payload'
import { isAdminOrEditor } from '@/core/access/isAdminOrEditor'
import { formatDurationSecondsToHms, type HlsVariantInfo } from '@/modules/videos/lib/hlsParser'
import {
  deletePrefixObjects,
  formatDeterministicHlsFolderKey,
  listPrefixObjects,
  sanitizeHlsFolderKey,
  validateHlsFolderKey,
} from '@/core/storage/r2Client'
import {
  cleanHlsFolderTitle,
  findBestMatchingVideo,
  formatDeterministicHlsFolderKeyFromName,
} from '@/modules/videos/lib/videoHlsMatcher'
import { toVideoSlug } from '@/modules/videos/lib/videoSlug'

const VALID_SELECT_QUALITIES = new Set([
  '4K',
  '1440p',
  '1080p',
  '720p',
  '480p',
  '360p',
  '240p',
] as const)

type ValidVideoQuality = '4K' | '1440p' | '1080p' | '720p' | '480p' | '360p' | '240p'

function extractMediaId(value: unknown): number | string | null {
  if (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) {
    return value
  }
  if (value && typeof value === 'object' && 'id' in value && (value as any).id != null) {
    return (value as any).id
  }
  return null
}

async function resolveVideoCandidates(req: PayloadRequest): Promise<any[]> {
  const docs: any[] = []
  let page = 1
  while (page <= 20) {
    const result = await req.payload.find({
      collection: 'videos',
      limit: 500,
      page,
      depth: 0,
      draft: true,
      overrideAccess: false,
      user: req.user,
      req,
    })
    docs.push(...(result.docs || []))
    if (!result.hasNextPage) break
    page++
  }
  return docs
}

function getExistingValidHlsFolderKey(doc: any): string | null {
  const raw = typeof doc?.hlsStream?.folderKey === 'string' ? doc.hlsStream.folderKey.trim() : ''
  if (!raw.startsWith('hls/')) return null
  try {
    return validateHlsFolderKey(raw)
  } catch {
    return null
  }
}

async function findMatchingVideoWithMediaFallback(
  req: PayloadRequest,
  folderName: string,
  folderKey: string,
  candidates: any[],
): Promise<any | null> {
  const directMatch = findBestMatchingVideo(folderName, folderKey, candidates)
  if (directMatch) return directMatch

  const mediaIds = Array.from(
    new Set(
      candidates
        .map((doc) => extractMediaId(doc.videoFile))
        .filter((id): id is number | string => id !== null),
    ),
  )

  if (mediaIds.length === 0) return null

  const mediaRes = await req.payload.find({
    collection: 'media',
    where: {
      id: {
        in: mediaIds,
      },
    },
    limit: mediaIds.length,
    depth: 0,
    overrideAccess: false,
    user: req.user,
    req,
  })

  const mediaMap = new Map<string, any>()
  for (const m of mediaRes.docs || []) {
    mediaMap.set(String(m.id), m)
  }

  const hydrated = candidates.map((doc) => {
    const mediaId = extractMediaId(doc.videoFile)
    if (mediaId === null) return doc
    return {
      ...doc,
      videoFile: mediaMap.get(String(mediaId)) ?? doc.videoFile,
    }
  })

  return findBestMatchingVideo(folderName, folderKey, hydrated)
}

export const matchVideoHlsHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const url = new URL(req.url || '', 'http://localhost')
    const folderName = (url.searchParams.get('folderName') || '').trim()
    const folderKey = (url.searchParams.get('folderKey') || '').trim()

    if (!folderName && !folderKey) {
      return Response.json({ error: 'folderName or folderKey is required' }, { status: 400 })
    }

    const parsedTitle = cleanHlsFolderTitle(folderName)
    const candidates = await resolveVideoCandidates(req)
    const matched = await findMatchingVideoWithMediaFallback(req, folderName, folderKey, candidates)

    if (!matched) {
      return Response.json({
        matched: false,
        cleanTitle: parsedTitle.cleanTitle,
        video: null,
      })
    }

    let oldMp4Filename: string | null = null
    const oldMediaId = extractMediaId(matched.videoFile)
    if (matched.videoFile && typeof matched.videoFile === 'object') {
      oldMp4Filename = (matched.videoFile as any).filename || (matched.videoFile as any).alt || null
    } else if (oldMediaId !== null) {
      try {
        const mediaDoc = await req.payload.findByID({
          collection: 'media',
          id: oldMediaId,
          depth: 0,
          overrideAccess: false,
          user: req.user,
          req,
        })
        oldMp4Filename = mediaDoc?.filename || mediaDoc?.alt || null
      } catch {
        oldMp4Filename = null
      }
    }

    return Response.json({
      matched: true,
      cleanTitle: parsedTitle.cleanTitle,
      video: {
        id: matched.id,
        title: matched.title,
        slug: matched.slug,
        videoSourceType: matched.videoSourceType || 'mp4',
        hasOldMp4: Boolean(oldMediaId),
        oldMp4Filename,
      },
    })
  } catch (err: any) {
    console.error('[matchVideoHlsHandler] error:', err)
    return Response.json(
      { error: err?.message || 'Failed to match HLS folder to video' },
      { status: 500 },
    )
  }
}

export const hlsPreflightHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { videoId, folderName = '', folderKey = '', allowAutoMatch = true } = body || {}

  try {
    let matchedVideoId: number | string | null =
      videoId !== undefined && videoId !== null && String(videoId).trim() !== ''
        ? /^\d+$/.test(String(videoId).trim())
          ? Number(String(videoId).trim())
          : String(videoId).trim()
        : null

    let resolvedFolderKey: string
    const trimmedFolderName = typeof folderName === 'string' ? folderName.trim() : ''

    if (typeof folderKey === 'string' && folderKey.trim().startsWith('hls/')) {
      resolvedFolderKey = validateHlsFolderKey(folderKey)
    } else if (matchedVideoId !== null) {
      let existingFolderKey: string | null = null
      try {
        const existingDoc = await req.payload.findByID({
          collection: 'videos',
          id: matchedVideoId,
          depth: 0,
          draft: true,
          overrideAccess: false,
          user: req.user,
          req,
        })
        existingFolderKey = getExistingValidHlsFolderKey(existingDoc)
      } catch {
        existingFolderKey = null
      }
      resolvedFolderKey =
        existingFolderKey || formatDeterministicHlsFolderKey(matchedVideoId, trimmedFolderName)
    } else if (allowAutoMatch !== false && trimmedFolderName) {
      const candidates = await resolveVideoCandidates(req)
      const deterministicLookupKey = formatDeterministicHlsFolderKeyFromName(trimmedFolderName)
      const matched = await findMatchingVideoWithMediaFallback(
        req,
        trimmedFolderName,
        deterministicLookupKey,
        candidates,
      )
      if (matched) {
        matchedVideoId = matched.id
        resolvedFolderKey =
          getExistingValidHlsFolderKey(matched) ||
          formatDeterministicHlsFolderKey(matched.id, trimmedFolderName)
      } else {
        resolvedFolderKey = deterministicLookupKey
      }
    } else if (trimmedFolderName) {
      const candidateKey = formatDeterministicHlsFolderKeyFromName(trimmedFolderName)
      const existingByFolderKey = await req.payload.find({
        collection: 'videos',
        where: { 'hlsStream.folderKey': { equals: candidateKey } },
        limit: 1,
        depth: 0,
        draft: true,
        overrideAccess: false,
        user: req.user,
        req,
      })
      resolvedFolderKey =
        (existingByFolderKey.docs?.length ?? 0) > 0
          ? sanitizeHlsFolderKey(trimmedFolderName)
          : candidateKey
    } else {
      resolvedFolderKey = sanitizeHlsFolderKey('hls-video')
    }

    const existingFiles = await listPrefixObjects(resolvedFolderKey)

    return Response.json({
      folderKey: resolvedFolderKey,
      existingFiles,
      matchedVideoId,
    })
  } catch (err: any) {
    console.error('[hlsPreflightHandler] error:', err)
    return Response.json(
      { error: err?.message || 'Failed to preflight HLS upload folder' },
      { status: 500 },
    )
  }
}

export const replaceVideoHlsHandler = async (req: PayloadRequest): Promise<Response> => {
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
    videoId,
    folderName = '',
    folderKey = '',
    titleOverride,
    masterUrl,
    maxQuality,
    variants,
    durationSeconds,
    unlinkOldMp4 = true,
    deleteOldMp4 = false,
    createIfMissing = false,
    allowAutoMatch = true,
  } = body || {}

  if (!masterUrl || typeof masterUrl !== 'string') {
    return Response.json({ error: 'masterUrl is required' }, { status: 400 })
  }
  if (!folderKey || typeof folderKey !== 'string') {
    return Response.json({ error: 'folderKey is required' }, { status: 400 })
  }

  try {
    const variantList: HlsVariantInfo[] = Array.isArray(variants) ? variants : []
    const topVariant = variantList[0]
    const resolvedMaxQuality =
      (typeof maxQuality === 'string' && maxQuality.trim()) || topVariant?.quality || '720p'

    const parsedTitle = cleanHlsFolderTitle(folderName || folderKey)
    const parsedDuration = Number(durationSeconds)
    const cleanFolderKey = folderKey.trim()

    const hlsUpdateData: Record<string, unknown> = {
      videoSourceType: 'hls',
      hlsStream: {
        masterUrl: masterUrl.trim(),
        folderKey: cleanFolderKey,
        maxQuality: resolvedMaxQuality,
        variants: variantList,
      },
    }

    if (Number.isFinite(parsedDuration) && parsedDuration > 0) {
      const roundedDuration = Math.round(parsedDuration)
      hlsUpdateData.duration = roundedDuration
      hlsUpdateData.durationFormatted = formatDurationSecondsToHms(roundedDuration)
    }

    if (topVariant) {
      if (VALID_SELECT_QUALITIES.has(topVariant.quality as ValidVideoQuality)) {
        hlsUpdateData.quality = topVariant.quality
      }
      if (topVariant.resolution) {
        hlsUpdateData.resolution = topVariant.resolution
      }
      if (topVariant.bandwidth && Number.isFinite(topVariant.bandwidth)) {
        hlsUpdateData.bitrate = Math.round(topVariant.bandwidth / 1000)
      }
    }

    let target: any = null

    if (videoId !== undefined && videoId !== null && String(videoId).trim() !== '') {
      const normalizedId =
        typeof videoId === 'string' && /^\d+$/.test(videoId.trim())
          ? Number(videoId.trim())
          : videoId
      target = await req.payload.findByID({
        collection: 'videos',
        id: normalizedId,
        depth: 0,
        draft: true,
        overrideAccess: false,
        user: req.user,
        req,
      })
    } else if (allowAutoMatch !== false) {
      const candidates = await resolveVideoCandidates(req)
      target = await findMatchingVideoWithMediaFallback(req, folderName, folderKey, candidates)
    }

    if (target) {
      const oldMediaId = extractMediaId(target.videoFile)
      const prevFolderKey =
        typeof target.hlsStream?.folderKey === 'string' && target.hlsStream.folderKey.trim()
          ? target.hlsStream.folderKey.trim()
          : null
      const oldFolderKey =
        prevFolderKey && prevFolderKey !== cleanFolderKey ? prevFolderKey : null

      const updatePayload: Record<string, unknown> = {
        ...hlsUpdateData,
        ...(unlinkOldMp4 !== false ? { videoFile: null } : {}),
      }

      const updated = await req.payload.update({
        collection: 'videos',
        id: target.id,
        overrideAccess: false,
        user: req.user,
        req,
        data: updatePayload as any,
      })

      let deletedOldMp4 = false
      if (deleteOldMp4 && oldMediaId !== null) {
        try {
          const otherRefs = await req.payload.find({
            collection: 'videos',
            where: {
              and: [
                { videoFile: { equals: oldMediaId } },
                { id: { not_equals: target.id } },
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: false,
            user: req.user,
            req,
          })

          if ((otherRefs.totalDocs ?? otherRefs.docs?.length ?? 0) === 0) {
            await req.payload.delete({
              collection: 'media',
              id: oldMediaId,
              overrideAccess: false,
              user: req.user,
              req,
            })
            deletedOldMp4 = true
          }
        } catch (delErr) {
          console.warn('[replaceVideoHlsHandler] Could not delete old MP4 media:', delErr)
        }
      }

      return Response.json({
        success: true,
        action: 'replaced',
        video: {
          id: updated.id,
          title: updated.title,
          slug: updated.slug,
          maxQuality: resolvedMaxQuality,
          masterUrl: masterUrl.trim(),
          folderKey: cleanFolderKey,
        },
        oldMediaId,
        oldFolderKey,
        deletedOldMp4,
      })
    }

    if (createIfMissing !== true) {
      return Response.json(
        {
          error: `لم يتم العثور على فيديو مطابق للمجلد "${folderName || folderKey}".`,
        },
        { status: 404 },
      )
    }

    const baseTitle =
      (typeof titleOverride === 'string' && titleOverride.trim()) ||
      parsedTitle.cleanTitle ||
      parsedTitle.rawTitle ||
      cleanFolderKey.replace(/^hls\//, '')
    let slug = toVideoSlug(baseTitle)
    if (!slug || slug === 'فيديو') {
      slug = cleanFolderKey.replace(/^hls\//, '') || `video-${Date.now()}`
    }

    const existingSlug = await req.payload.find({
      collection: 'videos',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: false,
      user: req.user,
      req,
    })
    if ((existingSlug.docs?.length ?? 0) > 0) {
      slug = `${slug}-${Date.now().toString(36)}`
    }

    const created = await req.payload.create({
      collection: 'videos',
      overrideAccess: false,
      draft: true,
      user: req.user,
      req,
      data: {
        title: baseTitle,
        slug,
        generateSlug: false,
        _status: 'draft',
        ...(parsedTitle.episodeNumber !== undefined
          ? { episodeNumber: parsedTitle.episodeNumber }
          : {}),
        ...(parsedTitle.partNumber !== undefined ? { partNumber: parsedTitle.partNumber } : {}),
        ...hlsUpdateData,
      } as any,
    })

    return Response.json({
      success: true,
      action: 'created',
      video: {
        id: created.id,
        title: created.title,
        slug: created.slug,
        maxQuality: resolvedMaxQuality,
        masterUrl: masterUrl.trim(),
        folderKey: cleanFolderKey,
      },
      oldMediaId: null,
      oldFolderKey: null,
      deletedOldMp4: false,
    })
  } catch (err: any) {
    console.error('[replaceVideoHlsHandler] error:', err)
    return Response.json(
      { error: err?.message || 'Failed to replace video with HLS' },
      { status: 500 },
    )
  }
}

export const cleanupOldSourceHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!isAdminOrEditor({ req } as any)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { videoId, oldMediaId, oldFolderKey } = body || {}

  try {
    let deletedMedia = false
    let skippedMediaReason: string | null = null
    let deletedHlsObjects = 0

    let targetVideo: any = null
    if (videoId !== undefined && videoId !== null && String(videoId).trim() !== '') {
      const normalizedId =
        typeof videoId === 'string' && /^\d+$/.test(videoId.trim())
          ? Number(videoId.trim())
          : videoId
      targetVideo = await req.payload.findByID({
        collection: 'videos',
        id: normalizedId,
        depth: 0,
        overrideAccess: false,
        user: req.user,
        req,
      })
    }

    if (oldMediaId !== undefined && oldMediaId !== null && String(oldMediaId).trim() !== '') {
      const normalizedMediaId =
        typeof oldMediaId === 'string' && /^\d+$/.test(oldMediaId.trim())
          ? Number(oldMediaId.trim())
          : oldMediaId

      // If targetVideo still links this MP4 alongside an active HLS stream, unlink it first
      if (targetVideo && String(extractMediaId(targetVideo.videoFile)) === String(normalizedMediaId)) {
        if (targetVideo.hlsStream?.masterUrl) {
          await req.payload.update({
            collection: 'videos',
            id: targetVideo.id,
            overrideAccess: false,
            user: req.user,
            req,
            data: { videoFile: null } as any,
          })
        } else {
          skippedMediaReason = 'لا يمكن حذف الملف لأنه المصدر الوحيد النشط حالياً.'
        }
      }

      if (!skippedMediaReason) {
        const refs = await req.payload.find({
          collection: 'videos',
          where: { videoFile: { equals: normalizedMediaId } },
          limit: 1,
          depth: 0,
          overrideAccess: false,
          user: req.user,
          req,
        })

        if ((refs.totalDocs ?? refs.docs?.length ?? 0) === 0) {
          await req.payload.delete({
            collection: 'media',
            id: normalizedMediaId,
            overrideAccess: false,
            user: req.user,
            req,
          })
          deletedMedia = true
        } else {
          skippedMediaReason = 'لا يزال هذا الملف مستخدماً في فيديو آخر.'
        }
      }
    }

    if (typeof oldFolderKey === 'string' && oldFolderKey.trim()) {
      const cleanOldKey = validateHlsFolderKey(oldFolderKey)
      const currentFolderKey = targetVideo?.hlsStream?.folderKey
        ? String(targetVideo.hlsStream.folderKey).trim()
        : null

      if (!currentFolderKey || currentFolderKey !== cleanOldKey) {
        const activeUsingFolder = await req.payload.find({
          collection: 'videos',
          where: {
            'hlsStream.folderKey': { equals: cleanOldKey },
          },
          limit: 1,
          depth: 0,
          overrideAccess: false,
          user: req.user,
          req,
        })

        if ((activeUsingFolder.totalDocs ?? activeUsingFolder.docs?.length ?? 0) === 0) {
          deletedHlsObjects = await deletePrefixObjects(cleanOldKey)
        }
      }
    }

    return Response.json({
      success: true,
      deletedMedia,
      skippedMediaReason,
      deletedHlsObjects,
    })
  } catch (err: any) {
    console.error('[cleanupOldSourceHandler] error:', err)
    return Response.json(
      { error: err?.message || 'Failed to clean up old video source' },
      { status: 500 },
    )
  }
}
