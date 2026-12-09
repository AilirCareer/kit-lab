'use client'

import { CloudUpload, ExternalLink, File, FileText, Film, FolderOpen, Music } from 'lucide-react'
import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { UploadFieldClientComponent } from 'payload'
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { getMediaUrl } from '@/core/storage/getMediaUrl'
import { formatBytes } from '@/core/storage/r2DirectUpload'
import { MediaGrid } from './MediaGrid'
import {
  acceptForFilter,
  isImageMime,
  isMediaFilter,
  mediaKind,
  mediaLabel,
  mediaThumbUrl,
  type MediaDoc,
  type MediaFilter,
} from './media'
import { UploadProgressPanel } from './UploadProgressPanel'
import { useMediaUploadQueue } from './useMediaUploadQueue'

const chooseLabel = (filter: MediaFilter): string => {
  if (filter === 'pdf') return 'اختيار ملف PDF من المكتبة'
  if (filter === 'video') return 'اختيار فيديو من المكتبة'
  if (filter === 'audio') return 'اختيار ملف صوتي من المكتبة'
  return 'اختيار صورة من المكتبة'
}

const uploadDirectLabel = (filter: MediaFilter): string => {
  if (filter === 'pdf') return 'رفع ملف PDF مباشر'
  if (filter === 'video') return 'رفع فيديو مباشر إلى السحابة'
  if (filter === 'audio') return 'رفع ملف صوتي مباشر'
  return 'رفع صورة من جهازك'
}

const PreviewIcon = ({ mimeType }: { mimeType?: string | null }) => {
  const kind = mediaKind(mimeType)
  if (kind === 'video') return <Film size={22} aria-hidden />
  if (kind === 'audio') return <Music size={22} aria-hidden />
  if (kind === 'pdf') return <FileText size={22} aria-hidden />
  return <File size={22} aria-hidden />
}

