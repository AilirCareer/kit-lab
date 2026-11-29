'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useListQuery } from '@payloadcms/ui'
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  Loader2,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react'
import {
  extractHlsAndRegularFromDataTransfer,
  extractHlsAndRegularFromFileList,
  uploadHlsPackageResumable,
  validateAndInspectHlsPackage,
  type ExtractedHlsPackage,
} from '@/modules/videos/lib/hlsUpload'
import { formatBytes, formatEtaArabic, formatSpeed } from '@/core/storage/r2DirectUpload'
import {
  cleanHlsFolderTitle,
  findBestMatchingVideo,
  formatDeterministicHlsFolderKeyFromName,
  hasHlsStream,
  type MatchableVideoCandidate,
} from '@/modules/videos/lib/videoHlsMatcher'
import './VideoBulkUpload.scss'

type RowActionMode = 'skip' | 'create' | 'replace'
type RowUploadStatus = 'review' | 'queued' | 'uploading' | 'completed' | 'error' | 'skipped'

interface ExistingVideoOption extends MatchableVideoCandidate {
  title: string
}

interface BulkFolderRow {
  id: string
  folderName: string
  cleanTitle: string
  files: File[]
  totalBytes: number
  detectedQualities: string[]
  maxQuality: string
  hasRemuxIndex?: boolean
  validationError?: string
  actionMode: RowActionMode
  targetVideoId: string | number | null
  matchedVideoId: string | number | null
  matchedVideoTitle?: string
  matchedHasHls: boolean
  matchedStatus?: string | null
  status: RowUploadStatus
  progress: number
  bytesUploaded: number
  speedBps: number
  etaSeconds: number | null
  phaseText?: string
  uploadError?: string
  resultVideoId?: string | number | null
  resultVideoTitle?: string
  oldMediaId?: string | number | null
  oldFolderKey?: string | null
  cleanedUp?: boolean
}

