'use client'

import {
  parseMasterM3u8,
  parseVariantM3u8,
  type HlsVariantInfo,
} from '@/modules/videos/lib/hlsParser'
import { formatDurationSecondsToHms } from '@/modules/videos/lib/hlsParser'
import { uploadFileToR2 } from '@/core/storage/r2DirectUpload'
import { cleanHlsFolderTitle } from '@/modules/videos/lib/videoHlsMatcher'

export interface ExtractedHlsPackage {
  folderName: string
  files: File[]
}

export interface ExtractedDropResult {
  hlsPackages: ExtractedHlsPackage[]
  regularFiles: File[]
}

export interface PreparedHlsTrack {
  info: HlsVariantInfo
  playlistFile: File
  mp4File: File
  remuxBinFile?: File | null
  remuxJsonFile?: File | null
}

export interface ValidatedHlsPackage {
  folderName: string
  cleanTitle: string
  masterFile: File
  tracks: PreparedHlsTrack[]
  uniqueFiles: Map<string, File>
  durationSeconds: number
  durationFormatted: string
  totalBytes: number
  detectedQualities: string[]
  maxQuality: string
  hasRemuxIndex: boolean
  warnings: string[]
}

export type DetectedSingleVideoInput =
  | { kind: 'hls'; folderName: string; files: File[] }
  | { kind: 'mp4'; file: File }
  | { kind: 'invalid'; error: string }

export type HlsUploadPhase =
  | 'validating'
  | 'preflight'
  | 'uploading'
  | 'verifying'
  | 'saving'
  | 'completed'

export interface HlsUploadProgressState {
  phase: HlsUploadPhase
  progress: number
  bytesUploaded: number
  totalBytes: number
  speedBps: number
  etaSeconds: number | null
  currentFile?: string
  skippedFilesCount: number
}

export interface UploadHlsPackageResult {
  action: 'replaced' | 'created'
  video: {
    id: number | string
    title: string
    slug: string
    maxQuality: string
    masterUrl: string
    folderKey: string
  }
  folderKey: string
  masterUrl: string
  maxQuality: string
  variants: HlsVariantInfo[]
  durationSeconds: number
  durationFormatted: string
  oldMediaId: number | string | null
  oldFolderKey: string | null
  deletedOldMp4: boolean
}

const VIDEO_FILE_EXTENSION_RE = /\.(mp4|m4v|mov|webm|mkv)$/i

function isDirectoryPlaceholderFile(file: File): boolean {
  return file.size === 0 && !file.type
}

function sanitizeBasenameForR2Match(filename: string): string {
  const base = filename.split(/[/\\]/).pop()?.trim() || ''
  return base.replace(/\s+/g, '_').replace(/[^\w\d._-]/g, '_').toLowerCase()
}

async function readAllDirectoryEntries(
  reader: FileSystemDirectoryReader,
): Promise<FileSystemEntry[]> {
  const entries: FileSystemEntry[] = []
  while (true) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject)
    })
    if (!batch || batch.length === 0) break
    entries.push(...batch)
  }
  return entries
}

async function collectFilesFlat(dirEntry: FileSystemDirectoryEntry): Promise<File[]> {
  const result: File[] = []
  const reader = dirEntry.createReader()
  const children = await readAllDirectoryEntries(reader)

  for (const child of children) {
    if (child.isFile) {
      const file = await new Promise<File>((resolve, reject) => {
        ;(child as FileSystemFileEntry).file(resolve, reject)
      })
      if (!isDirectoryPlaceholderFile(file)) {
        result.push(file)
      }
    } else if (child.isDirectory) {
      const nested = await collectFilesFlat(child as FileSystemDirectoryEntry)
      result.push(...nested)
    }
  }
  return result
}

async function walkEntryForHls(
  entry: FileSystemEntry,
  hlsPackages: ExtractedHlsPackage[],
  regularFiles: File[],
): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      ;(entry as FileSystemFileEntry).file(resolve, reject)
    })
    if (!isDirectoryPlaceholderFile(file)) {
      regularFiles.push(file)
    }
    return
  }

  if (!entry.isDirectory) return

  const dirEntry = entry as FileSystemDirectoryEntry
  const reader = dirEntry.createReader()
  const children = await readAllDirectoryEntries(reader)

  const hasMasterPlaylist = children.some(
    (child) => child.isFile && child.name.toLowerCase() === 'master.m3u8',
  )

  if (hasMasterPlaylist) {
    const folderFiles = await collectFilesFlat(dirEntry)
    if (folderFiles.length > 0) {
      hlsPackages.push({
        folderName: dirEntry.name,
        files: folderFiles,
      })
    }
    return
  }

  for (const child of children) {
    await walkEntryForHls(child, hlsPackages, regularFiles)
  }
}