const mediaIdFrom = (value: unknown): string | null => {
  if (typeof value === 'number' || (typeof value === 'string' && value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value && value.id != null) return String(value.id)
  return null
}

const MediaPickerField: UploadFieldClientComponent = ({ field, path, readOnly }) => {
  const { setValue, showError, value } = useField<unknown>({ path })
  const initialFilter = isMediaFilter(field.admin?.custom?.pickerFilter)
    ? field.admin.custom.pickerFilter
    : 'image'
  const [open, setOpen] = useState(false)
  const [doc, setDoc] = useState<MediaDoc | null>(null)
  const [loadingDoc, setLoadingDoc] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const directFileInputRef = useRef<HTMLInputElement>(null)
  const selectedId = mediaIdFrom(value)

  const {
    queue,
    summary,
    enqueueFiles,
    cancelItem,
    retryItem,
    removeItem,
    clearCompleted,
    clearAll,
  } = useMediaUploadQueue({
    maxConcurrent: 1,
    onFileSuccess: (uploadedDoc) => {
      setValue(uploadedDoc.id)
      setDoc(uploadedDoc)
    },
  })

  useEffect(() => {
    if (!selectedId) {
      setDoc(null)
      return
    }

    if (value && typeof value === 'object' && ('url' in value || 'filename' in value)) {
      setDoc(value as MediaDoc)
      return
    }

    const controller = new AbortController()
    setLoadingDoc(true)
    fetch(`/api/media/${selectedId}?depth=0`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response): Promise<MediaDoc | null> =>
        response.ok ? (response.json() as Promise<MediaDoc>) : Promise.resolve(null),
      )
      .then((data) => {
        setDoc(data)
        setLoadingDoc(false)
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
        setDoc(null)
        setLoadingDoc(false)
      })

    return () => controller.abort()
  }, [selectedId, value])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const isImage = isImageMime(doc?.mimeType)
  const label = doc ? mediaLabel(doc) : ''
  const kind = mediaKind(doc?.mimeType)
  const rawMediaUrl =
    doc?.url || (doc?.filename ? `/api/media/file/${doc.filename}` : '')
  const resolvedMediaUrl = getMediaUrl(rawMediaUrl)

  // Ensure the full original resolution image is displayed in admin previews, preserving complete quality
  const originalImageUrl = isImage
    ? (resolvedMediaUrl || (doc?.url ? getMediaUrl(doc.url) : ''))
    : ''
  const displayImageSrc = originalImageUrl || (isImage ? mediaThumbUrl(doc) : '')

  return (
    <div className="field-type upload media-picker-field">
      <FieldLabel label={field.label} path={path} required={field.required} />
      <FieldError path={path} showError={showError} />

      {loadingDoc ? <p className="media-library__status">جارٍ التحميل…</p> : null}

      {/* Inline Upload Progress Panel when uploading directly from the field */}
      {queue.length > 0 ? (
        <UploadProgressPanel
          queue={queue}
          summary={summary}
          onCancelItem={cancelItem}
          onRetryItem={retryItem}
          onRemoveItem={removeItem}
          onClearCompleted={clearCompleted}
          onClearAll={clearAll}
          onSelectDoc={(picked) => {
            setValue(picked.id)
            setDoc(picked)
          }}
        />
      ) : null}

      {!loadingDoc && doc ? (
        <div className="media-picker-field__selected">
          {displayImageSrc ? (
            <div className="media-picker-field__preview-container">
              <img
                className="media-picker-field__preview"
                src={displayImageSrc}
                alt={doc.alt || ''}
                loading="eager"
              />
              <div className="media-picker-field__preview-overlay">
                <a
                  href={displayImageSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="media-picker-field__quality-badge"
                  title="عرض الغلاف بالدقة الأصلية الكاملة في نافذة جديدة"
                >
                  <ExternalLink size={12} aria-hidden />
                  <span>
                    {doc.width && doc.height
                      ? `${doc.width} × ${doc.height} بكسل (الدقة الكاملة)`
                      : 'الدقة الأصلية الكاملة'}
                  </span>
                </a>
              </div>
            </div>
          ) : kind === 'video' && resolvedMediaUrl ? (
            <video
              className="media-picker-field__video-preview"
              src={resolvedMediaUrl}
              controls
              preload="metadata"
            />
          ) : kind === 'audio' && resolvedMediaUrl ? (
            <audio
              className="media-picker-field__audio-preview"
              src={resolvedMediaUrl}
              controls
              preload="metadata"
            />
          ) : (
            <div className="media-picker-field__file">
              <PreviewIcon mimeType={doc.mimeType} />
              <span>{label}</span>
            </div>
          )}

          <div className="media-picker-field__meta-row">
            <div className="media-picker-field__meta-info">
              {doc.filename ? <p className="media-picker-field__name">{doc.filename}</p> : null}
              {typeof doc.width === 'number' && typeof doc.height === 'number' && doc.width > 0 ? (
                <span className="media-picker-field__resolution-tag">
                  {doc.width} × {doc.height}
                  {doc.width >= 3840
                    ? ' • 4K UHD'
                    : doc.width >= 2560
                      ? ' • 2K QHD'
                      : doc.width >= 1920
                        ? ' • Full HD 1080p'
                        : doc.width >= 1280
                          ? ' • HD 720p'
                          : ''}
                </span>
              ) : null}
            </div>
            {typeof doc.filesize === 'number' && doc.filesize > 0 ? (
              <span className="media-picker-field__size">{formatBytes(doc.filesize)}</span>
            ) : null}
          </div>

          {readOnly ? null : (
            <div className="media-picker-field__actions">
              {displayImageSrc ? (
                <a
                  className="media-picker-field__action media-picker-field__action--view-original"
                  href={displayImageSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="فتح الصورة الأصلية بكامل دقتها في تبويب جديد"
                >
                  <ExternalLink size={15} aria-hidden />
                  <span>معاينة بالدقة الكاملة</span>
                </a>
              ) : null}
              <button
                className="media-picker-field__action media-picker-field__action--upload"
                type="button"
                disabled={summary.isActive}
                onClick={() => directFileInputRef.current?.click()}
              >
                <CloudUpload size={16} aria-hidden />
                <span>رفع ملف بديل</span>
              </button>
              <button
                className="media-picker-field__action"
                type="button"
                onClick={() => setOpen(true)}
              >
                <FolderOpen size={16} aria-hidden />
                <span>اختيار من المكتبة</span>
              </button>
              <button
                className="media-picker-field__action media-picker-field__action--danger"
                type="button"
                onClick={() => {
                  setValue(null)
                  clearAll()
                }}
              >
                <span>إزالة</span>
              </button>
            </div>
          )}
        </div>
      ) : null}

      {!loadingDoc && !doc && !readOnly ? (
        <div
          className={`media-picker-field__dropcard${
            isDragOver ? ' media-picker-field__dropcard--dragover' : ''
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
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              enqueueFiles([e.dataTransfer.files[0]!])
            }
          }}
        >
          <p className="media-picker-field__drop-hint">
            اسحب وأفلت الملف هنا للرفع السحابي المباشر، أو اختر إحدى الطريقتين:
          </p>
          <div className="media-picker-field__drop-buttons">
            <button
              className="media-picker-field__btn-direct"
              type="button"
              disabled={summary.isActive}
              onClick={() => directFileInputRef.current?.click()}
            >
              <CloudUpload size={18} aria-hidden />
              <span>{uploadDirectLabel(initialFilter)}</span>
            </button>
            <button
              className="media-picker-field__btn-library"
              type="button"
              onClick={() => setOpen(true)}
            >
              <FolderOpen size={18} aria-hidden />
              <span>{chooseLabel(initialFilter)}</span>
            </button>
          </div>
        </div>
      ) : null}

      <input
        ref={directFileInputRef}
        type="file"
        hidden
        accept={acceptForFilter(initialFilter)}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) {
            enqueueFiles([file])
            e.target.value = ''
          }
        }}
      />

      <FieldDescription description={field.admin?.description} path={path} />

      {open
        ? createPortal(
            <div
              className="media-library-modal"
              role="dialog"
              aria-modal="true"
              aria-label="اختيار ملف"
            >
              <MediaGrid
                header={
                  <button
                    className="media-library__close"
                    type="button"
                    onClick={() => setOpen(false)}
                  >
                    إغلاق ×
                  </button>
                }
                initialFilter={initialFilter}
                mode="picker"
                onPick={(picked) => {
                  setValue(picked.id)
                  setDoc(picked)
                  setOpen(false)
                }}
              />
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

export default MediaPickerField
