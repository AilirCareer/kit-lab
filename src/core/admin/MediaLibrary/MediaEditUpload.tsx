'use client'

import { ArrowRight, Check, Copy, ExternalLink, Film, FolderOpen, Image as ImageIcon, Music } from 'lucide-react'
import { Upload, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import React, { useState } from 'react'

import './MediaLibrary.scss'
import { formatBytes } from '@/core/storage/r2DirectUpload'
import { getMediaUrl } from '@/core/storage/getMediaUrl'
import { UploadDropzoneBanner, UploadProgressPanel } from './UploadProgressPanel'
import { useMediaUploadQueue } from './useMediaUploadQueue'

export default function MediaEditUpload(props: any) {
  const { id, data, initialState } = useDocumentInfo()
  const {
    config: { routes },
    getEntityConfig,
  } = useConfig()
  const router = useRouter()
  const [copied, setCopied] = useState(false)

  const collectionConfig = getEntityConfig({ collectionSlug: 'media' })
  const mediaListUrl = formatAdminURL({
    adminRoute: routes.admin,
    path: '/collections/media',
  })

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
  })

  // 1. CREATE MODE (/admin/collections/media/create): Render Modern Direct Cloud Upload Studio
  if (!id) {
    return (
      <div className="media-edit-studio" dir="rtl">
        <div className="media-edit-studio__header">
          <div>
            <h2 className="media-edit-studio__title">استوديو الرفع السحابي المباشر (R2)</h2>
            <p className="media-edit-studio__subtitle">
              ارفع مقاطع الفيديو الكبيرة والملفات المتعددة مباشرة إلى السحابة مع متابعة حية للمرفوع والمتبقي.
            </p>
          </div>
          <button
            type="button"
            className="media-edit-studio__back-btn"
            onClick={() => {
              if (summary.isActive) {
                const confirmed = window.confirm(
                  'تنبيه: هناك ملفات قيد الرفع حالياً في الخلفية. مغادرة الصفحة ستؤدي إلى إلغاء رفع الملفات المتبقية.\n\nهل أنت متأكد من المغادرة؟',
                )
                if (!confirmed) return
              }
              router.push(mediaListUrl)
            }}
          >
            <FolderOpen size={16} aria-hidden />
            <span>العودة لمكتبة الوسائط</span>
            <ArrowRight size={15} className="media-edit-studio__back-arrow" aria-hidden />
          </button>
        </div>

        <UploadDropzoneBanner
          isActiveUpload={summary.isActive}
          onFilesSelected={enqueueFiles}
          title="اسحب وأفلت مقاطع الفيديو أو الوسائط هنا، أو اضغط لاختيار الملفات"
          subtitle="يرفع الفيديو مباشرة إلى سحابة Cloudflare R2 بتقنية التجزئة المتوازية دون قيود الحجم (يدعم حتى 10 GB للملف)"
          buttonLabel="اختيار ملفات أو فيديوهات للرفع"
        />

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
          selectDocLabel="فتح وتعديل التفاصيل"
          docUrl={(doc) =>
            formatAdminURL({
              adminRoute: routes.admin,
              path: `/collections/media/${doc.id}`,
            })
          }
          onForceReupload={forceReupload}
        />

        {summary.completedFiles > 0 && !summary.isActive ? (
          <div className="media-edit-studio__done-banner">
            <span>
              تم حفظ {summary.completedFiles} ملف بنجاح في مكتبة الوسائط وربطه بسحابة R2.
            </span>
            <div className="media-edit-studio__done-actions">
              {queue.length === 1 && queue[0]?.doc?.id ? (
                <button
                  type="button"
                  className="media-edit-studio__btn-primary"
                  onClick={() =>
                    router.push(
                      formatAdminURL({
                        adminRoute: routes.admin,
                        path: `/collections/media/${queue[0]!.doc!.id}`,
                      }),
                    )
                  }
                >
                  تعديل بيانات الملف المرفوع
                </button>
              ) : null}
              <button
                type="button"
                className="media-edit-studio__btn-secondary"
                onClick={() => router.push(mediaListUrl)}
              >
                عرض مكتبة الوسائط
              </button>
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  // 2. EDIT MODE (/admin/collections/media/:id): Show Rich Image/Video/Audio Preview + Standard Payload Upload
  const mimeType = typeof data?.mimeType === 'string' ? data.mimeType : ''
  const rawUrl =
    (typeof data?.url === 'string' && data.url) ||
    (typeof data?.filename === 'string' ? `/api/media/file/${data.filename}` : '')
  const resolvedUrl = getMediaUrl(rawUrl)
  const isVideo = mimeType.startsWith('video/')
  const isAudio = mimeType.startsWith('audio/')
  const isImage = mimeType.startsWith('image/')
  const filesize = typeof data?.filesize === 'number' ? data.filesize : null
  const width = typeof data?.width === 'number' && data.width > 0 ? data.width : null
  const height = typeof data?.height === 'number' && data.height > 0 ? data.height : null

  const handleCopyUrl = () => {
    if (!resolvedUrl) return
    void navigator.clipboard.writeText(resolvedUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="media-edit-existing" dir="rtl">
      {isImage && resolvedUrl ? (
        <div className="media-edit-existing__player-card">
          <div className="media-edit-existing__player-header">
            <div className="media-edit-existing__player-badge">
              <ImageIcon size={16} aria-hidden />
              <span>معاينة الصورة بالدقة الأصلية الكاملة</span>
            </div>
            <div className="media-edit-existing__player-meta">
              {width && height ? (
                <span className="media-edit-existing__dim-tag">
                  الأبعاد: {width} × {height} بكسل
                  {width >= 3840
                    ? ' (4K UHD)'
                    : width >= 2560
                      ? ' (2K QHD)'
                      : width >= 1920
                        ? ' (Full HD 1080p)'
                        : width >= 1280
                          ? ' (HD 720p)'
                          : ''}
                </span>
              ) : null}
              {filesize ? <span>الحجم: {formatBytes(filesize)}</span> : null}
              {mimeType ? <span>النوع: {mimeType}</span> : null}
              <button
                type="button"
                className="media-edit-existing__copy-btn"
                onClick={handleCopyUrl}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط R2 المباشر'}</span>
              </button>
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="media-edit-existing__ext-link"
                title="فتح الصورة بكامل دقتها في تبويب جديد"
              >
                <ExternalLink size={14} />
                <span>فتح بالدقة الكاملة</span>
              </a>
            </div>
          </div>

          <div className="media-edit-existing__image-wrapper">
            <img
              className="media-edit-existing__image"
              src={resolvedUrl}
              alt={typeof data?.alt === 'string' ? data.alt : ''}
              loading="eager"
            />
          </div>
        </div>
      ) : null}

      {(isVideo || isAudio) && resolvedUrl ? (
        <div className="media-edit-existing__player-card">
          <div className="media-edit-existing__player-header">
            <div className="media-edit-existing__player-badge">
              {isVideo ? <Film size={16} aria-hidden /> : <Music size={16} aria-hidden />}
              <span>{isVideo ? 'معاينة الفيديو المرفوع' : 'معاينة الملف الصوتي'}</span>
            </div>
            <div className="media-edit-existing__player-meta">
              {filesize ? <span>الحجم: {formatBytes(filesize)}</span> : null}
              {mimeType ? <span>النوع: {mimeType}</span> : null}
              <button
                type="button"
                className="media-edit-existing__copy-btn"
                onClick={handleCopyUrl}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط R2 المباشر'}</span>
              </button>
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="media-edit-existing__ext-link"
              >
                <ExternalLink size={14} />
                <span>فتح في تبويب جديد</span>
              </a>
            </div>
          </div>

          {isVideo ? (
            <video
              className="media-edit-existing__video"
              src={resolvedUrl}
              controls
              preload="metadata"
            />
          ) : (
            <audio
              className="media-edit-existing__audio"
              src={resolvedUrl}
              controls
              preload="metadata"
            />
          )}
        </div>
      ) : null}

      <Upload
        collectionSlug="media"
        initialState={initialState}
        uploadConfig={collectionConfig?.upload}
        {...props}
      />
    </div>
  )
}