export async function extractHlsAndRegularFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<ExtractedDropResult> {
  const hlsPackages: ExtractedHlsPackage[] = []
  const regularFiles: File[] = []

  const rawItems = dataTransfer.items ? Array.from(dataTransfer.items) : []
  const syncEntries = rawItems
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => Boolean(entry))

  if (syncEntries.length > 0) {
    for (const entry of syncEntries) {
      await walkEntryForHls(entry, hlsPackages, regularFiles)
    }
    return { hlsPackages, regularFiles }
  }

  const fallbackFiles = Array.from(dataTransfer.files || []).filter(
    (file) => !isDirectoryPlaceholderFile(file),
  )

  // Handle case where user dropped all files directly from inside an HLS folder
  if (fallbackFiles.some((f) => f.name.toLowerCase() === 'master.m3u8')) {
    return {
      hlsPackages: [{ folderName: 'hls-video', files: fallbackFiles }],
      regularFiles: [],
    }
  }

  return { hlsPackages: [], regularFiles: fallbackFiles }
}

export function extractHlsAndRegularFromFileList(
  fileList: FileList | File[],
): ExtractedDropResult {
  const files = Array.from(fileList || []).filter((f) => !isDirectoryPlaceholderFile(f))
  const byDir = new Map<string, File[]>()

  for (const file of files) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || ''
    const parts = rel ? rel.split('/').filter(Boolean) : []
    const dirKey = parts.length >= 2 ? parts.slice(0, -1).join('/') : '__root__'
    const existing = byDir.get(dirKey)
    if (existing) {
      existing.push(file)
    } else {
      byDir.set(dirKey, [file])
    }
  }

  const hlsPackages: ExtractedHlsPackage[] = []
  const regularFiles: File[] = []

  for (const [dirKey, dirFiles] of byDir.entries()) {
    const hasMaster = dirFiles.some((f) => f.name.toLowerCase() === 'master.m3u8')
    if (hasMaster) {
      const folderName =
        dirKey === '__root__' ? 'hls-video' : dirKey.split('/').pop() || 'hls-video'
      hlsPackages.push({ folderName, files: dirFiles })
    } else {
      regularFiles.push(...dirFiles)
    }
  }

  return { hlsPackages, regularFiles }
}

export function classifySingleVideoInput(extracted: ExtractedDropResult): DetectedSingleVideoInput {
  if (extracted.hlsPackages.length === 1) {
    const pkg = extracted.hlsPackages[0]!
    return { kind: 'hls', folderName: pkg.folderName, files: pkg.files }
  }

  if (extracted.hlsPackages.length > 1) {
    return {
      kind: 'invalid',
      error: `تم سحب ${extracted.hlsPackages.length} مجلدات HLS معاً. لرفع عدة مجلدات دفعة واحدة، استخدم زر "رفع مجلدات HLS دفعة واحدة" في قائمة المكتبة المرئية.`,
    }
  }

  const videoFiles = extracted.regularFiles.filter(
    (f) => f.type.startsWith('video/') || VIDEO_FILE_EXTENSION_RE.test(f.name),
  )

  if (videoFiles.length === 1 && extracted.regularFiles.length === 1) {
    return { kind: 'mp4', file: videoFiles[0]! }
  }

  if (videoFiles.length > 1) {
    return {
      kind: 'invalid',
      error:
        'تم تحديد عدة ملفات MP4 بدون ملف master.m3u8. لرفع بث متكيف (HLS)، يجب أن يحتوي المجلد على master.m3u8، أو اختر ملف MP4 واحد فقط.',
    }
  }

  return {
    kind: 'invalid',
    error:
      'لم يتم العثور على ملف master.m3u8 (مجلد HLS مكتمل) أو ملف فيديو MP4 صالح في العناصر المحددة.',
  }
}

