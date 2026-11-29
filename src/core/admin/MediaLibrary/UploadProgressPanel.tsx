'use client'

import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  ExternalLink,
  File,
  FileText,
  Film,
  Folder,
  Image as ImageIcon,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import React, { useState } from 'react'
import { formatBytes, formatEtaArabic, formatSpeed } from '@/core/storage/r2DirectUpload'
import { mediaKind, type MediaDoc } from './media'
import type { BatchUploadSummary, QueueFileItem } from './useMediaUploadQueue'

interface UploadDropzoneBannerProps {
  accept?: string
  disabled?: boolean
  isActiveUpload?: boolean
  compact?: boolean
  title?: string
  subtitle?: string
  buttonLabel?: string
  currentFolderName?: string
  onFilesSelected: (files: FileList | File[]) => void
  onDataTransferDrop?: (dataTransfer: DataTransfer) => void
  extraAction?: React.ReactNode
  disableDropTarget?: boolean
}

export const UploadDropzoneBanner: React.FC<UploadDropzoneBannerProps> = ({
  accept,
  disabled = false,
  compact = false,
  title = 'اسحب وأفلت الفيديوهات أو الملفات هنا للرفع المباشر',
  subtitle = 'يدعم الرفع المتعدد والأحجام الكبيرة مباشرة إلى سحابة R2 (فيديو حتى 10 GB، صوتيات، صور، PDF)',
  buttonLabel = 'اختيار ملفات للرفع',
  currentFolderName,
  onFilesSelected,
  onDataTransferDrop,
  extraAction,
  disableDropTarget = false,
}) => {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  return (
    <div
      className={`upload-dropzone-banner${compact ? ' upload-dropzone-banner--compact' : ''}${
        !disableDropTarget && isDragOver ? ' upload-dropzone-banner--dragover' : ''
      }`}
      onDragOver={
        disableDropTarget
          ? undefined
          : (e) => {
              e.preventDefault()
              if (!disabled && !isDragOver) setIsDragOver(true)
            }
      }
      onDragLeave={
        disableDropTarget
          ? undefined
          : (e) => {
              e.preventDefault()
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setIsDragOver(false)
              }
            }
      }
      onDrop={
        disableDropTarget
          ? undefined
          : (e) => {
              e.preventDefault()
              setIsDragOver(false)
              if (disabled) return
              if (onDataTransferDrop) {
                onDataTransferDrop(e.dataTransfer)
              } else if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                onFilesSelected(e.dataTransfer.files)
              }
            }
      }
    >
      <div className="upload-dropzone-banner__info">
        <div className="upload-dropzone-banner__icon" aria-hidden>
          <CloudUpload size={compact ? 22 : 26} />
        </div>
        <div className="upload-dropzone-banner__text">
          <p className="upload-dropzone-banner__title">{title}</p>
          <p className="upload-dropzone-banner__subtitle">
            {subtitle}
            {currentFolderName ? (
              <span className="upload-dropzone-banner__folder-tag">
                <Folder size={12} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                المجلد المستهدف: <strong>{currentFolderName}</strong>
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="upload-dropzone-banner__actions">
        <button
          type="button"
          className="upload-dropzone-banner__btn-primary"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <CloudUpload size={17} aria-hidden />
          <span>{buttonLabel}</span>
        </button>
        {extraAction}
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files)
              e.target.value = ''
            }
          }}
        />
      </div>
    </div>
  )
}

const FileTypeIcon = ({ mimeType }: { mimeType?: string }) => {
  const kind = mediaKind(mimeType)
  if (kind === 'video') return <Film size={18} aria-hidden />
  if (kind === 'audio') return <Music size={18} aria-hidden />
  if (kind === 'pdf') return <FileText size={18} aria-hidden />
  if (kind === 'image') return <ImageIcon size={18} aria-hidden />
  return <File size={18} aria-hidden />
}

