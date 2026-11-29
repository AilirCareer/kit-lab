'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAllFormFields, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CloudUpload,
  Eye,
  Film,
  FolderOpen,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { formatResolutionSuffix } from '@/core/storage/downloadFilename'
import { normalizeQualityTier, type HlsVariantInfo } from '@/modules/videos/lib/hlsParser'
import {
  classifySingleVideoInput,
  extractHlsAndRegularFromDataTransfer,
  extractHlsAndRegularFromFileList,
  uploadHlsPackageResumable,
  type HlsUploadProgressState,
} from '@/modules/videos/lib/hlsUpload'
import {
  formatBytes,
  formatEtaArabic,
  formatSpeed,
  uploadFileToR2,
} from '@/core/storage/r2DirectUpload'
import { cleanHlsFolderTitle } from '@/modules/videos/lib/videoHlsMatcher'
import { MediaGrid } from '@/core/admin/MediaLibrary/MediaGrid'
import type { MediaDoc } from '@/core/admin/MediaLibrary/media'
import './VideoSourceField.scss'

function extractMediaId(value: unknown): string | number | null {
  if (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) {
    return value
  }
  if (value && typeof value === 'object' && 'id' in value && (value as any).id != null) {
    return (value as any).id
  }
  return null
}

function getQualityTagModifier(quality: string): string {
  const lower = quality.toLowerCase()
  if (lower === '4k' || lower === '2160p') return 'video-source-field__quality-tag--4k'
  if (lower === '1440p' || lower === '2k' || lower === '1080p' || lower === 'fhd') {
    return 'video-source-field__quality-tag--fhd'
  }
  if (lower === '720p' || lower === 'hd') return 'video-source-field__quality-tag--hd'
  return ''
}

function phaseLabelArabic(state: HlsUploadProgressState): string {
  switch (state.phase) {
    case 'validating':
      return 'التحقق من ملفات المجلد…'
    case 'preflight':
      return 'فحص الملفات المرفوعة مسبقاً على R2…'
    case 'uploading':
      return state.currentFile ? `جارٍ الرفع: ${state.currentFile}` : 'جارٍ الرفع إلى Cloudflare R2…'
    case 'verifying':
      return 'التحقق من جاهزية البث على R2…'
    case 'saving':
      return 'حفظ بيانات الفيديو في قاعدة البيانات…'
    case 'completed':
      return 'اكتمل الرفع والحفظ بنجاح ✓'
    default:
      return 'جارٍ التحضير…'
  }
}