export async function validateAndInspectHlsPackage(
  folderName: string,
  files: File[],
): Promise<ValidatedHlsPackage> {
  const validFiles = files.filter((f) => !isDirectoryPlaceholderFile(f))
  if (validFiles.length === 0) {
    throw new Error('لم يتم العثور على أي ملفات صالحة داخل المجلد المحدد.')
  }

  const fileMap = new Map<string, File>()
  for (const file of validFiles) {
    const baseName = file.name.split(/[/\\]/).pop()?.trim() || file.name
    fileMap.set(baseName.toLowerCase(), file)
  }

  const masterFile = fileMap.get('master.m3u8')
  if (!masterFile) {
    throw new Error(
      `ملف master.m3u8 غير موجود داخل المجلد "${folderName}". تأكد من اختيار مجلد HLS مكتمل.`,
    )
  }
  if (masterFile.size === 0) {
    throw new Error(`ملف master.m3u8 داخل "${folderName}" فارغ (0 بايت).`)
  }

  const masterText = await masterFile.text()
  const parsedVariants = parseMasterM3u8(masterText)
  if (parsedVariants.length === 0) {
    throw new Error(
      `تعذّر العثور على أي جودات (#EXT-X-STREAM-INF) في master.m3u8 داخل "${folderName}".`,
    )
  }

  const tracks: PreparedHlsTrack[] = []
  const uniqueFiles = new Map<string, File>()
  const warnings: string[] = []
  let durationSeconds = 0

  uniqueFiles.set(masterFile.name.toLowerCase(), masterFile)

  for (const variant of parsedVariants) {
    const playlistFile = fileMap.get(variant.playlistFilename.toLowerCase())
    if (!playlistFile) {
      throw new Error(
        `ملف قائمة الجودة "${variant.playlistFilename}" غير موجود داخل المجلد "${folderName}".`,
      )
    }
    if (playlistFile.size === 0) {
      throw new Error(`ملف قائمة الجودة "${playlistFile.name}" فارغ (0 بايت).`)
    }

    const playlistText = await playlistFile.text()
    const variantMeta = parseVariantM3u8(playlistText, variant.mp4Filename)

    if (!variantMeta.isByteRange) {
      warnings.push(`القائمة ${playlistFile.name} لا تحتوي على وسوم #EXT-X-BYTERANGE.`)
    }
    if (durationSeconds === 0 && variantMeta.durationSeconds > 0) {
      durationSeconds = variantMeta.durationSeconds
    }

    const mp4File = fileMap.get(variantMeta.mp4Filename.toLowerCase())
    if (!mp4File) {
      throw new Error(
        `ملف الفيديو "${variantMeta.mp4Filename}" المذكور في ${playlistFile.name} غير موجود داخل "${folderName}".`,
      )
    }
    if (mp4File.size === 0) {
      throw new Error(`ملف الفيديو "${mp4File.name}" فارغ (0 بايت).`)
    }

    uniqueFiles.set(playlistFile.name.toLowerCase(), playlistFile)
    uniqueFiles.set(mp4File.name.toLowerCase(), mp4File)

    // Check for remux index sidecars (.remux.bin & .remux.json)
    const baseMp4Name = variantMeta.mp4Filename.replace(/\.mp4$/i, '')
    const remuxBinName = `${baseMp4Name}.remux.bin`.toLowerCase()
    const remuxJsonName = `${baseMp4Name}.remux.json`.toLowerCase()

    const remuxBinFile = fileMap.get(remuxBinName) || null
    const remuxJsonFile = fileMap.get(remuxJsonName) || null

    if (remuxBinFile && remuxBinFile.size > 0) {
      uniqueFiles.set(remuxBinFile.name.toLowerCase(), remuxBinFile)
    }
    if (remuxJsonFile && remuxJsonFile.size > 0) {
      uniqueFiles.set(remuxJsonFile.name.toLowerCase(), remuxJsonFile)
    }

    const hasRemux = Boolean(remuxBinFile && remuxBinFile.size > 0)

    tracks.push({
      info: {
        ...variant,
        mp4Filename: variantMeta.mp4Filename,
        filesize: mp4File.size,
        hasRemuxIndex: hasRemux,
        remuxBinFilename: hasRemux && remuxBinFile ? remuxBinFile.name : undefined,
      },
      playlistFile,
      mp4File,
      remuxBinFile,
      remuxJsonFile,
    })
  }

  const totalBytes = Array.from(uniqueFiles.values()).reduce((sum, f) => sum + f.size, 0)
  const detectedQualities = tracks.map((t) => t.info.quality)
  const maxQuality = tracks[0]?.info.quality || '720p'
  const { cleanTitle } = cleanHlsFolderTitle(folderName)
  const hasRemuxIndex = tracks.some((t) => Boolean(t.remuxBinFile))

  if (!hasRemuxIndex) {
    warnings.push(
      'لم يتم العثور على فهارس التحميل السريع (.remux.bin). سيعمل البث المباشر (HLS) بكفاءة، لكن التحميل المباشر للزوار قد يفتقر لشريط التقديم/التأخير في بعض المشغلات.',
    )
  }

  return {
    folderName,
    cleanTitle,
    masterFile,
    tracks,
    uniqueFiles,
    durationSeconds,
    durationFormatted:
      durationSeconds > 0 ? formatDurationSecondsToHms(durationSeconds) : '00:00:00',
    totalBytes,
    detectedQualities,
    maxQuality,
    hasRemuxIndex,
    warnings,
  }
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
      throw new Error('انتهت مهلة الاتصال أثناء الرفع')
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

async function putPlaylistWithRetry(
  folderKey: string,
  file: File,
  signal?: AbortSignal,
): Promise<string> {
  const retryDelays = [500, 1500, 3000]
  let lastError: unknown = null
  const lower = file.name.toLowerCase()
  const mimeType = lower.endsWith('.m3u8')
    ? 'application/vnd.apple.mpegurl'
    : lower.endsWith('.bin')
      ? 'application/octet-stream'
      : lower.endsWith('.json')
        ? 'application/json'
        : 'application/octet-stream'
  const putTimeoutMs = Math.min(120_000, Math.max(45_000, Math.ceil(file.size / (100 * 1024)) * 1000))

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

    try {
      const signRes = await fetchWithTimeout(
        '/api/media/multipart/sign-hls-file',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            hlsFolderKey: folderKey,
            filename: file.name,
            mimeType,
          }),
        },
        20_000,
        signal,
      )

      if (!signRes.ok) {
        const err = await signRes.json().catch(() => ({}))
        throw new Error(err.error || `فشل توقيع رابط الرفع للملف ${file.name}`)
      }

      const { uploadUrl, publicUrl } = (await signRes.json()) as {
        uploadUrl: string
        publicUrl: string
      }

      const putRes = await fetchWithTimeout(
        uploadUrl,
        {
          method: 'PUT',
          headers: { 'Content-Type': mimeType },
          body: file,
        },
        putTimeoutMs,
        signal,
      )

      if (!putRes.ok) {
        throw new Error(`فشل رفع ملف ${file.name} إلى R2 (HTTP ${putRes.status})`)
      }

      return publicUrl
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err
      lastError = err
      if (attempt < retryDelays.length) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]))
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`فشل رفع ملف القائمة ${file.name} بعد عدة محاولات.`)
}