const getFileExt = (filename: string): string => {
  const parts = filename.split('.')
  if (parts.length < 2) return 'FILE'
  return (parts.pop() || 'FILE').toUpperCase().slice(0, 5)
}

interface UploadProgressPanelProps {
  queue: QueueFileItem[]
  summary: BatchUploadSummary
  onCancelItem: (id: string) => void
  onRetryItem: (id: string) => void
  onRemoveItem: (id: string) => void
  onClearCompleted: () => void
  onClearAll: () => void
  onPauseItem?: (id: string) => void
  onResumeItem?: (id: string) => void
  onSelectDoc?: (doc: MediaDoc) => void
  docUrl?: (doc: MediaDoc) => string
  selectDocLabel?: string
  onForceReupload?: (id: string) => void
}

export const UploadProgressPanel: React.FC<UploadProgressPanelProps> = ({
  queue,
  summary,
  onCancelItem,
  onRetryItem,
  onRemoveItem,
  onClearCompleted,
  onClearAll,
  onPauseItem,
  onResumeItem,
  onSelectDoc,
  docUrl,
  selectDocLabel = 'اختيار الملف',
  onForceReupload,
}) => {
  const [collapsed, setCollapsed] = useState(false)

  if (queue.length === 0) return null

  const getHeaderStatusTitle = () => {
    if (summary.isPrechecking) {
      return `جارٍ فحص الملفات المكررة في السحابة (${summary.totalFiles} ملف)…`
    }
    if (summary.skippedDuplicatesCount > 0 && summary.newUploadsCount === 0 && summary.isAllDone) {
      return `جميع الملفات (${summary.skippedDuplicatesCount}) موجودة مسبقاً في الوسائط — تم تخطيها ✓`
    }
    if (summary.isActive) {
      if (summary.skippedDuplicatesCount > 0) {
        return `جارٍ الرفع (${summary.completedFiles} مكتمل • تم تخطي ${summary.skippedDuplicatesCount} مكرر تلقائياً)`
      }
      return `جارٍ رفع الملفات (${summary.completedFiles} من ${summary.totalFiles} مكتمل)`
    }
    if (summary.pausedFiles > 0) {
      return `عملية الرفع متوقفة مؤقتاً (${summary.pausedFiles} متوقف • ${summary.completedFiles} مكتمل)`
    }
    if (summary.errorFiles > 0) {
      return `انتهت عملية الرفع (${summary.completedFiles} مكتمل • ${summary.errorFiles} تعذّر رفعه)`
    }
    return `اكتمل رفع جميع الملفات بنجاح (${summary.completedFiles})`
  }

  const getItemStatusText = (item: QueueFileItem): string => {
    if (item.status === 'prechecking') {
      return 'فحص التكرار السحابي…'
    }
    if (item.status === 'completed' && item.isDuplicate) {
      return 'موجود مسبقاً في الوسائط (تم التخطي)'
    }
    if (item.status === 'paused') {
      return 'متوقف مؤقتاً'
    }
    if (item.status === 'uploading' && item.isResumed) {
      return item.totalChunks > 1
        ? `استئناف الرفع — الجزء ${item.currentChunk} من ${item.totalChunks}`
        : 'جارٍ استئناف الرفع…'
    }
    switch (item.status) {
      case 'pending':
        return 'في الانتظار…'
      case 'initiating':
        return 'تجهيز الرفع السحابي…'
      case 'uploading':
        return item.totalChunks > 1
          ? `جارٍ الرفع — الجزء ${item.currentChunk} من ${item.totalChunks}`
          : 'جارٍ الرفع المباشر…'
      case 'completing':
        return 'تجميع وحفظ في قاعدة البيانات…'
      case 'completed':
        return 'اكتمل الرفع بنجاح'
      case 'error':
        return 'تعذّر الرفع (انقطاع الاتصال)'
      case 'aborted':
        return 'تم إلغاء الرفع'
      default:
        return ''
    }
  }

  return (
    <section className="upload-studio" aria-label="لوحة متابعة رفع الملفات">
      {/* 1. Master Batch Progress Bar & Summary Telemetry */}
      <div className="upload-studio__master">
        <div className="upload-studio__master-top">
          <div className="upload-studio__master-title-wrap">
            <span
              className={`upload-studio__status-dot ${
                summary.isActive
                  ? 'upload-studio__status-dot--active'
                  : summary.errorFiles > 0
                    ? 'upload-studio__status-dot--error'
                    : 'upload-studio__status-dot--done'
              }`}
            />
            <h3 className="upload-studio__master-title">{getHeaderStatusTitle()}</h3>
          </div>

          <div className="upload-studio__master-controls">
            <span className="upload-studio__master-percent">{summary.overallProgress}%</span>

            {summary.completedFiles > 0 && summary.isActive ? (
              <button
                type="button"
                className="upload-studio__btn-text"
                onClick={onClearCompleted}
              >
                إخفاء المكتمل
              </button>
            ) : null}

            <button
              type="button"
              className="upload-studio__btn-icon"
              aria-label={collapsed ? 'عرض تفاصيل الملفات' : 'طي تفاصيل الملفات'}
              onClick={() => setCollapsed((c) => !c)}
            >
              {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </button>

            {summary.isAllDone ? (
              <button
                type="button"
                className="upload-studio__btn-icon"
                aria-label="إغلاق لوحة الرفع"
                onClick={onClearAll}
              >
                <X size={18} />
              </button>
            ) : null}
          </div>
        </div>

        {/* Master Visual Progress Bar */}
        <div
          className="upload-studio__master-track"
          role="progressbar"
          aria-valuenow={summary.overallProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`upload-studio__master-fill${
              summary.isActive ? ' upload-studio__master-fill--active' : ''
            }${
              !summary.isActive && summary.errorFiles === 0
                ? ' upload-studio__master-fill--done'
                : ''
            }`}
            style={{ width: `${summary.overallProgress}%` }}
          />
        </div>

        {summary.skippedDuplicatesCount > 0 ? (
          <div className="upload-studio__duplicate-notice">
            <CheckCircle2 size={16} />
            <span>
              تم التعرّف تلقائياً على <strong>{summary.skippedDuplicatesCount}</strong> ملف موجود مسبقاً وتخطي إعادة رفعه لتوفير الوقت وسعة التخزين.
              {summary.newUploadsCount > 0
                ? ` جارٍ رفع ${summary.newUploadsCount} ملف جديد فقط.`
                : ' جميع الملفات المحددة متوفرة مسبقاً في مكتبة الوسائط.'}
            </span>
          </div>
        ) : null}

        {/* 4 Telemetry Metrics: Uploaded | Remaining | Total Size | Speed & ETA */}
        <div className="upload-studio__telemetry-grid">
          <div className="upload-studio__metric upload-studio__metric--uploaded">
            <span className="upload-studio__metric-label">تم رفعه</span>
            <span className="upload-studio__metric-value">
              {formatBytes(summary.totalUploadedBytes)}
            </span>
          </div>

          <div className="upload-studio__metric upload-studio__metric--remaining">
            <span className="upload-studio__metric-label">المتبقي</span>
            <span className="upload-studio__metric-value">
              {formatBytes(summary.totalRemainingBytes)}
            </span>
          </div>

          <div className="upload-studio__metric">
            <span className="upload-studio__metric-label">الحجم الإجمالي</span>
            <span className="upload-studio__metric-value">
              {formatBytes(summary.totalBytes)}
            </span>
          </div>

          <div className="upload-studio__metric">
            <span className="upload-studio__metric-label">السرعة والوقت المتبقي</span>
            <span className="upload-studio__metric-value">
              {summary.isActive ? (
                <>
                  {formatSpeed(summary.combinedSpeedBps)} •{' '}
                  {formatEtaArabic(summary.overallEtaSeconds)}
                </>
              ) : summary.errorFiles > 0 ? (
                'توقف لبعض الملفات'
              ) : (
                'اكتمل بالكامل ✓'
              )}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Per-File Detailed Progress List */}
      {!collapsed && (
        <div className="upload-studio__list">
          {queue.map((item) => {
            const isItemActive =
              item.status === 'initiating' ||
              item.status === 'uploading' ||
              item.status === 'completing'

            return (
              <div
                key={item.id}
                className={`upload-studio__item upload-studio__item--${item.status}`}
              >
                <div className="upload-studio__item-header">
                  <div className="upload-studio__item-identity">
                    <span className="upload-studio__item-icon">
                      {isItemActive ? (
                        <Loader2 size={18} className="upload-studio__spin" />
                      ) : item.status === 'paused' ? (
                        <Pause size={18} color="var(--theme-warning-500)" />
                      ) : item.status === 'completed' ? (
                        <CheckCircle2 size={18} color="var(--theme-success-500)" />
                      ) : item.status === 'error' || item.status === 'aborted' ? (
                        <AlertCircle size={18} color="var(--theme-error-500)" />
                      ) : (
                        <FileTypeIcon mimeType={item.file.type} />
                      )}
                    </span>

                    <span className="upload-studio__item-name" title={item.file.name}>
                      {item.file.name}
                    </span>

                    <span className="upload-studio__item-ext">
                      {getFileExt(item.file.name)}
                    </span>

                    {item.isDirectR2 ? (
                      <span className="upload-studio__item-r2-badge">سحابة R2</span>
                    ) : null}

                    {item.isResumed ? (
                      <span
                        className="upload-studio__item-resumed-badge"
                        title="تم استرجاع الأجزاء المرفوعة مسبقاً بنجاح ومتابعة الرفع دون البدء من الصفر"
                      >
                        مُستأنف
                      </span>
                    ) : null}

                    {item.isDuplicate ? (
                      <span
                        className="upload-studio__item-duplicate-badge"
                        title="تم التعرف على هذا الملف مسبقاً وتخطي إعادة رفعه لتوفير الوقت وسعة التخزين"
                      >
                        نسخة موجودة مسبقاً
                      </span>
                    ) : null}
                  </div>

                  <div className="upload-studio__item-actions">
                    <span
                      className={`upload-studio__item-status upload-studio__item-status--${item.status}`}
                    >
                      {getItemStatusText(item)}
                    </span>

                    <span className="upload-studio__item-percent">{item.progress}%</span>

                    {isItemActive && onPauseItem ? (
                      <button
                        type="button"
                        className="upload-studio__btn-action upload-studio__btn-action--pause"
                        title="إيقاف مؤقت للرفع مع حفظ الأجزاء المرفوعة"
                        onClick={() => onPauseItem(item.id)}
                      >
                        <Pause size={13} />
                        <span>إيقاف مؤقت</span>
                      </button>
                    ) : null}

                    {item.status === 'paused' ? (
                      <>
                        {onResumeItem ? (
                          <button
                            type="button"
                            className="upload-studio__btn-action upload-studio__btn-action--resume"
                            title="استئناف الرفع من حيث توقف"
                            onClick={() => onResumeItem(item.id)}
                          >
                            <Play size={13} />
                            <span>استئناف</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="upload-studio__btn-action upload-studio__btn-action--cancel"
                          title="إلغاء نهائي لرفع هذا الملف"
                          onClick={() => onCancelItem(item.id)}
                        >
                          <X size={14} />
                          <span>إلغاء</span>
                        </button>
                      </>
                    ) : null}

                    {(isItemActive || item.status === 'pending') && item.status !== 'paused' ? (
                      <button
                        type="button"
                        className="upload-studio__btn-action upload-studio__btn-action--cancel"
                        title="إلغاء رفع هذا الملف"
                        onClick={() => onCancelItem(item.id)}
                      >
                        <X size={14} />
                        <span>إلغاء</span>
                      </button>
                    ) : null}

                    {item.status === 'error' || item.status === 'aborted' ? (
                      <>
                        <button
                          type="button"
                          className="upload-studio__btn-action upload-studio__btn-action--retry"
                          title="استئناف ومتابعة الرفع من آخر جزء محفوظ"
                          onClick={() => onRetryItem(item.id)}
                        >
                          <RotateCcw size={13} />
                          <span>استئناف الرفع</span>
                        </button>
                        <button
                          type="button"
                          className="upload-studio__btn-action upload-studio__btn-action--remove"
                          title="إزالة من القائمة"
                          onClick={() => onRemoveItem(item.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : null}

                    {item.status === 'completed' && item.doc ? (
                      <>
                        {item.isDuplicate && onForceReupload ? (
                          <button
                            type="button"
                            className="upload-studio__btn-action upload-studio__btn-action--force"
                            title="إعادة رفع هذا الملف كنسخة جديدة وتجاوز فحص التكرار"
                            onClick={() => onForceReupload(item.id)}
                          >
                            <CloudUpload size={13} aria-hidden />
                            <span>رفع كنسخة جديدة</span>
                          </button>
                        ) : null}

                        {docUrl ? (
                          <a
                            href={docUrl(item.doc)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="upload-studio__btn-action upload-studio__btn-action--select"
                            title="فتح تفاصيل الملف في علامة تبويب جديدة للاستمرار في الرفع دون انقطاع"
                          >
                            <span>{selectDocLabel}</span>
                            <ExternalLink size={13} aria-hidden />
                          </a>
                        ) : onSelectDoc ? (
                          <button
                            type="button"
                            className="upload-studio__btn-action upload-studio__btn-action--select"
                            onClick={() => onSelectDoc(item.doc!)}
                          >
                            <span>{selectDocLabel}</span>
                          </button>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Per-File Visual Progress Bar */}
                <div className="upload-studio__item-track">
                  <div
                    className={`upload-studio__item-fill upload-studio__item-fill--${item.status}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>

                {/* Per-File Uploaded vs Remaining Breakdown */}
                <div className="upload-studio__item-stats">
                  {item.isDuplicate ? (
                    <div className="upload-studio__item-bytes">
                      <span className="upload-studio__stat-uploaded">
                        الحجم: <strong>{formatBytes(item.totalBytes)}</strong>
                      </span>
                      <span className="upload-studio__stat-sep">•</span>
                      <span
                        className="upload-studio__stat-remaining"
                        style={{ color: 'var(--theme-success-600)', fontWeight: 600 }}
                      >
                        تم تخطي إعادة الرفع — الملف متوفر في الوسائط ✓
                      </span>
                    </div>
                  ) : (
                    <div className="upload-studio__item-bytes">
                      <span className="upload-studio__stat-uploaded">
                        تم رفع: <strong>{formatBytes(item.bytesUploaded)}</strong>
                      </span>
                      <span className="upload-studio__stat-sep">•</span>
                      <span className="upload-studio__stat-remaining">
                        المتبقي: <strong>{formatBytes(item.bytesRemaining)}</strong>
                      </span>
                      <span className="upload-studio__stat-sep">•</span>
                      <span className="upload-studio__stat-total">
                        الإجمالي: {formatBytes(item.totalBytes)}
                      </span>
                    </div>
                  )}

                  {isItemActive ? (
                    <div className="upload-studio__item-speed">
                      <span>السرعة: {formatSpeed(item.speedBps)}</span>
                      <span className="upload-studio__stat-sep">•</span>
                      <span>المتبقي: {formatEtaArabic(item.etaSeconds)}</span>
                    </div>
                  ) : null}
                </div>

                {item.error ? (
                  <p className="upload-studio__item-error">{item.error}</p>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