const VideoPreviewPlayer: React.FC<{
  hlsMasterUrl?: string
  mp4Url?: string
}> = ({ hlsMasterUrl, mp4Url }) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<any>(null)
  const [levels, setLevels] = useState<Array<{ index: number; label: string }>>([])
  const [selectedLevel, setSelectedLevel] = useState<number>(-1)
  const [activeHeight, setActiveHeight] = useState<number>(0)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let destroyed = false

    if (hlsMasterUrl) {
      const setupHls = async () => {
        const HlsModule = await import('hls.js')
        const Hls = HlsModule.default
        if (destroyed) return

        if (Hls.isSupported()) {
          const hls = new Hls({ enableWorker: true, capLevelToPlayerSize: false })
          hlsRef.current = hls
          hls.loadSource(hlsMasterUrl)
          hls.attachMedia(video)

          hls.on(Hls.Events.MANIFEST_PARSED, (_ev, data) => {
            const mapped = (data.levels || [])
              .map((lvl, idx) => {
                const tier = normalizeQualityTier(lvl.height || 0, lvl.width)
                return { index: idx, height: tier.height, label: tier.label }
              })
              .sort((a, b) => b.height - a.height)
            setLevels(mapped.map(({ index, label }) => ({ index, label })))
          })

          hls.on(Hls.Events.LEVEL_SWITCHED, (_ev, data) => {
            const lvl = hls.levels?.[data.level]
            if (lvl?.height) setActiveHeight(lvl.height)
          })
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = hlsMasterUrl
        }
      }

      void setupHls()
    } else if (mp4Url) {
      setLevels([])
      video.src = mp4Url
    }

    return () => {
      destroyed = true
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }
  }, [hlsMasterUrl, mp4Url])

  return (
    <div className="video-source-field__preview">
      <div className="video-source-field__preview-bar">
        <span>
          {hlsMasterUrl ? 'معاينة البث التكيفي (HLS Byte-Range)' : 'معاينة ملف الفيديو (MP4)'}
          {activeHeight > 0
            ? ` — الجودة الحالية: ${normalizeQualityTier(activeHeight).quality}`
            : ''}
        </span>
        {levels.length > 0 ? (
          <select
            className="video-source-field__preview-select"
            value={selectedLevel}
            onChange={(e) => {
              const idx = Number(e.target.value)
              setSelectedLevel(idx)
              if (hlsRef.current) hlsRef.current.currentLevel = idx
            }}
            aria-label="اختيار دقة المعاينة"
          >
            <option value={-1}>تلقائي (Auto ABR)</option>
            {levels.map((lvl) => (
              <option key={lvl.index} value={lvl.index}>
                {lvl.label}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <video
        ref={videoRef}
        className="video-source-field__video"
        controls
        playsInline
        preload="metadata"
      />
    </div>
  )
}

export const VideoSourceField: UIFieldClientComponent = () => {
  const [fields] = useAllFormFields()
  const dispatch = useFormFields(([_, d]) => d)
  const { id: documentId } = useDocumentInfo()

  const folderInputRef = useRef<HTMLInputElement>(null)
  const mp4InputRef = useRef<HTMLInputElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const [isDragOver, setIsDragOver] = useState(false)
  const [showReplaceDropzone, setShowReplaceDropzone] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [libraryPickerOpen, setLibraryPickerOpen] = useState(false)

  const [isUploading, setIsUploading] = useState(false)
  const [uploadState, setUploadState] = useState<HlsUploadProgressState | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [pendingCleanup, setPendingCleanup] = useState<{
    oldMediaId?: string | number | null
    oldFolderKey?: string | null
  } | null>(null)
  const [isCleaningUp, setIsCleaningUp] = useState(false)
  const [linkedMp4Doc, setLinkedMp4Doc] = useState<MediaDoc | null>(null)

  const titleValue = (fields?.['title']?.value as string) || ''
  const videoSourceType = (fields?.['videoSourceType']?.value as string) || 'hls'
  const hlsMasterUrl = (fields?.['hlsStream.masterUrl']?.value as string) || ''
  const hlsFolderKey = (fields?.['hlsStream.folderKey']?.value as string) || ''
  const hlsMaxQuality = (fields?.['hlsStream.maxQuality']?.value as string) || ''
  const rawVariants = fields?.['hlsStream.variants']?.value
  const videoFileValue = fields?.['videoFile']?.value
  const externalVideoUrl = (fields?.['externalVideoUrl']?.value as string) || ''
  const durationFormatted = (fields?.['durationFormatted']?.value as string) || ''
  const videoFileId = extractMediaId(videoFileValue)

  const hlsVariants = useMemo<HlsVariantInfo[]>(() => {
    if (Array.isArray(rawVariants)) return rawVariants as HlsVariantInfo[]
    if (typeof rawVariants === 'string' && rawVariants.trim()) {
      try {
        const parsed = JSON.parse(rawVariants)
        return Array.isArray(parsed) ? (parsed as HlsVariantInfo[]) : []
      } catch {
        return []
      }
    }
    return []
  }, [rawVariants])

  const hasHls = Boolean(hlsMasterUrl.trim())
  const hasMp4 = Boolean(videoFileId)
  const hasExternal = Boolean(externalVideoUrl.trim()) && !hasHls && !hasMp4
  const hasAnySource = hasHls || hasMp4 || hasExternal

  // Fetch linked MP4 doc details for display and preview
  useEffect(() => {
    if (!videoFileId) {
      setLinkedMp4Doc(null)
      return
    }
    if (videoFileValue && typeof videoFileValue === 'object' && 'filename' in videoFileValue) {
      setLinkedMp4Doc(videoFileValue as MediaDoc)
      return
    }
    const controller = new AbortController()
    fetch(`/api/media/${videoFileId}?depth=0`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((doc: MediaDoc | null) => {
        if (doc) setLinkedMp4Doc(doc)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [videoFileId, videoFileValue])

  // Prevent accidental tab close while actively uploading large video files
  useEffect(() => {
    if (!isUploading) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isUploading])

  const runHlsUpload = useCallback(
    async (folderName: string, files: File[]) => {
      const controller = new AbortController()
      abortControllerRef.current = controller
      setIsUploading(true)
      setErrorMsg(null)
      setSuccessMsg(null)

      try {
        const result = await uploadHlsPackageResumable({
          folderName,
          files,
          videoId: documentId ?? undefined,
          titleOverride: titleValue.trim() || undefined,
          createIfMissing: !documentId,
          allowAutoMatch: false,
          unlinkOldMp4: true,
          deleteOldMp4: false,
          onProgress: (state) => setUploadState(state),
          signal: controller.signal,
        })

        // Sync form state immediately
        if (dispatch) {
          dispatch({ type: 'UPDATE', path: 'videoSourceType', value: 'hls' })
          dispatch({ type: 'UPDATE', path: 'hlsStream.masterUrl', value: result.masterUrl })
          dispatch({ type: 'UPDATE', path: 'hlsStream.folderKey', value: result.folderKey })
          dispatch({ type: 'UPDATE', path: 'hlsStream.maxQuality', value: result.maxQuality })
          dispatch({ type: 'UPDATE', path: 'hlsStream.variants', value: result.variants })
          dispatch({ type: 'UPDATE', path: 'videoFile', value: null })

          if (result.durationSeconds > 0) {
            dispatch({ type: 'UPDATE', path: 'duration', value: result.durationSeconds })
            dispatch({ type: 'UPDATE', path: 'durationFormatted', value: result.durationFormatted })
          }

          const topVariant = result.variants[0]
          if (topVariant) {
            const validSelect = new Set(['4K', '1440p', '1080p', '720p', '480p', '360p', '240p'])
            if (validSelect.has(topVariant.quality)) {
              dispatch({ type: 'UPDATE', path: 'quality', value: topVariant.quality })
            }
            if (topVariant.resolution) {
              dispatch({ type: 'UPDATE', path: 'resolution', value: topVariant.resolution })
            }
            if (topVariant.bandwidth) {
              dispatch({
                type: 'UPDATE',
                path: 'bitrate',
                value: Math.round(topVariant.bandwidth / 1000),
              })
            }
          }
        }

        if (result.oldMediaId || result.oldFolderKey) {
          setPendingCleanup({
            oldMediaId: result.oldMediaId,
            oldFolderKey: result.oldFolderKey,
          })
        } else {
          setPendingCleanup(null)
        }

        setShowReplaceDropzone(false)
        setShowPreview(true)

        if (!documentId && result.video?.id) {
          setSuccessMsg('تم رفع الفيديو وإنشاء المسودة بنجاح — جارٍ الفتح للمراجعة والنشر…')
          window.location.href = `/admin/collections/videos/${result.video.id}`
          return
        }

        setSuccessMsg(
          `تم رفع البث التكيفي HLS وحفظه في الفيديو تلقائياً (${result.variants.length} جودات — أعلى دقة: ${result.maxQuality}).`,
        )
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setErrorMsg('تم إيقاف عملية الرفع. يمكنك إعادة اختيار المجلد لاستئناف الرفع من حيث توقف.')
        } else {
          setErrorMsg(err?.message || 'حدث خطأ أثناء رفع مجلد HLS إلى Cloudflare R2.')
        }
      } finally {
        setIsUploading(false)
        setUploadState(null)
        abortControllerRef.current = null
      }
    },
    [dispatch, documentId, titleValue],
  )

  const linkMp4MediaDoc = useCallback(
    async (doc: MediaDoc) => {
      const previousFolderKey = hlsFolderKey.trim() || null
      const previousMediaId =
        videoFileId && String(videoFileId) !== String(doc.id) ? videoFileId : null

      if (dispatch) {
        dispatch({ type: 'UPDATE', path: 'videoSourceType', value: 'mp4' })
        dispatch({ type: 'UPDATE', path: 'videoFile', value: doc.id })
        dispatch({ type: 'UPDATE', path: 'hlsStream.masterUrl', value: '' })
        dispatch({ type: 'UPDATE', path: 'hlsStream.folderKey', value: '' })
        dispatch({ type: 'UPDATE', path: 'hlsStream.maxQuality', value: '' })
        dispatch({ type: 'UPDATE', path: 'hlsStream.variants', value: null })

        if (!titleValue.trim()) {
          const cleanName = cleanHlsFolderTitle(doc.alt || doc.filename || '').cleanTitle
          if (cleanName) {
            dispatch({ type: 'UPDATE', path: 'title', value: cleanName })
          }
        }
      }

      setLinkedMp4Doc(doc)
      setShowReplaceDropzone(false)

      if (previousMediaId || previousFolderKey) {
        setPendingCleanup({
          oldMediaId: previousMediaId,
          oldFolderKey: previousFolderKey,
        })
      }

      if (documentId) {
        try {
          const patchRes = await fetch(`/api/videos/${documentId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              videoSourceType: 'mp4',
              videoFile: doc.id,
              hlsStream: {
                masterUrl: null,
                folderKey: null,
                maxQuality: null,
                variants: null,
              },
            }),
          })
          if (patchRes.ok) {
            setSuccessMsg(`تم ربط ملف الفيديو (${doc.filename || doc.alt || doc.id}) وحفظه بنجاح.`)
          } else {
            setSuccessMsg('تم تجهيز ملف الفيديو — اضغط "حفظ" لتأكيد التغيير.')
          }
        } catch {
          setSuccessMsg('تم تجهيز ملف الفيديو — اضغط "حفظ" لتأكيد التغيير.')
        }
      } else {
        setSuccessMsg('تم رفع وربط ملف الفيديو بنجاح — اضغط "نشر" أو "حفظ كمسودة" لإتمام إنشاء الفيديو.')
      }
    },
    [dispatch, documentId, hlsFolderKey, titleValue, videoFileId],
  )

  const runMp4Upload = useCallback(
    async (file: File) => {
      const controller = new AbortController()
      abortControllerRef.current = controller
      setIsUploading(true)
      setErrorMsg(null)
      setSuccessMsg(null)

      try {
        const doc = (await uploadFileToR2(
          file,
          {
            chunkSize: 10 * 1024 * 1024,
            concurrentParts: 4,
            forceDirectR2: true,
            onProgress: (telemetry) => {
              setUploadState({
                phase: telemetry.status === 'completing' ? 'saving' : 'uploading',
                progress: telemetry.progress,
                bytesUploaded: telemetry.bytesUploaded,
                totalBytes: telemetry.totalBytes,
                speedBps: telemetry.speedBps,
                etaSeconds: telemetry.etaSeconds,
                currentFile: file.name,
                skippedFilesCount: telemetry.isDuplicate ? 1 : 0,
              })
            },
          },
          controller.signal,
        )) as MediaDoc

        await linkMp4MediaDoc(doc)
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setErrorMsg('تم إيقاف رفع ملف الفيديو. يمكنك إعادة اختياره للاستئناف.')
        } else {
          setErrorMsg(err?.message || 'حدث خطأ أثناء رفع ملف الفيديو MP4.')
        }
      } finally {
        setIsUploading(false)
        setUploadState(null)
        abortControllerRef.current = null
      }
    },
    [linkMp4MediaDoc],
  )

  const handleDataTransfer = useCallback(
    async (dt: DataTransfer) => {
      if (isUploading) return
      setErrorMsg(null)
      const extracted = await extractHlsAndRegularFromDataTransfer(dt)
      const classified = classifySingleVideoInput(extracted)
      if (classified.kind === 'hls') {
        void runHlsUpload(classified.folderName, classified.files)
      } else if (classified.kind === 'mp4') {
        void runMp4Upload(classified.file)
      } else {
        setErrorMsg(classified.error)
      }
    },
    [isUploading, runHlsUpload, runMp4Upload],
  )

  const handleFolderSelected = useCallback(
    (fileList: FileList) => {
      if (isUploading) return
      setErrorMsg(null)
      const extracted = extractHlsAndRegularFromFileList(fileList)
      const classified = classifySingleVideoInput(extracted)
      if (classified.kind === 'hls') {
        void runHlsUpload(classified.folderName, classified.files)
      } else if (classified.kind === 'invalid') {
        setErrorMsg(classified.error)
      }
    },
    [isUploading, runHlsUpload],
  )

  const handleMp4Selected = useCallback(
    (fileList: FileList) => {
      if (isUploading) return
      setErrorMsg(null)
      const file = Array.from(fileList)[0]
      if (!file) return
      void runMp4Upload(file)
    },
    [isUploading, runMp4Upload],
  )

  const handleCleanupOldSource = async () => {
    const targetOldMediaId = pendingCleanup?.oldMediaId ?? (hasHls && videoFileId ? videoFileId : null)
    const targetOldFolderKey = pendingCleanup?.oldFolderKey ?? null

    if (!targetOldMediaId && !targetOldFolderKey) return

    const confirmed = window.confirm(
      'هل أنت متأكد من حذف ملف الفيديو القديم نهائياً من Cloudflare R2 ومكتبة الوسائط لتوفير المساحة؟\nلا يمكن التراجع عن هذا الإجراء.',
    )
    if (!confirmed) return

    setIsCleaningUp(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/videos/cleanup-old-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          videoId: documentId ?? undefined,
          oldMediaId: targetOldMediaId ?? undefined,
          oldFolderKey: targetOldFolderKey ?? undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'تعذّر حذف الملف القديم.')
      }

      if (targetOldMediaId && String(videoFileId) === String(targetOldMediaId) && dispatch) {
        dispatch({ type: 'UPDATE', path: 'videoFile', value: null })
      }
      setPendingCleanup(null)
      setSuccessMsg(
        data.skippedMediaReason
          ? `تم التنظيف (${data.skippedMediaReason}).`
          : 'تم حذف ملف الفيديو القديم بنجاح وتوفير مساحة التخزين.',
      )
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء حذف الملف القديم.')
    } finally {
      setIsCleaningUp(false)
    }
  }

  // Show cleanup prompt if either a recent replace left an old asset OR an active HLS video still has an unused old MP4 attached
  const hasCleanupCandidate = Boolean(
    pendingCleanup?.oldMediaId ||
      pendingCleanup?.oldFolderKey ||
      (hasHls && videoFileId && videoSourceType === 'hls'),
  )

  const mp4DirectUrl = useMemo(() => {
    if (!linkedMp4Doc) return ''
    if (linkedMp4Doc.url && linkedMp4Doc.url.startsWith('http')) return linkedMp4Doc.url
    const publicBase = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || '').trim().replace(/\/$/, '')
    if (linkedMp4Doc.filename) {
      return publicBase
        ? `${publicBase}/${linkedMp4Doc.filename}`
        : `/api/media/file/${linkedMp4Doc.filename}`
    }
    return linkedMp4Doc.url || ''
  }, [linkedMp4Doc])

  return (
    <div className="video-source-field">
      <input
        ref={folderInputRef}
        type="file"
        hidden
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFolderSelected(e.target.files)
          }
          e.target.value = ''
        }}
      />

      <input
        ref={mp4InputRef}
        type="file"
        hidden
        accept="video/*,.mp4,.mov,.m4v,.webm"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleMp4Selected(e.target.files)
          }
          e.target.value = ''
        }}
      />

      {/* Alerts */}
      {errorMsg ? (
        <div className="video-source-field__alert video-source-field__alert--error" role="alert">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            className="video-source-field__btn video-source-field__btn--link"
            onClick={() => setErrorMsg(null)}
          >
            إغلاق
          </button>
        </div>
      ) : null}

      {successMsg ? (
        <div className="video-source-field__alert video-source-field__alert--success">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </span>
          <button
            type="button"
            className="video-source-field__btn video-source-field__btn--link"
            onClick={() => setSuccessMsg(null)}
          >
            إغلاق
          </button>
        </div>
      ) : null}

      {/* Active Upload Progress Card */}
      {isUploading && uploadState ? (
        <div className="video-source-field__progress-card">
          <div className="video-source-field__progress-header">
            <div className="video-source-field__progress-title">
              <Loader2 size={18} className="video-source-field__spin" color="var(--theme-brand-600)" />
              <span>{phaseLabelArabic(uploadState)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="video-source-field__progress-percent">{uploadState.progress}%</span>
              <button
                type="button"
                className="video-source-field__btn video-source-field__btn--danger"
                onClick={() => abortControllerRef.current?.abort()}
              >
                <XCircle size={15} />
                <span>إلغاء</span>
              </button>
            </div>
          </div>

          <div
            className="video-source-field__progress-track"
            role="progressbar"
            aria-valuenow={uploadState.progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="video-source-field__progress-fill"
              style={{ width: `${uploadState.progress}%` }}
            />
          </div>

          <div className="video-source-field__progress-meta">
            <span>
              {formatBytes(uploadState.bytesUploaded)} / {formatBytes(uploadState.totalBytes)}
              {uploadState.skippedFilesCount > 0
                ? ` • تم استئناف وتخطي ${uploadState.skippedFilesCount} ملف مرفوع مسبقاً`
                : ''}
            </span>
            <span>
              {uploadState.speedBps > 0 ? formatSpeed(uploadState.speedBps) : '—'} • المتبقي:{' '}
              {formatEtaArabic(uploadState.etaSeconds)}
            </span>
          </div>
        </div>
      ) : null}

      {/* Ready Summary Card (when video already has HLS, MP4, or external URL) */}
      {hasAnySource && !isUploading ? (
        <div className="video-source-field__summary">
          <div className="video-source-field__summary-top">
            <div className="video-source-field__status-row">
              {hasHls ? (
                <span className="video-source-field__status-badge video-source-field__status-badge--hls">
                  <CheckCircle2 size={15} />
                  <span>بث متكيف HLS جاهز</span>
                  {hlsMaxQuality ? <span>({hlsMaxQuality})</span> : null}
                </span>
              ) : hasMp4 ? (
                <span className="video-source-field__status-badge video-source-field__status-badge--mp4">
                  <Film size={15} />
                  <span>ملف فيديو MP4 مفرد</span>
                </span>
              ) : (
                <span className="video-source-field__status-badge video-source-field__status-badge--external">
                  <Link2 size={15} />
                  <span>رابط فيديو خارجي</span>
                </span>
              )}

              {durationFormatted ? (
                <span className="video-source-field__duration-pill">
                  <Clock size={13} />
                  <span>{durationFormatted}</span>
                </span>
              ) : null}
            </div>

            <div className="video-source-field__summary-actions">
              {(hasHls || mp4DirectUrl) && (
                <button
                  type="button"
                  className="video-source-field__btn"
                  onClick={() => setShowPreview((prev) => !prev)}
                >
                  <Eye size={15} />
                  <span>{showPreview ? 'إخفاء المعاينة' : 'معاينة الفيديو'}</span>
                </button>
              )}

              <button
                type="button"
                className="video-source-field__btn video-source-field__btn--primary"
                onClick={() => setShowReplaceDropzone((prev) => !prev)}
              >
                <RefreshCw size={15} />
                <span>{showReplaceDropzone ? 'إغلاق الاستبدال' : 'استبدال الفيديو'}</span>
              </button>
            </div>
          </div>

          {/* Quality pills for HLS or filename/size for MP4 */}
          {hasHls && hlsVariants.length > 0 ? (
            <div className="video-source-field__qualities">
              {hlsVariants.map((variant, idx) => {
                const resSuffix = formatResolutionSuffix(
                  variant.height || variant.quality,
                  variant.resolution,
                )
                return (
                  <div key={`${variant.quality}-${idx}`} className="video-source-field__quality-chip">
                    <span
                      className={`video-source-field__quality-tag ${getQualityTagModifier(variant.quality)}`}
                    >
                      {variant.quality}
                    </span>
                    {resSuffix ? <span>{resSuffix}</span> : null}
                    {variant.filesize ? (
                      <span style={{ opacity: 0.7 }}>{formatBytes(variant.filesize)}</span>
                    ) : null}
                    {variant.hasRemuxIndex ? (
                      documentId ? (
                        <a
                          href={`/api/videos/download?id=${encodeURIComponent(String(documentId))}&q=${encodeURIComponent(resSuffix || variant.quality)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="video-source-field__remux-badge"
                          style={{
                            fontSize: '11px',
                            color: 'var(--theme-success-700)',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            textDecoration: 'none',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: 'var(--theme-success-100)',
                            border: '1px solid var(--theme-success-200)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          title="اضغط لتحميل ملف MP4 قياسي مع شريط التقديم/التأخير المفعّل"
                        >
                          <Zap size={11} />
                          Remux MP4 ↓
                        </a>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--theme-success-700)',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                          title="فهرس Remux متوفر: يتم تحميله كملف MP4 قياسي مع شريط التقديم/التأخير"
                        >
                          <Zap size={11} />
                          Remux MP4
                        </span>
                      )
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : hasMp4 ? (
            <div className="video-source-field__meta-line">
              <span>الملف الحالي: {linkedMp4Doc?.alt || linkedMp4Doc?.filename || `#${videoFileId}`}</span>
              {linkedMp4Doc?.filesize ? <span>• {formatBytes(linkedMp4Doc.filesize)}</span> : null}
            </div>
          ) : (
            <div className="video-source-field__meta-line">
              <span>{externalVideoUrl}</span>
            </div>
          )}

          {/* Optional cleanup banner for obsolete old video file */}
          {hasCleanupCandidate ? (
            <div className="video-source-field__cleanup-banner">
              <span>يوجد ملف فيديو قديم غير مستخدم — يمكنك حذفه لتوفير مساحة التخزين على R2.</span>
              <button
                type="button"
                className="video-source-field__btn video-source-field__btn--warning"
                disabled={isCleaningUp}
                onClick={() => void handleCleanupOldSource()}
              >
                {isCleaningUp ? (
                  <Loader2 size={14} className="video-source-field__spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                <span>حذف الملف القديم لتوفير المساحة</span>
              </button>
            </div>
          ) : null}

          {showPreview ? (
            <VideoPreviewPlayer
              hlsMasterUrl={hasHls ? hlsMasterUrl : undefined}
              mp4Url={!hasHls && mp4DirectUrl ? mp4DirectUrl : undefined}
            />
          ) : null}
        </div>
      ) : null}

      {/* Unified Auto-Detecting Dropzone */}
      {(!hasAnySource || showReplaceDropzone) && !isUploading ? (
        <div
          className={`video-source-field__dropzone${
            isDragOver ? ' video-source-field__dropzone--dragover' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault()
            if (!isDragOver) setIsDragOver(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragOver(false)
            }
          }}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragOver(false)
            void handleDataTransfer(e.dataTransfer)
          }}
        >
          <div className="video-source-field__drop-icon">
            <CloudUpload size={24} />
          </div>
          <h4 className="video-source-field__drop-title">
            {hasAnySource
              ? 'استبدال الفيديو الحالي بمجلد HLS أو ملف MP4 جديد'
              : 'اسحب وأفلت مجلد HLS أو ملف فيديو MP4 هنا'}
          </h4>
          <p className="video-source-field__drop-subtitle">
            يتعرّف النظام تلقائياً على مجلدات البث التكيفي (التي تحتوي <code>master.m3u8</code>{' '}
            والجودات حتى <code>4K</code>) أو ملفات الفيديو المفردة (<code>MP4</code>) ويرفعها مباشرة
            إلى Cloudflare R2 مع حفظ تلقائي.
          </p>

          <div className="video-source-field__drop-actions">
            <button
              type="button"
              className="video-source-field__btn video-source-field__btn--primary"
              onClick={() => folderInputRef.current?.click()}
            >
              <FolderOpen size={16} />
              <span>اختيار مجلد HLS من جهازك</span>
            </button>

            <button
              type="button"
              className="video-source-field__btn"
              onClick={() => mp4InputRef.current?.click()}
            >
              <Film size={16} />
              <span>رفع ملف MP4 مفرد</span>
            </button>

            <button
              type="button"
              className="video-source-field__btn video-source-field__btn--link"
              onClick={() => setLibraryPickerOpen(true)}
            >
              أو اختيار MP4 موجود من مكتبة الوسائط
            </button>
          </div>
        </div>
      ) : null}

      {/* Library Picker Modal */}
      {libraryPickerOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="video-source-picker-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="اختيار ملف فيديو من مكتبة الوسائط"
              onClick={() => setLibraryPickerOpen(false)}
            >
              <div
                className="video-source-picker-dialog"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="video-source-picker-header">
                  <span>اختيار فيديو MP4 من مكتبة الوسائط</span>
                  <button
                    type="button"
                    className="video-source-field__btn"
                    onClick={() => setLibraryPickerOpen(false)}
                  >
                    <X size={16} />
                    <span>إغلاق</span>
                  </button>
                </div>
                <MediaGrid
                  mode="picker"
                  initialFilter="video"
                  onPick={(pickedDoc) => {
                    setLibraryPickerOpen(false)
                    void linkMp4MediaDoc(pickedDoc)
                  }}
                />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

export default VideoSourceField