async function verifyMasterUrlReachable(masterUrl: string, signal?: AbortSignal): Promise<void> {
  try {
    const headRes = await fetchWithTimeout(
      masterUrl,
      { method: 'HEAD', cache: 'no-store' },
      20_000,
      signal,
    )
    if (headRes.ok) return
    if (headRes.status === 405 || headRes.status === 501) {
      const getRes = await fetchWithTimeout(
        masterUrl,
        { method: 'GET', cache: 'no-store' },
        20_000,
        signal,
      )
      if (getRes.ok) return
    }
    throw new Error(`تعذّر التحقق من ملف master.m3u8 على R2 (HTTP ${headRes.status})`)
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err
    throw err instanceof Error
      ? err
      : new Error('تعذّر التحقق من توفر ملف master.m3u8 على Cloudflare R2 بعد الرفع.')
  }
}

export async function uploadHlsPackageResumable(params: {
  folderName: string
  files: File[]
  videoId?: number | string | null
  titleOverride?: string
  createIfMissing?: boolean
  allowAutoMatch?: boolean
  unlinkOldMp4?: boolean
  deleteOldMp4?: boolean
  onProgress?: (state: HlsUploadProgressState) => void
  signal?: AbortSignal
}): Promise<UploadHlsPackageResult> {
  const {
    folderName,
    files,
    videoId,
    titleOverride,
    createIfMissing = false,
    allowAutoMatch = true,
    unlinkOldMp4 = true,
    deleteOldMp4 = false,
    onProgress,
    signal,
  } = params

  onProgress?.({
    phase: 'validating',
    progress: 0,
    bytesUploaded: 0,
    totalBytes: files.reduce((s, f) => s + f.size, 0),
    speedBps: 0,
    etaSeconds: null,
    skippedFilesCount: 0,
  })

  const validated = await validateAndInspectHlsPackage(folderName, files)
  const { totalBytes, tracks, masterFile, durationSeconds, durationFormatted, maxQuality } =
    validated

  onProgress?.({
    phase: 'preflight',
    progress: 1,
    bytesUploaded: 0,
    totalBytes,
    speedBps: 0,
    etaSeconds: null,
    skippedFilesCount: 0,
  })

  // 1. Preflight to get deterministic folderKey + already-uploaded objects
  const preflightRes = await fetch('/api/videos/hls-preflight', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      videoId: videoId ?? undefined,
      folderName: validated.folderName,
      allowAutoMatch,
    }),
    signal,
  })

  if (!preflightRes.ok) {
    const err = await preflightRes.json().catch(() => ({}))
    throw new Error(err.error || 'تعذّر تجهيز مسار الرفع على Cloudflare R2')
  }

  const preflightData = (await preflightRes.json()) as {
    folderKey: string
    existingFiles?: Record<string, number>
    matchedVideoId?: number | string | null
  }

  const folderKey = preflightData.folderKey
  const existingFiles = preflightData.existingFiles || {}
  const publicBase = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '').trim().replace(/\/$/, '')
  if (!publicBase) {
    throw new Error('NEXT_PUBLIC_R2_PUBLIC_URL is required for Single-File HLS uploads.')
  }

  const uploadedBytesByFile = new Map<string, number>()
  let skippedFilesCount = 0

  const emitProgress = (
    phase: HlsUploadPhase,
    speedBps = 0,
    currentFile?: string,
  ) => {
    let loaded = 0
    for (const v of uploadedBytesByFile.values()) loaded += v
    const clamped = Math.min(totalBytes, loaded)
    const remaining = Math.max(0, totalBytes - clamped)
    const progress =
      phase === 'completed'
        ? 100
        : totalBytes > 0
          ? Math.min(98, Math.max(1, Math.round((clamped / totalBytes) * 100)))
          : 98
    const etaSeconds = speedBps > 1024 ? Math.ceil(remaining / speedBps) : null

    onProgress?.({
      phase,
      progress,
      bytesUploaded: clamped,
      totalBytes,
      speedBps,
      etaSeconds,
      currentFile,
      skippedFilesCount,
    })
  }

  emitProgress('uploading', 0)

  // 2. Upload MP4 files + variant playlists (skipping MP4s already present in R2 with identical size)
  const uploadedMp4Urls = new Map<string, string>()
  const uploadedPlaylistUrls = new Map<string, string>()
  const uploadedVariants: HlsVariantInfo[] = []

  for (const track of tracks) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')

    const mp4Key = track.mp4File.name.toLowerCase()
    const sanitizedMp4Key = sanitizeBasenameForR2Match(track.mp4File.name)
    let mp4Url = uploadedMp4Urls.get(mp4Key)

    if (!mp4Url) {
      const existingMp4Size =
        existingFiles[mp4Key] ?? existingFiles[sanitizedMp4Key] ?? null

      if (existingMp4Size !== null && existingMp4Size === track.mp4File.size) {
        skippedFilesCount++
        mp4Url = `${publicBase}/${folderKey}/${sanitizedMp4Key === track.mp4File.name.toLowerCase() ? track.mp4File.name : sanitizeBasenameForR2Match(track.mp4File.name)}`
        // Preserve original sanitization used on R2 when computing expected public URL
        const cleanR2Name = (track.mp4File.name.split(/[/\\]/).pop()?.trim() || track.mp4File.name)
          .replace(/\s+/g, '_')
          .replace(/[^\w\d._-]/g, '_')
        mp4Url = `${publicBase}/${folderKey}/${cleanR2Name}`
        uploadedBytesByFile.set(mp4Key, track.mp4File.size)
        uploadedMp4Urls.set(mp4Key, mp4Url)
        emitProgress('uploading', 0, track.mp4File.name)
      } else {
        const mp4Res = await uploadFileToR2(
          track.mp4File,
          {
            chunkSize: 10 * 1024 * 1024,
            concurrentParts: 4,
            forceDirectR2: true,
            hlsFolderKey: folderKey,
            skipMediaRegistration: true,
            onProgress: (telemetry) => {
              uploadedBytesByFile.set(mp4Key, telemetry.bytesUploaded)
              emitProgress('uploading', telemetry.speedBps, track.mp4File.name)
            },
          },
          signal,
        )
        mp4Url = String(mp4Res?.url || mp4Res?.publicUrl || '')
        uploadedBytesByFile.set(mp4Key, track.mp4File.size)
        uploadedMp4Urls.set(mp4Key, mp4Url)
        emitProgress('uploading', 0, track.mp4File.name)
      }
    }

    const plKey = track.playlistFile.name.toLowerCase()
    let playlistUrl = uploadedPlaylistUrls.get(plKey)
    if (!playlistUrl) {
      emitProgress('uploading', 0, track.playlistFile.name)
      playlistUrl = await putPlaylistWithRetry(folderKey, track.playlistFile, signal)
      uploadedBytesByFile.set(plKey, track.playlistFile.size)
      uploadedPlaylistUrls.set(plKey, playlistUrl)
      emitProgress('uploading', 0, track.playlistFile.name)
    }

    if (track.remuxBinFile) {
      const binKey = track.remuxBinFile.name.toLowerCase()
      emitProgress('uploading', 0, track.remuxBinFile.name)
      await putPlaylistWithRetry(folderKey, track.remuxBinFile, signal)
      uploadedBytesByFile.set(binKey, track.remuxBinFile.size)
      emitProgress('uploading', 0, track.remuxBinFile.name)
    }

    if (track.remuxJsonFile) {
      const jsonKey = track.remuxJsonFile.name.toLowerCase()
      emitProgress('uploading', 0, track.remuxJsonFile.name)
      await putPlaylistWithRetry(folderKey, track.remuxJsonFile, signal)
      uploadedBytesByFile.set(jsonKey, track.remuxJsonFile.size)
      emitProgress('uploading', 0, track.remuxJsonFile.name)
    }

    uploadedVariants.push({
      ...track.info,
      mp4Url: mp4Url ?? '',
      playlistUrl,
    })
  }

  // 3. Upload master.m3u8 last so players never see an incomplete playlist
  emitProgress('uploading', 0, masterFile.name)
  const masterUrl = await putPlaylistWithRetry(folderKey, masterFile, signal)
  uploadedBytesByFile.set(masterFile.name.toLowerCase(), masterFile.size)

  // 4. Verify master.m3u8 is publicly readable before saving to DB
  emitProgress('verifying', 0, masterFile.name)
  await verifyMasterUrlReachable(masterUrl, signal)

  // 5. Commit to Payload DB
  onProgress?.({
    phase: 'saving',
    progress: 99,
    bytesUploaded: totalBytes,
    totalBytes,
    speedBps: 0,
    etaSeconds: 0,
    currentFile: 'حفظ البيانات في قاعدة البيانات…',
    skippedFilesCount,
  })

  const effectiveVideoId = videoId ?? preflightData.matchedVideoId ?? undefined

  const replaceRes = await fetch('/api/videos/replace-hls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      videoId: effectiveVideoId,
      folderName: validated.folderName,
      folderKey,
      titleOverride,
      masterUrl,
      maxQuality,
      variants: uploadedVariants,
      durationSeconds,
      unlinkOldMp4,
      deleteOldMp4,
      createIfMissing,
      allowAutoMatch,
    }),
    signal,
  })

  if (!replaceRes.ok) {
    const err = await replaceRes.json().catch(() => ({}))
    throw new Error(err.error || 'تم رفع الملفات بنجاح لكن تعذّر حفظ التغييرات في قاعدة البيانات.')
  }

  const replaceJson = (await replaceRes.json()) as {
    action: 'replaced' | 'created'
    video: {
      id: number | string
      title: string
      slug: string
      maxQuality: string
      masterUrl: string
      folderKey: string
    }
    oldMediaId?: number | string | null
    oldFolderKey?: string | null
    deletedOldMp4?: boolean
  }

  onProgress?.({
    phase: 'completed',
    progress: 100,
    bytesUploaded: totalBytes,
    totalBytes,
    speedBps: 0,
    etaSeconds: 0,
    skippedFilesCount,
  })

  return {
    action: replaceJson.action,
    video: replaceJson.video,
    folderKey,
    masterUrl,
    maxQuality,
    variants: uploadedVariants,
    durationSeconds,
    durationFormatted,
    oldMediaId: replaceJson.oldMediaId ?? null,
    oldFolderKey: replaceJson.oldFolderKey ?? null,
    deletedOldMp4: Boolean(replaceJson.deletedOldMp4),
  }
}