export const VideoBulkUpload: React.FC = () => {
  const { query, refineListData } = useListQuery()
  const folderInputRef = useRef<HTMLInputElement>(null)
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map())

  const [isDragOver, setIsDragOver] = useState(false)
  const [inspecting, setInspecting] = useState(false)
  const [noticeError, setNoticeError] = useState<string | null>(null)
  const [rows, setRows] = useState<BulkFolderRow[]>([])
  const [existingVideos, setExistingVideos] = useState<ExistingVideoOption[]>([])
  const [isQueueRunning, setIsQueueRunning] = useState(false)
  const [cleaningBatch, setCleaningBatch] = useState(false)

  const hasPanelOpen = rows.length > 0 || inspecting || Boolean(noticeError)
  const hasAnyUploaded = rows.some(
    (r) =>
      r.status === 'queued' ||
      r.status === 'uploading' ||
      r.status === 'completed' ||
      r.status === 'error' ||
      r.status === 'skipped',
  )

  useEffect(() => {
    if (!isQueueRunning) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isQueueRunning])

  const fetchAllExistingVideos = useCallback(async (): Promise<ExistingVideoOption[]> => {
    try {
      const mapped: ExistingVideoOption[] = []
      let page = 1
      while (page <= 20) {
        const res = await fetch(
          `/api/videos?limit=500&page=${page}&depth=1&sort=-publishedAt&draft=true`,
          {
            credentials: 'include',
          },
        )
        if (!res.ok) break
        const data = (await res.json()) as { docs?: any[]; hasNextPage?: boolean }
        for (const doc of data.docs || []) {
          mapped.push({
            id: doc.id,
            title: String(doc.title || doc.slug || `فيديو #${doc.id}`),
            slug: doc.slug,
            _status: doc._status ?? null,
            episodeNumber: doc.episodeNumber,
            partNumber: doc.partNumber,
            hlsStream: doc.hlsStream,
            videoFile: doc.videoFile,
          })
        }
        if (!data.hasNextPage) break
        page++
      }
      setExistingVideos(mapped)
      return mapped
    } catch {
      return []
    }
  }, [])

  const prepareReviewRows = useCallback(
    async (packages: ExtractedHlsPackage[]) => {
      setNoticeError(null)
      if (!packages || packages.length === 0) {
        setNoticeError(
          'لم يتم العثور على أي مجلدات تحتوي على master.m3u8 في العناصر المحددة.',
        )
        return
      }

      setInspecting(true)
      try {
        const candidates = await fetchAllExistingVideos()
        const prepared: BulkFolderRow[] = []

        for (let i = 0; i < packages.length; i++) {
          const pkg = packages[i]!
          const rowId = `bulk-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`
          const { cleanTitle } = cleanHlsFolderTitle(pkg.folderName)

          try {
            const validated = await validateAndInspectHlsPackage(pkg.folderName, pkg.files)
            const deterministicKey = formatDeterministicHlsFolderKeyFromName(pkg.folderName)
            const matched = findBestMatchingVideo(pkg.folderName, deterministicKey, candidates)
            const matchedHasHls = hasHlsStream(matched)
            const defaultActionMode: RowActionMode = matched
              ? matchedHasHls
                ? 'skip'
                : 'replace'
              : 'create'

            prepared.push({
              id: rowId,
              folderName: pkg.folderName,
              cleanTitle: validated.cleanTitle || cleanTitle,
              files: pkg.files,
              totalBytes: validated.totalBytes,
              detectedQualities: validated.detectedQualities,
              maxQuality: validated.maxQuality,
              hasRemuxIndex: validated.hasRemuxIndex,
              actionMode: defaultActionMode,
              targetVideoId: defaultActionMode === 'replace' && matched ? matched.id : null,
              matchedVideoId: matched ? matched.id : null,
              matchedVideoTitle: matched?.title,
              matchedHasHls,
              matchedStatus: matched?._status ?? null,
              status: 'review',
              progress: 0,
              bytesUploaded: 0,
              speedBps: 0,
              etaSeconds: null,
            })
          } catch (err: any) {
            prepared.push({
              id: rowId,
              folderName: pkg.folderName,
              cleanTitle,
              files: pkg.files,
              totalBytes: pkg.files.reduce((s, f) => s + f.size, 0),
              detectedQualities: [],
              maxQuality: '',
              validationError: err?.message || 'ملفات مجلد HLS غير مكتملة.',
              actionMode: 'skip',
              targetVideoId: null,
              matchedVideoId: null,
              matchedHasHls: false,
              status: 'error',
              progress: 0,
              bytesUploaded: 0,
              speedBps: 0,
              etaSeconds: null,
            })
          }
        }

        setRows(prepared)
      } finally {
        setInspecting(false)
      }
    },
    [fetchAllExistingVideos],
  )

  const handleDrop = useCallback(
    async (dt: DataTransfer) => {
      if (isQueueRunning) return
      const extracted = await extractHlsAndRegularFromDataTransfer(dt)
      await prepareReviewRows(extracted.hlsPackages)
    },
    [isQueueRunning, prepareReviewRows],
  )

  const handleFolderInput = useCallback(
    async (fileList: FileList) => {
      if (isQueueRunning) return
      const extracted = extractHlsAndRegularFromFileList(fileList)
      await prepareReviewRows(extracted.hlsPackages)
    },
    [isQueueRunning, prepareReviewRows],
  )

  const updateRowSelection = (rowId: string, selectedValue: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row
        if (selectedValue === 'skip') {
          return { ...row, actionMode: 'skip', targetVideoId: null }
        }
        if (selectedValue === 'create') {
          return { ...row, actionMode: 'create', targetVideoId: null }
        }
        if (selectedValue.startsWith('replace:')) {
          const idPart = selectedValue.slice('replace:'.length)
          const numericOrStr = /^\d+$/.test(idPart) ? Number(idPart) : idPart
          return { ...row, actionMode: 'replace', targetVideoId: numericOrStr }
        }
        return row
      }),
    )
  }

  const setAllActionMode = (mode: 'smart' | 'create' | 'replace' | 'skip') => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.validationError) return row
        if (mode === 'smart') {
          if (row.matchedHasHls) {
            return { ...row, actionMode: 'skip', targetVideoId: null }
          }
          if (row.matchedVideoId != null) {
            return { ...row, actionMode: 'replace', targetVideoId: row.matchedVideoId }
          }
          return { ...row, actionMode: 'create', targetVideoId: null }
        }
        if (mode === 'create') {
          return { ...row, actionMode: 'create', targetVideoId: null }
        }
        if (mode === 'replace') {
          return row.matchedVideoId != null
            ? { ...row, actionMode: 'replace', targetVideoId: row.matchedVideoId }
            : { ...row, actionMode: 'create', targetVideoId: null }
        }
        return { ...row, actionMode: 'skip', targetVideoId: null }
      }),
    )
  }

  const runSingleRow = useCallback(async (row: BulkFolderRow) => {
    const controller = new AbortController()
    abortControllersRef.current.set(row.id, controller)

    setRows((prev) =>
      prev.map((r) =>
        r.id === row.id
          ? {
              ...r,
              status: 'uploading',
              uploadError: undefined,
              progress: 1,
              bytesUploaded: 0,
            }
          : r,
      ),
    )

    try {
      const isCreate = row.actionMode === 'create'
      const result = await uploadHlsPackageResumable({
        folderName: row.folderName,
        files: row.files,
        videoId: isCreate ? undefined : row.targetVideoId,
        titleOverride: isCreate ? row.cleanTitle : undefined,
        createIfMissing: isCreate,
        allowAutoMatch: false,
        unlinkOldMp4: true,
        deleteOldMp4: false,
        signal: controller.signal,
        onProgress: (state) => {
          setRows((prev) =>
            prev.map((r) =>
              r.id === row.id
                ? {
                    ...r,
                    progress: state.progress,
                    bytesUploaded: state.bytesUploaded,
                    speedBps: state.speedBps,
                    etaSeconds: state.etaSeconds,
                    phaseText:
                      state.phase === 'saving'
                        ? 'حفظ في قاعدة البيانات…'
                        : state.phase === 'verifying'
                          ? 'التحقق من R2…'
                          : state.currentFile || undefined,
                  }
                : r,
            ),
          )
        },
      })

      setRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                status: 'completed',
                progress: 100,
                bytesUploaded: r.totalBytes,
                speedBps: 0,
                etaSeconds: 0,
                resultVideoId: result.video?.id,
                resultVideoTitle: result.video?.title,
                oldMediaId: result.oldMediaId,
                oldFolderKey: result.oldFolderKey,
              }
            : r,
        ),
      )
    } catch (err: any) {
      setRows((prev) =>
        prev.map((r) =>
          r.id === row.id
            ? {
                ...r,
                status: 'error',
                speedBps: 0,
                uploadError:
                  err?.name === 'AbortError'
                    ? 'تم إلغاء الرفع'
                    : err?.message || 'تعذّر رفع المجلد.',
              }
            : r,
        ),
      )
    } finally {
      abortControllersRef.current.delete(row.id)
    }
  }, [])

  const startApprovedUploads = useCallback(async () => {
    const approvedRows = rows.filter(
      (r) => !r.validationError && (r.actionMode === 'replace' || r.actionMode === 'create'),
    )
    if (approvedRows.length === 0) return

    setRows((prev) =>
      prev.map((r) => {
        if (r.validationError) return { ...r, status: 'error' }
        if (r.actionMode === 'skip') return { ...r, status: 'skipped' }
        return { ...r, status: 'queued' }
      }),
    )

    setIsQueueRunning(true)
    try {
      const queue = [...approvedRows]
      // Upload 1 HLS folder at a time (4 parallel R2 parts) so folders do not contend on the same origin
      const concurrency = 1
      let cursor = 0

      const worker = async () => {
        while (cursor < queue.length) {
          const item = queue[cursor++]!
          await runSingleRow(item)
        }
      }

      await Promise.all(Array.from({ length: concurrency }, () => worker()))
      try {
        await refineListData(query || {})
      } catch {
        // Non-fatal refresh error
      }
    } finally {
      setIsQueueRunning(false)
    }
  }, [query, refineListData, rows, runSingleRow])

  const retryRow = useCallback(
    async (rowId: string) => {
      const target = rows.find((r) => r.id === rowId)
      if (!target || target.validationError || isQueueRunning) return
      setIsQueueRunning(true)
      try {
        await runSingleRow(target)
        try {
          await refineListData(query || {})
        } catch {}
      } finally {
        setIsQueueRunning(false)
      }
    },
    [isQueueRunning, query, refineListData, rows, runSingleRow],
  )

  const handleCancelAll = () => {
    for (const ctrl of abortControllersRef.current.values()) {
      ctrl.abort()
    }
    abortControllersRef.current.clear()
  }

  const handleClosePanel = () => {
    if (isQueueRunning) return
    setRows([])
    setNoticeError(null)
  }

  const cleanupCandidates = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.status === 'completed' &&
          !r.cleanedUp &&
          (r.oldMediaId != null || Boolean(r.oldFolderKey)),
      ),
    [rows],
  )

  const handleBatchCleanupOldFiles = async () => {
    if (cleanupCandidates.length === 0) return
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف ملفات الفيديو القديمة لعدد ${cleanupCandidates.length} فيديو لتوفير المساحة على Cloudflare R2؟\nلا يمكن التراجع عن هذا الإجراء.`,
    )
    if (!confirmed) return

    setCleaningBatch(true)
    try {
      for (const row of cleanupCandidates) {
        try {
          const res = await fetch('/api/videos/cleanup-old-source', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              videoId: row.resultVideoId ?? row.targetVideoId ?? undefined,
              oldMediaId: row.oldMediaId ?? undefined,
              oldFolderKey: row.oldFolderKey ?? undefined,
            }),
          })
          if (res.ok) {
            setRows((prev) =>
              prev.map((item) => (item.id === row.id ? { ...item, cleanedUp: true } : item)),
            )
          }
        } catch {
          // Continue cleaning remaining items
        }
      }
    } finally {
      setCleaningBatch(false)
    }
  }

  const existingVideosById = useMemo(() => {
    const map = new Map<string, ExistingVideoOption>()
    for (const v of existingVideos) {
      map.set(String(v.id), v)
    }
    return map
  }, [existingVideos])

  const existingVideoOptions = useMemo(
    () =>
      existingVideos.map((v) => (
        <option key={String(v.id)} value={`replace:${v.id}`}>
          استبدال: {v.title} (#{v.id})
        </option>
      )),
    [existingVideos],
  )

  const counts = useMemo(() => {
    let replace = 0
    let create = 0
    let skip = 0
    let invalid = 0
    let completed = 0
    let error = 0
    let alreadyUploaded = 0
    for (const r of rows) {
      if (r.validationError) invalid++
      else {
        if (r.matchedHasHls) alreadyUploaded++
        if (r.actionMode === 'replace') replace++
        else if (r.actionMode === 'create') create++
        else skip++
      }

      if (r.status === 'completed') completed++
      if (r.status === 'error') error++
    }
    return { replace, create, skip, invalid, completed, error, alreadyUploaded }
  }, [rows])

  return (
    <div className="video-bulk-upload">
      <input
        ref={folderInputRef}
        type="file"
        hidden
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleFolderInput(e.target.files)
          }
          e.target.value = ''
        }}
      />

      {/* Compact Top Drop/Action Bar */}
      <div
        className={`video-bulk-upload__bar${
          isDragOver ? ' video-bulk-upload__bar--dragover' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault()
          if (!isQueueRunning && !isDragOver) setIsDragOver(true)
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
          if (!isQueueRunning) void handleDrop(e.dataTransfer)
        }}
      >
        <div className="video-bulk-upload__bar-info">
          <div className="video-bulk-upload__bar-icon">
            <CloudUpload size={20} />
          </div>
          <div>
            <h3 className="video-bulk-upload__bar-title">رفع مجلدات HLS دفعة واحدة</h3>
            <p className="video-bulk-upload__bar-sub">
              اسحب وأفلت مجلداً يحتوي على حلقات HLS متعددة (أو اضغط للاختيار) لمراجعتها ومطابقتها مع
              فيديوهاتك قبل الرفع.
            </p>
          </div>
        </div>

        <div className="video-bulk-upload__bar-actions">
          <button
            type="button"
            className="video-bulk-upload__btn video-bulk-upload__btn--primary"
            disabled={isQueueRunning || inspecting}
            onClick={() => folderInputRef.current?.click()}
          >
            {inspecting ? (
              <Loader2 size={16} className="video-bulk-upload__spin" />
            ) : (
              <FolderOpen size={16} />
            )}
            <span>اختيار مجلد HLS أو مجموعة مجلدات</span>
          </button>
        </div>
      </div>

      {/* Panel for Errors / Review Table / Active Queue */}
      {hasPanelOpen ? (
        <div className="video-bulk-upload__panel">
          {noticeError ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                color: 'var(--theme-error-700)',
                fontSize: '0.88rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={16} />
                <span>{noticeError}</span>
              </span>
              <button type="button" className="video-bulk-upload__btn" onClick={handleClosePanel}>
                <X size={14} />
                <span>إغلاق</span>
              </button>
            </div>
          ) : null}

          {inspecting ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
              <Loader2 size={16} className="video-bulk-upload__spin" color="var(--theme-brand-600)" />
              <span>جارٍ فحص المجلدات ومطابقة العناوين مع الفيديوهات الحالية…</span>
            </div>
          ) : null}

          {rows.length > 0 && !inspecting ? (
            <>
              <div className="video-bulk-upload__panel-header">
                <div className="video-bulk-upload__summary-pills">
                  <span className="video-bulk-upload__pill video-bulk-upload__pill--replace">
                    سيتم استبداله: {counts.replace}
                  </span>
                  <span className="video-bulk-upload__pill video-bulk-upload__pill--create">
                    فيديو جديد: {counts.create}
                  </span>
                  <span className="video-bulk-upload__pill video-bulk-upload__pill--skip">
                    تخطي: {counts.skip}
                  </span>
                  {counts.alreadyUploaded > 0 ? (
                    <span className="video-bulk-upload__pill video-bulk-upload__pill--already">
                      مرفوع مسبقاً: {counts.alreadyUploaded}
                    </span>
                  ) : null}
                  {counts.invalid > 0 ? (
                    <span className="video-bulk-upload__pill video-bulk-upload__pill--error">
                      غير صالح: {counts.invalid}
                    </span>
                  ) : null}
                  {hasAnyUploaded ? (
                    <span className="video-bulk-upload__pill">
                      مكتمل: {counts.completed} / {counts.replace + counts.create}
                    </span>
                  ) : null}
                </div>

                <div className="video-bulk-upload__bar-actions">
                  {!hasAnyUploaded ? (
                    <button
                      type="button"
                      className="video-bulk-upload__btn video-bulk-upload__btn--primary"
                      disabled={counts.replace + counts.create === 0 || isQueueRunning}
                      onClick={() => void startApprovedUploads()}
                    >
                      <CloudUpload size={16} />
                      <span>بدء رفع المجلدات المعتمدة ({counts.replace + counts.create})</span>
                    </button>
                  ) : isQueueRunning ? (
                    <button
                      type="button"
                      className="video-bulk-upload__btn video-bulk-upload__btn--danger"
                      onClick={handleCancelAll}
                    >
                      <X size={15} />
                      <span>إيقاف الرفع</span>
                    </button>
                  ) : null}

                  {!isQueueRunning ? (
                    <button
                      type="button"
                      className="video-bulk-upload__btn"
                      onClick={handleClosePanel}
                    >
                      <X size={15} />
                      <span>إغلاق</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {cleanupCandidates.length > 0 && !isQueueRunning ? (
                <div className="video-bulk-upload__cleanup-bar">
                  <span>
                    تم استبدال {cleanupCandidates.length} فيديو مع الإبقاء على الملفات القديمة
                    بأمان.
                  </span>
                  <button
                    type="button"
                    className="video-bulk-upload__btn video-bulk-upload__btn--warning"
                    disabled={cleaningBatch}
                    onClick={() => void handleBatchCleanupOldFiles()}
                  >
                    {cleaningBatch ? (
                      <Loader2 size={14} className="video-bulk-upload__spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    <span>حذف الملفات القديمة لتوفير المساحة ({cleanupCandidates.length})</span>
                  </button>
                </div>
              ) : null}

              {!isQueueRunning && !hasAnyUploaded && rows.length > 0 ? (
                <div style={{ display: 'flex', gap: '8px', padding: '10px 16px', background: 'var(--theme-elevation-50)', borderBottom: '1px solid var(--theme-border-color)', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--theme-elevation-600)' }}>إجراء جماعي سريع:</span>
                  <button
                    type="button"
                    style={{ padding: '5px 12px', fontSize: '11px', fontWeight: 700, borderRadius: '6px', background: 'var(--theme-warning-100)', color: 'var(--theme-warning-700)', border: '1px solid var(--theme-warning-200)', cursor: 'pointer' }}
                    onClick={() => setAllActionMode('smart')}
                  >
                    تخطي المرفوعة مسبقاً (تلقائي)
                  </button>
                  <button
                    type="button"
                    style={{ padding: '5px 12px', fontSize: '11px', fontWeight: 700, borderRadius: '6px', background: 'var(--theme-success-100)', color: 'var(--theme-success-700)', border: '1px solid var(--theme-success-200)', cursor: 'pointer' }}
                    onClick={() => setAllActionMode('create')}
                  >
                    تعيين الكل كـ «إنشاء جديد» ✓
                  </button>
                  <button
                    type="button"
                    style={{ padding: '5px 12px', fontSize: '11px', fontWeight: 700, borderRadius: '6px', background: 'color-mix(in srgb, var(--theme-brand-600) 12%, transparent)', color: 'var(--theme-brand-600)', border: '1px solid color-mix(in srgb, var(--theme-brand-600) 30%, transparent)', cursor: 'pointer' }}
                    onClick={() => setAllActionMode('replace')}
                  >
                    تعيين الكل كـ «استبدال»
                  </button>
                  <button
                    type="button"
                    style={{ padding: '5px 12px', fontSize: '11px', fontWeight: 700, borderRadius: '6px', background: 'var(--theme-elevation-100)', color: 'var(--theme-elevation-700)', border: '1px solid var(--theme-elevation-250)', cursor: 'pointer' }}
                    onClick={() => setAllActionMode('skip')}
                  >
                    تعيين الكل كـ «تخطي»
                  </button>
                </div>
              ) : null}

              <div className="video-bulk-upload__table-wrap">
                <table className="video-bulk-upload__table">
                  <thead>
                    <tr>
                      <th>المجلد</th>
                      <th>الجودات والحجم</th>
                      <th>الإجراء والفيديو المستهدف</th>
                      <th>الحالة والتقدم</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const selectVal = row.validationError
                        ? 'skip'
                        : row.actionMode === 'replace' && row.targetVideoId != null
                          ? `replace:${row.targetVideoId}`
                          : row.actionMode

                      return (
                        <tr key={row.id}>
                          <td>
                            <div className="video-bulk-upload__folder-name">{row.folderName}</div>
                            {row.cleanTitle && row.cleanTitle !== row.folderName ? (
                              <div className="video-bulk-upload__folder-sub">{row.cleanTitle}</div>
                            ) : null}
                            {row.matchedHasHls && row.matchedVideoId != null ? (
                              <div className="video-bulk-upload__uploaded-badge">
                                <CheckCircle2 size={12} />
                                <span>
                                  مرفوع مسبقاً ✓ (
                                  {row.matchedStatus === 'published' ? 'منشور' : 'مسودة'})
                                </span>
                                <a
                                  href={`/admin/collections/videos/${row.matchedVideoId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    color: 'inherit',
                                    textDecoration: 'underline',
                                  }}
                                >
                                  <span>فتح</span>
                                  <ExternalLink size={11} />
                                </a>
                              </div>
                            ) : null}
                          </td>

                          <td>
                            {row.validationError ? (
                              <span style={{ color: 'var(--theme-error-700)', fontSize: '0.8rem' }}>
                                {row.validationError}
                              </span>
                            ) : (
                              <>
                                <div className="video-bulk-upload__qualities">
                                  {row.detectedQualities.map((q) => (
                                    <span key={q} className="video-bulk-upload__q-tag">
                                      {q}
                                    </span>
                                  ))}
                                  {row.hasRemuxIndex ? (
                                    <span
                                      className="video-bulk-upload__q-tag"
                                      style={{
                                        background: 'var(--theme-success-100)',
                                        color: 'var(--theme-success-700)',
                                        border: '1px solid var(--theme-success-200)',
                                        fontWeight: 600,
                                      }}
                                      title="فهارس التحميل السريع متوفرة (.remux.bin)"
                                    >
                                      <Zap size={11} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 2 }} />
                                      Remux
                                    </span>
                                  ) : null}
                                </div>
                                <div className="video-bulk-upload__folder-sub">
                                  {formatBytes(row.totalBytes)}
                                </div>
                              </>
                            )}
                          </td>

                          <td>
                            {row.validationError ? (
                              <span style={{ color: 'var(--theme-elevation-450)' }}>—</span>
                            ) : !isQueueRunning && row.status === 'review' ? (
                              <select
                                className="video-bulk-upload__select"
                                value={selectVal}
                                onChange={(e) => updateRowSelection(row.id, e.target.value)}
                                aria-label={`إجراء للمجلد ${row.folderName}`}
                              >
                                <option value="skip">تخطي (عدم الرفع)</option>
                                <option value="create">
                                  إنشاء فيديو جديد (مسودة) بعنوان: {row.cleanTitle}
                                </option>
                                {existingVideoOptions}
                              </select>
                            ) : (
                              <div className="video-bulk-upload__folder-sub">
                                {row.actionMode === 'skip'
                                  ? 'تخطي (عدم الرفع)'
                                  : row.actionMode === 'create'
                                    ? `إنشاء فيديو جديد (مسودة): ${row.cleanTitle}`
                                    : `استبدال: ${existingVideosById.get(String(row.targetVideoId))?.title || 'فيديو'} (#${row.targetVideoId})`}
                              </div>
                            )}
                          </td>

                          <td>
                            {row.status === 'review' ? (
                              row.actionMode === 'skip' && row.matchedHasHls ? (
                                <span className="video-bulk-upload__status-text video-bulk-upload__status-text--done">
                                  سيتم التخطي (مرفوع مسبقاً ✓)
                                </span>
                              ) : (
                                <span className="video-bulk-upload__status-text">بانتظار التأكيد</span>
                              )
                            ) : row.status === 'skipped' ? (
                              row.matchedHasHls && row.matchedVideoId != null ? (
                                <div className="video-bulk-upload__status-text video-bulk-upload__status-text--done">
                                  <span>تم التخطي — مرفوع مسبقاً ✓</span>
                                  <a
                                    href={`/admin/collections/videos/${row.matchedVideoId}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      color: 'var(--theme-brand-600)',
                                      textDecoration: 'none',
                                    }}
                                  >
                                    <span>فتح</span>
                                    <ExternalLink size={12} />
                                  </a>
                                </div>
                              ) : (
                                <span className="video-bulk-upload__status-text">تم التخطي</span>
                              )
                            ) : row.status === 'queued' ? (
                              <span className="video-bulk-upload__status-text">في الانتظار…</span>
                            ) : row.status === 'uploading' ? (
                              <div className="video-bulk-upload__progress-wrap">
                                <div className="video-bulk-upload__progress-track">
                                  <div
                                    className="video-bulk-upload__progress-fill"
                                    style={{ width: `${row.progress}%` }}
                                  />
                                </div>
                                <div className="video-bulk-upload__status-text">
                                  <span>
                                    {row.progress}% ({formatBytes(row.bytesUploaded)})
                                  </span>
                                  <span>
                                    {row.speedBps > 0 ? formatSpeed(row.speedBps) : row.phaseText}
                                    {row.etaSeconds ? ` • ${formatEtaArabic(row.etaSeconds)}` : ''}
                                  </span>
                                </div>
                              </div>
                            ) : row.status === 'completed' ? (
                              <div className="video-bulk-upload__progress-wrap">
                                <div className="video-bulk-upload__progress-track">
                                  <div
                                    className="video-bulk-upload__progress-fill video-bulk-upload__progress-fill--done"
                                    style={{ width: '100%' }}
                                  />
                                </div>
                                <div className="video-bulk-upload__status-text video-bulk-upload__status-text--done">
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <CheckCircle2 size={13} />
                                    <span>
                                      {row.actionMode === 'create'
                                        ? 'تم الإنشاء كمسودة ✓'
                                        : 'تم الاستبدال والحفظ ✓'}
                                    </span>
                                  </span>
                                  {row.resultVideoId ? (
                                    <a
                                      href={`/admin/collections/videos/${row.resultVideoId}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 3,
                                        color: 'var(--theme-brand-600)',
                                        textDecoration: 'none',
                                      }}
                                    >
                                      <span>فتح</span>
                                      <ExternalLink size={12} />
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            ) : (
                              <div className="video-bulk-upload__progress-wrap">
                                <div className="video-bulk-upload__status-text video-bulk-upload__status-text--error">
                                  <span>{row.validationError || row.uploadError || 'تعذّر الرفع'}</span>
                                  {!row.validationError && !isQueueRunning ? (
                                    <button
                                      type="button"
                                      className="video-bulk-upload__btn"
                                      style={{ minHeight: 28, padding: '0 8px', fontSize: '0.76rem' }}
                                      onClick={() => void retryRow(row.id)}
                                    >
                                      <RotateCcw size={12} />
                                      <span>إعادة المحاولة</span>
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export default VideoBulkUpload
