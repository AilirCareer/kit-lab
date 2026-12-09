'use client'

import {
  Calendar,
  Check,
  CheckSquare,
  CloudUpload,
  Copy,
  ExternalLink,
  Eye,
  File,
  FileText,
  Film,
  Folder,
  FolderOpen,
  FolderPlus,
  Grid3x3,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Music,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import Link from 'next/link'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import './MediaLibrary.scss'
import { extractHlsAndRegularFromDataTransfer } from '@/core/storage/dropExtract'
import { formatBytes } from '@/core/storage/r2DirectUpload'
import {
  acceptForFilter,
  emptyLabel,
  extractDocFolderId,
  formatArabicDate,
  isImageMime,
  MEDIA_FILTERS,
  mediaKind,
  mediaLabel,
  mediaOriginalUrl,
  mediaThumbUrl,
  type FolderItem,
  type MediaDoc,
  type MediaFilter,
  type MediaViewMode,
} from './media'
import { UploadDropzoneBanner, UploadProgressPanel } from './UploadProgressPanel'
import { useMediaUploadQueue } from './useMediaUploadQueue'

type MediaListResponse = {
  docs?: MediaDoc[]
  hasNextPage?: boolean
}

type MediaStats = Partial<Record<MediaFilter, number>>

type MediaGridProps = {
  canUpload?: boolean
  header?: React.ReactNode
  initialFilter?: MediaFilter
  mode: 'library' | 'picker'
  onPick: (doc: MediaDoc) => void
  docUrl?: (doc: MediaDoc) => string
}

const PAGE_SIZE = 48

const buildQuery = (
  page: number,
  filter: MediaFilter,
  search: string,
  selectedFolder: 'all' | 'none' | number,
): string => {
  const params = new URLSearchParams()
  params.set('limit', String(PAGE_SIZE))
  params.set('page', String(page))
  params.set('sort', '-createdAt')
  params.set('depth', '0')

  let andIdx = 0

  if (filter !== 'all') {
    params.set(`where[and][${andIdx}][mimeType][contains]`, filter)
    andIdx++
  }

  const trimmed = search.trim()
  if (trimmed) {
    params.set(`where[and][${andIdx}][or][0][filename][contains]`, trimmed)
    params.set(`where[and][${andIdx}][or][1][alt][contains]`, trimmed)
    andIdx++
  }

  if (selectedFolder === 'none') {
    params.set(`where[and][${andIdx}][folder][exists]`, 'false')
    andIdx++
  } else if (typeof selectedFolder === 'number') {
    params.set(`where[and][${andIdx}][folder][equals]`, String(selectedFolder))
    andIdx++
  }

  return params.toString()
}

const FileGlyph = ({ mimeType }: { mimeType?: string | null }) => {
  const kind = mediaKind(mimeType)
  if (kind === 'video') return <Film size={24} aria-hidden />
  if (kind === 'audio') return <Music size={24} aria-hidden />
  if (kind === 'pdf') return <FileText size={24} aria-hidden />
  if (kind === 'image') return <ImageIcon size={24} aria-hidden />
  return <File size={24} aria-hidden />
}

const kindBadgeLabel = (mimeType?: string | null): string | null => {
  const kind = mediaKind(mimeType)
  if (kind === 'video') return 'فيديو'
  if (kind === 'audio') return 'صوت'
  if (kind === 'pdf') return 'PDF'
  return null
}

export const MediaGrid: React.FC<MediaGridProps> = ({
  canUpload = true,
  header,
  initialFilter = 'all',
  mode,
  onPick,
  docUrl,
}) => {
  const [filter, setFilter] = useState<MediaFilter>(initialFilter)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [docs, setDocs] = useState<MediaDoc[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<MediaStats | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  // Folder state
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [selectedFolder, setSelectedFolder] = useState<'all' | 'none' | number>('all')
  const [createFolderModalOpen, setCreateFolderModalOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [creatingFolder, setCreatingFolder] = useState(false)

  // View Mode state (persisted in localStorage)
  const [viewMode, setViewMode] = useState<MediaViewMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('payload_media_view_mode') as MediaViewMode
      if (saved === 'grid' || saved === 'compact' || saved === 'table') {
        return saved
      }
    }
    return 'grid'
  })

  const handleSetViewMode = (nextMode: MediaViewMode) => {
    setViewMode(nextMode)
    if (typeof window !== 'undefined') {
      localStorage.setItem('payload_media_view_mode', nextMode)
    }
  }

  // Quick Inspector state
  const [inspectingDoc, setInspectingDoc] = useState<MediaDoc | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // Bulk Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isSelectMode, setIsSelectMode] = useState(false)
  const [moveFolderModalOpen, setMoveFolderModalOpen] = useState(false)
  const [targetMoveFolder, setTargetMoveFolder] = useState<number | 'none'>('none')
  const [bulkActionLoading, setBulkActionLoading] = useState(false)

  const sentinelRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef(0)
  const pagingRef = useRef(false)
  const dragCounterRef = useRef(0)

  const folderMap = useMemo(() => {
    const map = new Map<number, string>()
    folders.forEach((f) => map.set(f.id, f.name))
    return map
  }, [folders])

  const getFolderBadgeName = useCallback(
    (folderField?: any): string | null => {
      if (folderField == null) return null
      if (typeof folderField === 'object' && folderField.name) return folderField.name
      const id = typeof folderField === 'object' ? folderField.id : Number(folderField)
      if (isNaN(id)) return null
      return folderMap.get(id) || `مجلد #${id}`
    },
    [folderMap],
  )

  const handleCopyDocUrl = useCallback((doc: MediaDoc) => {
    const raw = doc.url || (doc.filename ? `/api/media/file/${doc.filename}` : '')
    if (!raw || typeof window === 'undefined') return
    const fullUrl = raw.startsWith('http') ? raw : `${window.location.origin}${raw}`
    navigator.clipboard
      .writeText(fullUrl)
      .then(() => {
        setCopiedLink(true)
        setTimeout(() => setCopiedLink(false), 2000)
      })
      .catch(() => {})
  }, [])

  // Window-level safety cleanup for drag overlay
  useEffect(() => {
    if (!isDragging) return

    const handleWindowDrop = () => {
      setIsDragging(false)
      dragCounterRef.current = 0
    }

    const handleWindowDragLeave = (e: DragEvent) => {
      if (
        e.clientX <= 0 ||
        e.clientY <= 0 ||
        e.clientX >= window.innerWidth ||
        e.clientY >= window.innerHeight
      ) {
        setIsDragging(false)
        dragCounterRef.current = 0
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsDragging(false)
        dragCounterRef.current = 0
      }
    }

    window.addEventListener('drop', handleWindowDrop, true)
    window.addEventListener('dragend', handleWindowDrop)
    window.addEventListener('dragleave', handleWindowDragLeave)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('drop', handleWindowDrop, true)
      window.removeEventListener('dragend', handleWindowDrop)
      window.removeEventListener('dragleave', handleWindowDragLeave)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isDragging])

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const loadStats = useCallback(() => {
    fetch('/api/media/stats', { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: MediaStats | null) => {
        if (data) setStats(data)
      })
      .catch(() => {
        setStats(null)
      })
  }, [])

  const loadFolders = useCallback(() => {
    fetch('/api/media/folders', { credentials: 'include' })
      .then((res): Promise<any> => (res.ok ? res.json() : Promise.resolve(null)))
      .then((data: any) => {
        if (data && Array.isArray(data.docs)) {
          setFolders(data.docs)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadStats()
    loadFolders()
  }, [loadStats, loadFolders])

  const selectedFolderName = useMemo(() => {
    if (selectedFolder === 'all') return null
    if (selectedFolder === 'none') return 'بدون مجلد'
    const found = folders.find((f) => f.id === selectedFolder)
    return found?.name || `مجلد #${selectedFolder}`
  }, [selectedFolder, folders])

  const selectedDocs = useMemo(() => {
    return docs.filter((doc) => selectedIds.has(String(doc.id)))
  }, [docs, selectedIds])

  const selectedTotalBytes = useMemo(() => {
    return selectedDocs.reduce((acc, doc) => acc + (doc.filesize || 0), 0)
  }, [selectedDocs])

  const {
    queue,
    summary,
    enqueueFiles,
    pauseItem,
    resumeItem,
    cancelItem,
    retryItem,
    removeItem,
    clearCompleted,
    clearAll,
    forceReupload,
  } = useMediaUploadQueue({
    maxConcurrent: 2,
    onFileSuccess: (doc) => {
      setDocs((current) => [
        doc,
        ...current.filter((existing) => String(existing.id) !== String(doc.id)),
      ])
      loadStats()
    },
  })

  // Handle uploading into active folder
  const handleEnqueue = useCallback(
    (files: FileList | File[]) => {
      enqueueFiles(files, {
        folder: typeof selectedFolder === 'number' ? selectedFolder : null,
      })
    },
    [enqueueFiles, selectedFolder],
  )

  const [hlsDropHint, setHlsDropHint] = useState<string | null>(null)

  const handleDropTransfer = useCallback(
    async (dataTransfer: DataTransfer) => {
      try {
        const { hlsPackages, regularFiles } = await extractHlsAndRegularFromDataTransfer(dataTransfer)
        if (hlsPackages.length > 0) {
          setHlsDropHint(
            `مجلدات البث المتكيف HLS (${hlsPackages.length}) تُرفع مباشرة من قسم المكتبة المرئية لضمان ربطها بالفيديو الصحيح.`,
          )
        }
        if (regularFiles.length > 0) {
          handleEnqueue(regularFiles)
        }
      } catch (err) {
        console.error('[MediaGrid] drop extract error:', err)
      }
    },
    [handleEnqueue],
  )

  // Fetch docs when filter, search, or selectedFolder changes
  useEffect(() => {
    const requestId = ++requestRef.current
    const controller = new AbortController()
    pagingRef.current = false
    setLoading(true)
    setError(null)

    fetch(`/api/media?${buildQuery(1, filter, search, selectedFolder)}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('failed')
        return response.json() as Promise<MediaListResponse>
      })
      .then((data) => {
        if (requestId !== requestRef.current) return
        setDocs(data.docs || [])
        setPage(1)
        setHasMore(Boolean(data.hasNextPage))
        setLoading(false)
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
        if (requestId !== requestRef.current) return
        setError('تعذّر تحميل الملفات.')
        setLoading(false)
      })

    return () => controller.abort()
  }, [filter, search, selectedFolder])

  // Infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore || loading) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries[0]?.isIntersecting || pagingRef.current) return
      pagingRef.current = true
      const nextPage = page + 1
      const requestId = requestRef.current

      setLoading(true)
      fetch(`/api/media?${buildQuery(nextPage, filter, search, selectedFolder)}`, {
        credentials: 'include',
      })
        .then((response) => {
          if (!response.ok) throw new Error('failed')
          return response.json() as Promise<MediaListResponse>
        })
        .then((data) => {
          if (requestId !== requestRef.current) return
          setDocs((current) => {
            const seen = new Set(current.map((doc) => String(doc.id)))
            const next = (data.docs || []).filter((doc) => !seen.has(String(doc.id)))
            return [...current, ...next]
          })
          setPage(nextPage)
          setHasMore(Boolean(data.hasNextPage))
          setLoading(false)
          pagingRef.current = false
        })
        .catch(() => {
          if (requestId !== requestRef.current) return
          setError('تعذّر تحميل المزيد.')
          setLoading(false)
          pagingRef.current = false
        })
    })

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [filter, hasMore, loading, page, search, selectedFolder])

  // Selection handlers
  const toggleSelectDoc = useCallback((id: string | number) => {
    const key = String(id)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }, [])

  const selectAllInPage = useCallback(() => {
    setSelectedIds(new Set(docs.map((d) => String(d.id))))
  }, [docs])

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
    setIsSelectMode(false)
  }, [])

  // Bulk Actions
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف ${selectedIds.size} ملف وسائط نهائياً؟\n\nتنبيه: سيتم إزالة هذه الملفات من السحابة وقاعدة البيانات ولا يمكن التراجع عن ذلك.`,
    )
    if (!confirmed) return

    setBulkActionLoading(true)
    try {
      const res = await fetch('/api/media/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      })

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(err.error || 'تعذّر حذف الملفات المحددة')
      }

      setDocs((prev) => prev.filter((d) => !selectedIds.has(String(d.id))))
      clearSelection()
      loadStats()
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء حذف الملفات')
    } finally {
      setBulkActionLoading(false)
    }
  }

  const handleBulkMove = async (folderId: number | 'none') => {
    if (selectedIds.size === 0) return

    setBulkActionLoading(true)
    try {
      const res = await fetch('/api/media/bulk-move-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          folderId: folderId === 'none' ? null : folderId,
        }),
      })

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(err.error || 'تعذّر نقل الملفات للمجلد')
      }

      setDocs((prev) =>
        prev.map((d) => {
          if (selectedIds.has(String(d.id))) {
            return {
              ...d,
              folder: folderId === 'none' ? null : folderId,
            }
          }
          return d
        }),
      )

      if (selectedFolder !== 'all') {
        setDocs((prev) =>
          prev.filter((d) => {
            if (!selectedIds.has(String(d.id))) return true
            if (selectedFolder === 'none') return folderId === 'none'
            return folderId === selectedFolder
          }),
        )
      }

      clearSelection()
      setMoveFolderModalOpen(false)
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء نقل الملفات')
    } finally {
      setBulkActionLoading(false)
    }
  }

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    const name = newFolderName.trim()
    if (!name) return

    setCreatingFolder(true)
    try {
      const res = await fetch('/api/media/create-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name }),
      })

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(err.error || 'تعذّر إنشاء المجلد')
      }

      const data = (await res.json()) as { doc?: FolderItem }
      const createdFolder = data.doc
      if (createdFolder) {
        setFolders((prev) => [createdFolder, ...prev])
        setSelectedFolder(createdFolder.id)
        setNewFolderName('')
        setCreateFolderModalOpen(false)
      }
    } catch (err: any) {
      alert(err.message || 'فشل إنشاء المجلد')
    } finally {
      setCreatingFolder(false)
    }
  }

  return (
    <div
      className="media-library"
      onDragEnter={(e) => {
        e.preventDefault()
        if (!canUpload) return
        if (e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
          dragCounterRef.current += 1
          if (dragCounterRef.current === 1) {
            setIsDragging(true)
          }
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        if (canUpload && e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
          e.dataTransfer.dropEffect = 'copy'
          if (!isDragging) {
            setIsDragging(true)
          }
        }
      }}
      onDragLeave={(e) => {
        e.preventDefault()
        dragCounterRef.current = Math.max(0, dragCounterRef.current - 1)
        if (dragCounterRef.current === 0) {
          setIsDragging(false)
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragging(false)
        dragCounterRef.current = 0
        if (canUpload) {
          void handleDropTransfer(e.dataTransfer)
        }
      }}
    >
      {isDragging ? (
        <div
          className="media-library__drop-overlay"
          onDragOver={(e) => {
            e.preventDefault()
            e.stopPropagation()
            e.dataTransfer.dropEffect = 'copy'
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragging(false)
              dragCounterRef.current = 0
            }
          }}
          onDrop={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setIsDragging(false)
            dragCounterRef.current = 0
            if (canUpload) {
              void handleDropTransfer(e.dataTransfer)
            }
          }}
        >
          <CloudUpload size={48} />
          <span>
            أفلت الفيديوهات أو الملفات هنا للرفع المباشر إلى سحابة R2
            {selectedFolderName ? ` (داخل مجلد: ${selectedFolderName})` : ''}
          </span>
        </div>
      ) : null}

      <div className="media-library__toolbar">
        {header ? <div className="media-library__header">{header}</div> : null}

        {canUpload ? (
          <UploadDropzoneBanner
            accept={acceptForFilter(filter)}
            compact={mode === 'picker'}
            isActiveUpload={summary.isActive}
            currentFolderName={selectedFolderName || undefined}
            onFilesSelected={handleEnqueue}
            onDataTransferDrop={(dt) => void handleDropTransfer(dt)}
            disableDropTarget
          />
        ) : null}

        {hlsDropHint ? (
          <div
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1px solid var(--theme-warning-300)',
              background: 'var(--theme-warning-50)',
              color: 'var(--theme-warning-700)',
              fontSize: '0.88rem',
              fontWeight: 600,
            }}
          >
            <span>{hlsDropHint}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                href="/admin/collections/videos"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  background: 'var(--theme-brand-600)',
                  color: 'var(--theme-brand-fg)',
                  textDecoration: 'none',
                  fontSize: '0.82rem',
                }}
              >
                <span>الانتقال إلى المكتبة المرئية</span>
                <ExternalLink size={13} />
              </Link>
              <button
                type="button"
                aria-label="إغلاق التنبيه"
                onClick={() => setHlsDropHint(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--theme-warning-700)',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ) : null}

        <UploadProgressPanel
          queue={queue}
          summary={summary}
          onCancelItem={cancelItem}
          onRetryItem={retryItem}
          onRemoveItem={removeItem}
          onClearCompleted={clearCompleted}
          onClearAll={clearAll}
          onPauseItem={pauseItem}
          onResumeItem={resumeItem}
          onSelectDoc={onPick}
          docUrl={docUrl}
          selectDocLabel={mode === 'picker' ? 'اختيار هذا الملف' : 'عرض التفاصيل'}
          onForceReupload={forceReupload}
        />

        {/* Folders Navigation Bar */}
        <div className="media-folders-bar" role="navigation" aria-label="تصفح حسب المجلدات">
          <div className="media-folders-bar__label">
            <Folder size={16} />
            <span>المجلد:</span>
          </div>

          <div className="media-folders-bar__scroll">
            <button
              type="button"
              className={`media-folders-bar__pill${selectedFolder === 'all' ? ' media-folders-bar__pill--active' : ''}`}
              onClick={() => setSelectedFolder('all')}
            >
              <span>جميع الوسائط</span>
            </button>

            <button
              type="button"
              className={`media-folders-bar__pill${selectedFolder === 'none' ? ' media-folders-bar__pill--active' : ''}`}
              onClick={() => setSelectedFolder('none')}
            >
              <span>بدون مجلد</span>
            </button>

            {folders.map((folder) => {
              const isSelected = selectedFolder === folder.id
              return (
                <button
                  key={folder.id}
                  type="button"
                  className={`media-folders-bar__pill${isSelected ? ' media-folders-bar__pill--active' : ''}`}
                  onClick={() => setSelectedFolder(folder.id)}
                >
                  <FolderOpen size={14} />
                  <span>{folder.name}</span>
                </button>
              )
            })}

            <button
              type="button"
              className="media-folders-bar__btn-add"
              onClick={() => setCreateFolderModalOpen(true)}
              title="إنشاء مجلد جديد"
            >
              <FolderPlus size={15} />
              <span>مجلد جديد</span>
            </button>
          </div>
        </div>

        {/* Search & Bulk Select Toolbar */}
        <div className="media-library__tools">
          <input
            className="media-library__search"
            type="search"
            value={searchInput}
            placeholder={
              selectedFolderName
                ? `ابحث داخل مجلد ${selectedFolderName}…`
                : 'ابحث باسم الملف أو النص البديل…'
            }
            autoFocus={mode === 'picker'}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault()
            }}
          />

          <div className="media-library__tools-actions">
            {/* View Mode Switcher */}
            <div className="media-view-switcher" role="radiogroup" aria-label="طريقة العرض">
              <button
                type="button"
                className={`media-view-switcher__btn${viewMode === 'grid' ? ' media-view-switcher__btn--active' : ''}`}
                onClick={() => handleSetViewMode('grid')}
                title="عرض شبكي قياسي"
                aria-label="عرض شبكي قياسي"
              >
                <LayoutGrid size={15} />
                <span>شبكي</span>
              </button>
              <button
                type="button"
                className={`media-view-switcher__btn${viewMode === 'compact' ? ' media-view-switcher__btn--active' : ''}`}
                onClick={() => handleSetViewMode('compact')}
                title="شبكة مدمجة (كثافة عالية)"
                aria-label="شبكة مدمجة"
              >
                <Grid3x3 size={15} />
                <span>مدمج</span>
              </button>
              <button
                type="button"
                className={`media-view-switcher__btn${viewMode === 'table' ? ' media-view-switcher__btn--active' : ''}`}
                onClick={() => handleSetViewMode('table')}
                title="عرض جدولي تفصيلي"
                aria-label="عرض جدولي تفصيلي"
              >
                <List size={15} />
                <span>جدول</span>
              </button>
            </div>

            <button
              type="button"
              className={`media-library__btn-toggle-select${
                isSelectMode || selectedIds.size > 0
                  ? ' media-library__btn-toggle-select--active'
                  : ''
              }`}
              onClick={() => {
                if (isSelectMode || selectedIds.size > 0) {
                  clearSelection()
                } else {
                  setIsSelectMode(true)
                }
              }}
            >
              <CheckSquare size={16} />
              <span>{isSelectMode || selectedIds.size > 0 ? 'إنهاء التحديد' : 'تحديد متعدد'}</span>
            </button>
          </div>
        </div>

        {/* Media Kind Filter Pills */}
        <div className="media-library__pills" role="tablist" aria-label="نوع الملف">
          {MEDIA_FILTERS.map((item) => {
            const count = stats?.[item.id]
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={`media-library__pill${filter === item.id ? ' media-library__pill--active' : ''}`}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
                {typeof count === 'number' && selectedFolder === 'all'
                  ? ` ${count.toLocaleString('en-US')}`
                  : ''}
              </button>
            )
          })}

          {selectedFolderName ? (
            <div className="media-library__active-folder-badge">
              <span>تصفية بالمجلد: <strong>{selectedFolderName}</strong></span>
              <button
                type="button"
                className="media-library__active-folder-clear"
                onClick={() => setSelectedFolder('all')}
                title="عرض جميع الوسائط"
              >
                <X size={13} />
              </button>
            </div>
          ) : null}
        </div>

        {error ? <p className="media-library__note">{error}</p> : null}
      </div>

      {/* Media Grid / Table Views */}
      {docs.length > 0 ? (
        viewMode === 'table' ? (
          <div className="media-library__table-wrap">
            <table className="media-table">
              <thead>
                <tr>
                  <th className="media-table__th-checkbox">
                    <button
                      type="button"
                      className="media-table__btn-select-all"
                      aria-label="تحديد الكل في هذه الصفحة"
                      onClick={selectedIds.size === docs.length ? clearSelection : selectAllInPage}
                    >
                      {selectedIds.size > 0 && selectedIds.size === docs.length ? (
                        <CheckSquare size={16} />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                  </th>
                  <th className="media-table__th-preview">المعاينة</th>
                  <th className="media-table__th-name">اسم الملف والوصف</th>
                  <th className="media-table__th-folder">المجلد</th>
                  <th className="media-table__th-type">النوع</th>
                  <th className="media-table__th-size">الحجم</th>
                  <th className="media-table__th-date">تاريخ الرفع</th>
                  <th className="media-table__th-actions">إجراءات سريعة</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => {
                  const label = mediaLabel(doc)
                  const thumb = isImageMime(doc.mimeType) ? mediaThumbUrl(doc) : ''
                  const badge = kindBadgeLabel(doc.mimeType) || 'ملف'
                  const isSelected = selectedIds.has(String(doc.id))
                  const folderName = getFolderBadgeName(doc.folder)
                  const folderId = extractDocFolderId(doc.folder)

                  return (
                    <tr
                      key={String(doc.id)}
                      className={`media-table__row${isSelected ? ' media-table__row--selected' : ''}`}
                      onClick={() => {
                        if (isSelectMode || selectedIds.size > 0) {
                          toggleSelectDoc(doc.id)
                        }
                      }}
                    >
                      <td className="media-table__td-checkbox" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`media-table__checkbox${
                            isSelected ? ' media-table__checkbox--checked' : ''
                          }`}
                          onClick={() => toggleSelectDoc(doc.id)}
                          aria-label={`تحديد ${label}`}
                        >
                          {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                        </button>
                      </td>

                      <td className="media-table__td-preview">
                        <div
                          className="media-table__thumb-box"
                          onClick={() => setInspectingDoc(doc)}
                          title="معاينة سريعة"
                        >
                          {thumb ? (
                            <img src={thumb} alt="" loading="lazy" />
                          ) : (
                            <FileGlyph mimeType={doc.mimeType} />
                          )}
                        </div>
                      </td>

                      <td className="media-table__td-name">
                        <button
                          type="button"
                          className="media-table__doc-link"
                          onClick={() => {
                            if (mode === 'library' && summary.isActive && docUrl) {
                              window.open(docUrl(doc), '_blank')
                              return
                            }
                            onPick(doc)
                          }}
                        >
                          <span className="media-table__filename">{label}</span>
                          {doc.filename && doc.alt && doc.filename !== doc.alt ? (
                            <span className="media-table__subname">{doc.filename}</span>
                          ) : null}
                        </button>
                      </td>

                      <td className="media-table__td-folder">
                        {folderName ? (
                          <button
                            type="button"
                            className="media-table__folder-badge"
                            title={`تصفية بمجلد ${folderName}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              if (folderId) setSelectedFolder(folderId)
                            }}
                          >
                            <Folder size={12} />
                            <span>{folderName}</span>
                          </button>
                        ) : (
                          <span className="media-table__folder-badge media-table__folder-badge--none">
                            بدون مجلد
                          </span>
                        )}
                      </td>

                      <td className="media-table__td-type">
                        <span className={`media-table__type-pill media-table__type-pill--${mediaKind(doc.mimeType)}`}>
                          {badge}
                        </span>
                      </td>

                      <td className="media-table__td-size">
                        {typeof doc.filesize === 'number' && doc.filesize > 0
                          ? formatBytes(doc.filesize)
                          : '—'}
                      </td>

                      <td className="media-table__td-date">
                        {formatArabicDate(doc.createdAt)}
                      </td>

                      <td className="media-table__td-actions" onClick={(e) => e.stopPropagation()}>
                        <div className="media-table__action-btns">
                          <button
                            type="button"
                            className="media-table__btn-action"
                            title="معاينة سريعة"
                            onClick={() => setInspectingDoc(doc)}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            type="button"
                            className="media-table__btn-action"
                            title="نسخ الرابط المباشر"
                            onClick={() => handleCopyDocUrl(doc)}
                          >
                            <Copy size={15} />
                          </button>

                          <button
                            type="button"
                            className="media-table__btn-action"
                            title={mode === 'picker' ? 'اختيار هذا الملف' : 'فتح صفحة التعديل'}
                            onClick={() => {
                              if (mode === 'library' && docUrl) {
                                window.open(docUrl(doc), '_blank')
                                return
                              }
                              onPick(doc)
                            }}
                          >
                            <ExternalLink size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : viewMode === 'compact' ? (
          <div className="media-library__grid media-library__grid--compact">
            {docs.map((doc) => {
              const label = mediaLabel(doc)
              const thumb = isImageMime(doc.mimeType) ? mediaThumbUrl(doc) : ''
              const badge = kindBadgeLabel(doc.mimeType)
              const isSelected = selectedIds.has(String(doc.id))
              const folderName = getFolderBadgeName(doc.folder)

              return (
                <div
                  key={String(doc.id)}
                  className={`media-library__tile-wrapper${
                    isSelected ? ' media-library__tile-wrapper--selected' : ''
                  }`}
                >
                  <button
                    type="button"
                    className={`media-library__tile${isSelected ? ' media-library__tile--selected' : ''}`}
                    aria-label={label}
                    onClick={() => {
                      if (isSelectMode || selectedIds.size > 0) {
                        toggleSelectDoc(doc.id)
                        return
                      }
                      if (mode === 'library' && summary.isActive && docUrl) {
                        window.open(docUrl(doc), '_blank')
                        return
                      }
                      onPick(doc)
                    }}
                  >
                    {thumb ? (
                      <img src={thumb} alt="" loading="lazy" />
                    ) : (
                      <span className="media-library__file">
                        <FileGlyph mimeType={doc.mimeType} />
                        <span className="media-library__filename">{label}</span>
                      </span>
                    )}

                    {badge ? <span className="media-library__tile-badge">{badge}</span> : null}

                    {folderName ? (
                      <span className="media-library__tile-folder-pill" title={`مجلد: ${folderName}`}>
                        <Folder size={11} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 3 }} />
                        {folderName}
                      </span>
                    ) : null}
                  </button>

                  {/* Quick Checkbox Button */}
                  <button
                    type="button"
                    className={`media-library__checkbox${
                      isSelected ? ' media-library__checkbox--checked' : ''
                    }${isSelectMode ? ' media-library__checkbox--visible' : ''}`}
                    aria-label={isSelected ? `إلغاء تحديد ${label}` : `تحديد ${label}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleSelectDoc(doc.id)
                      if (!isSelectMode && !isSelected) setIsSelectMode(true)
                    }}
                  >
                    {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="media-library__grid media-library__grid--cards">
            {docs.map((doc) => {
              const label = mediaLabel(doc)
              const thumb = isImageMime(doc.mimeType) ? mediaThumbUrl(doc) : ''
              const badge = kindBadgeLabel(doc.mimeType)
              const isSelected = selectedIds.has(String(doc.id))
              const folderName = getFolderBadgeName(doc.folder)
              const folderId = extractDocFolderId(doc.folder)

              return (
                <div
                  key={String(doc.id)}
                  className={`media-card${isSelected ? ' media-card--selected' : ''}`}
                >
                  <div
                    className="media-card__preview"
                    onClick={() => {
                      if (isSelectMode || selectedIds.size > 0) {
                        toggleSelectDoc(doc.id)
                        return
                      }
                      if (mode === 'library' && summary.isActive && docUrl) {
                        window.open(docUrl(doc), '_blank')
                        return
                      }
                      onPick(doc)
                    }}
                  >
                    {thumb ? (
                      <img src={thumb} alt="" loading="lazy" />
                    ) : (
                      <div className="media-card__glyph">
                        <FileGlyph mimeType={doc.mimeType} />
                      </div>
                    )}

                    {badge ? (
                      <span className="media-card__kind-badge">{badge}</span>
                    ) : null}

                    {/* Quick Preview Button */}
                    <button
                      type="button"
                      className="media-card__btn-quick-preview"
                      title="معاينة سريعة"
                      aria-label={`معاينة سريعة لـ ${label}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setInspectingDoc(doc)
                      }}
                    >
                      <Eye size={15} />
                    </button>

                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      className={`media-library__checkbox${
                        isSelected ? ' media-library__checkbox--checked' : ''
                      }${isSelectMode ? ' media-library__checkbox--visible' : ''}`}
                      aria-label={isSelected ? `إلغاء تحديد ${label}` : `تحديد ${label}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleSelectDoc(doc.id)
                        if (!isSelectMode && !isSelected) setIsSelectMode(true)
                      }}
                    >
                      {isSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                    </button>
                  </div>

                  <div className="media-card__footer">
                    <div className="media-card__header-line">
                      <p className="media-card__title" title={label}>
                        {label}
                      </p>
                    </div>

                    <div className="media-card__meta-line">
                      {folderName ? (
                        <button
                          type="button"
                          className="media-card__folder-tag"
                          title={`تصفية بمجلد: ${folderName}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (folderId) setSelectedFolder(folderId)
                          }}
                        >
                          <Folder size={11} aria-hidden />
                          <span>{folderName}</span>
                        </button>
                      ) : (
                        <span className="media-card__folder-tag media-card__folder-tag--none">
                          بدون مجلد
                        </span>
                      )}

                      {typeof doc.filesize === 'number' && doc.filesize > 0 ? (
                        <span className="media-card__filesize">{formatBytes(doc.filesize)}</span>
                      ) : null}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : null}

      {!loading && docs.length === 0 ? (
        <p className="media-library__status">
          {selectedFolderName
            ? `لا توجد ملفات داخل مجلد "${selectedFolderName}"`
            : emptyLabel(filter)}
        </p>
      ) : null}

      {loading ? (
        <p className="media-library__status">{page > 1 ? 'المزيد…' : 'جارٍ التحميل…'}</p>
      ) : null}

      <div ref={sentinelRef} />

      {/* Sticky Bulk Action Bar */}
      {selectedIds.size > 0 ? (
        <div className="media-bulk-bar" role="toolbar" aria-label="شريط الإجراءات الجماعية">
          <div className="media-bulk-bar__info">
            <span className="media-bulk-bar__badge">{selectedIds.size}</span>
            <span className="media-bulk-bar__text">
              تم تحديد <strong>{selectedIds.size}</strong> ملف
              {selectedTotalBytes > 0 ? (
                <span className="media-bulk-bar__size"> ({formatBytes(selectedTotalBytes)})</span>
              ) : null}
            </span>

            <button
              type="button"
              className="media-bulk-bar__btn-text"
              onClick={selectedIds.size === docs.length ? clearSelection : selectAllInPage}
            >
              {selectedIds.size === docs.length ? 'إلغاء تحديد الكل' : 'تحديد كل الصفحة'}
            </button>
          </div>

          <div className="media-bulk-bar__actions">
            <button
              type="button"
              className="media-bulk-bar__btn media-bulk-bar__btn--move"
              disabled={bulkActionLoading}
              onClick={() => {
                setTargetMoveFolder('none')
                setMoveFolderModalOpen(true)
              }}
            >
              <Folder size={16} />
              <span>نقل لمجلد…</span>
            </button>

            <button
              type="button"
              className="media-bulk-bar__btn media-bulk-bar__btn--delete"
              disabled={bulkActionLoading}
              onClick={handleBulkDelete}
            >
              <Trash2 size={16} />
              <span>حذف المحدد ({selectedIds.size})</span>
            </button>

            <button
              type="button"
              className="media-bulk-bar__btn-close"
              aria-label="إلغاء التحديد"
              onClick={clearSelection}
              title="إغلاق التحديد"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Create Folder Modal */}
      {createFolderModalOpen && (
        <div className="media-modal-backdrop" onClick={() => setCreateFolderModalOpen(false)}>
          <div className="media-modal" onClick={(e) => e.stopPropagation()}>
            <div className="media-modal__header">
              <div className="media-modal__title-wrap">
                <FolderPlus size={20} color="var(--theme-brand-600)" />
                <h3>إنشاء مجلد وسائط جديد</h3>
              </div>
              <button
                type="button"
                className="media-modal__close"
                onClick={() => setCreateFolderModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateFolder}>
              <div className="media-modal__body">
                <label className="media-modal__label" htmlFor="new-folder-input">
                  اسم المجلد
                </label>
                <input
                  id="new-folder-input"
                  type="text"
                  className="media-modal__input"
                  placeholder="مثال: 2019، فعاليات، تصاميم..."
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="media-modal__footer">
                <button
                  type="submit"
                  className="media-modal__btn-primary"
                  disabled={creatingFolder || !newFolderName.trim()}
                >
                  {creatingFolder ? 'جارٍ الإنشاء…' : 'إنشاء المجلد'}
                </button>
                <button
                  type="button"
                  className="media-modal__btn-secondary"
                  onClick={() => setCreateFolderModalOpen(false)}
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move to Folder Modal */}
      {moveFolderModalOpen && (
        <div className="media-modal-backdrop" onClick={() => setMoveFolderModalOpen(false)}>
          <div className="media-modal" onClick={(e) => e.stopPropagation()}>
            <div className="media-modal__header">
              <div className="media-modal__title-wrap">
                <Folder size={20} color="var(--theme-brand-600)" />
                <h3>نقل {selectedIds.size} ملف إلى مجلد</h3>
              </div>
              <button
                type="button"
                className="media-modal__close"
                onClick={() => setMoveFolderModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="media-modal__body">
              <p className="media-modal__description">
                اختر المجلد الذي ترغب في نقل الملفات المحددة إليه:
              </p>
              <div className="media-modal__folders-list">
                <label className="media-modal__folder-option">
                  <input
                    type="radio"
                    name="targetFolder"
                    value="none"
                    checked={targetMoveFolder === 'none'}
                    onChange={() => setTargetMoveFolder('none')}
                  />
                  <span>بدون مجلد (المستوى الرئيسي)</span>
                </label>
                {folders.map((f) => (
                  <label key={f.id} className="media-modal__folder-option">
                    <input
                      type="radio"
                      name="targetFolder"
                      value={f.id}
                      checked={targetMoveFolder === f.id}
                      onChange={() => setTargetMoveFolder(f.id)}
                    />
                    <FolderOpen size={16} />
                    <span>{f.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="media-modal__footer">
              <button
                type="button"
                className="media-modal__btn-primary"
                disabled={bulkActionLoading}
                onClick={() => handleBulkMove(targetMoveFolder)}
              >
                {bulkActionLoading ? 'جارٍ النقل…' : 'تطبيق النقل'}
              </button>
              <button
                type="button"
                className="media-modal__btn-secondary"
                onClick={() => setMoveFolderModalOpen(false)}
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Inspector Modal */}
      {inspectingDoc && (
        <div className="media-modal-backdrop" onClick={() => setInspectingDoc(null)}>
          <div className="media-inspector-modal" onClick={(e) => e.stopPropagation()}>
            <div className="media-inspector-modal__header">
              <div className="media-inspector-modal__title-wrap">
                <Eye size={18} color="var(--theme-brand-600)" />
                <h3>معاينة الوسائط السريعة</h3>
              </div>
              <button
                type="button"
                className="media-modal__close"
                onClick={() => setInspectingDoc(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="media-inspector-modal__body">
              <div className="media-inspector-modal__media-container">
                {isImageMime(inspectingDoc.mimeType) ? (
                  <img
                    src={mediaOriginalUrl(inspectingDoc) || inspectingDoc.url || ''}
                    alt={inspectingDoc.alt || ''}
                    className="media-inspector-modal__preview-img"
                    loading="eager"
                  />
                ) : mediaKind(inspectingDoc.mimeType) === 'video' ? (
                  <video
                    src={mediaOriginalUrl(inspectingDoc) || inspectingDoc.url || ''}
                    controls
                    playsInline
                    className="media-inspector-modal__preview-video"
                  />
                ) : mediaKind(inspectingDoc.mimeType) === 'audio' ? (
                  <audio
                    src={mediaOriginalUrl(inspectingDoc) || inspectingDoc.url || ''}
                    controls
                    className="media-inspector-modal__preview-audio"
                  />
                ) : (
                  <div className="media-inspector-modal__file-fallback">
                    <FileGlyph mimeType={inspectingDoc.mimeType} />
                    <p>{mediaLabel(inspectingDoc)}</p>
                  </div>
                )}
              </div>

              <div className="media-inspector-modal__details">
                <h4 className="media-inspector-modal__doc-name">
                  {mediaLabel(inspectingDoc)}
                </h4>

                <div className="media-inspector-modal__info-grid">
                  <div className="media-inspector-modal__info-item">
                    <span className="media-inspector-modal__info-label">المجلد</span>
                    <span className="media-inspector-modal__info-value">
                      {getFolderBadgeName(inspectingDoc.folder) ? (
                        <span className="media-card__folder-tag">
                          <Folder size={12} />
                          <strong>{getFolderBadgeName(inspectingDoc.folder)}</strong>
                        </span>
                      ) : (
                        <span className="media-card__folder-tag media-card__folder-tag--none">
                          بدون مجلد
                        </span>
                      )}
                    </span>
                  </div>

                  {typeof inspectingDoc.width === 'number' &&
                  typeof inspectingDoc.height === 'number' &&
                  inspectingDoc.width > 0 ? (
                    <div className="media-inspector-modal__info-item">
                      <span className="media-inspector-modal__info-label">الأبعاد والدقة</span>
                      <span className="media-inspector-modal__info-value">
                        {inspectingDoc.width} × {inspectingDoc.height} بكسل
                        {inspectingDoc.width >= 3840
                          ? ' • 4K UHD'
                          : inspectingDoc.width >= 2560
                            ? ' • 2K QHD'
                            : inspectingDoc.width >= 1920
                              ? ' • Full HD 1080p'
                              : inspectingDoc.width >= 1280
                                ? ' • HD 720p'
                                : ''}
                      </span>
                    </div>
                  ) : null}

                  <div className="media-inspector-modal__info-item">
                    <span className="media-inspector-modal__info-label">الحجم</span>
                    <span className="media-inspector-modal__info-value">
                      {typeof inspectingDoc.filesize === 'number'
                        ? formatBytes(inspectingDoc.filesize)
                        : '—'}
                    </span>
                  </div>

                  <div className="media-inspector-modal__info-item">
                    <span className="media-inspector-modal__info-label">النوع</span>
                    <span className="media-inspector-modal__info-value">
                      {inspectingDoc.mimeType || '—'}
                    </span>
                  </div>

                  <div className="media-inspector-modal__info-item">
                    <span className="media-inspector-modal__info-label">تاريخ الرفع</span>
                    <span className="media-inspector-modal__info-value">
                      {formatArabicDate(inspectingDoc.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Direct Link Box & Full Resolution Link */}
                {inspectingDoc.url || inspectingDoc.filename ? (
                  <div className="media-inspector-modal__link-box">
                    <input
                      type="text"
                      readOnly
                      value={mediaOriginalUrl(inspectingDoc) || inspectingDoc.url || ''}
                      className="media-inspector-modal__link-input"
                    />
                    <button
                      type="button"
                      className="media-inspector-modal__btn-copy"
                      onClick={() => handleCopyDocUrl(inspectingDoc)}
                    >
                      {copiedLink ? <Check size={14} color="var(--theme-success-500)" /> : <Copy size={14} />}
                      <span>{copiedLink ? 'تم النسخ ✓' : 'نسخ الرابط'}</span>
                    </button>
                    <a
                      href={mediaOriginalUrl(inspectingDoc) || inspectingDoc.url || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="media-inspector-modal__btn-ext"
                      title="فتح الملف بالدقة الأصلية الكاملة في نافذة جديدة"
                    >
                      <ExternalLink size={14} />
                      <span>عرض بالأصل</span>
                    </a>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="media-inspector-modal__footer">
              <button
                type="button"
                className="media-modal__btn-primary"
                onClick={() => {
                  onPick(inspectingDoc)
                  setInspectingDoc(null)
                }}
              >
                {mode === 'picker' ? 'اختيار هذا الملف' : 'فتح صفحة التعديل'}
              </button>
              <button
                type="button"
                className="media-modal__btn-secondary"
                onClick={() => setInspectingDoc(null)}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
