import type { CollectionConfig } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { anyone } from '../core/access/anyone'
import { authenticated } from '../core/access/authenticated'
import { isAdminOrEditor } from '../core/access/isAdminOrEditor'
import { isCloudflareWorkers } from '../core/runtime/isCloudflareWorkers'
import { getMediaUrl, mediaImagePresets } from '../core/storage/getMediaUrl'
import {
  initiateMultipartHandler,
  signPartsHandler,
  completeMultipartHandler,
  abortMultipartHandler,
  checkDuplicateHandler,
  checkDuplicatesBatchHandler,
  listPartsHandler,
  signHlsFileHandler,
} from './Media/multipart'
import {
  getFoldersHandler,
  createFolderHandler,
  bulkDeleteMediaHandler,
  bulkMoveMediaFolderHandler,
} from './Media/foldersAndBulk'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Aligns with Cloudflare asset strip threshold used in deploy scripts for server-proxied files. */
const MEDIA_MAX_FILE_BYTES = 25 * 1024 * 1024
/** Maximum allowed size for direct-to-R2 uploads (e.g. videos/audio). 10 GB limit. */
const DIRECT_MEDIA_MAX_BYTES = 10 * 1024 * 1024 * 1024

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'ملف وسائط',
    plural: 'مكتبة الوسائط',
  },
  folders: true,
  admin: {
    group: 'الوسائط والملفات',
    components: {
      edit: {
        Upload: '@/core/admin/MediaLibrary/MediaEditUpload',
      },
      views: {
        list: {
          Component: '@/core/admin/MediaLibrary/MediaListView',
        },
      },
    },
  },
  endpoints: [
    {
      path: '/stats',
      method: 'get',
      handler: async (req) => {
        try {
          const [total, images, pdfs, videos, audio] = await Promise.all([
            req.payload.count({
              collection: 'media',
              req,
            }),
            req.payload.count({
              collection: 'media',
              where: {
                mimeType: {
                  contains: 'image',
                },
              },
              req,
            }),
            req.payload.count({
              collection: 'media',
              where: {
                mimeType: {
                  contains: 'pdf',
                },
              },
              req,
            }),
            req.payload.count({
              collection: 'media',
              where: {
                mimeType: {
                  contains: 'video',
                },
              },
              req,
            }),
            req.payload.count({
              collection: 'media',
              where: {
                mimeType: {
                  contains: 'audio',
                },
              },
              req,
            }),
          ])

          return Response.json({
            all: total.totalDocs,
            image: images.totalDocs,
            pdf: pdfs.totalDocs,
            video: videos.totalDocs,
            audio: audio.totalDocs,
          })
        } catch (err: any) {
          req.payload.logger.error(`Failed to fetch media stats: ${err.message}`)
          return Response.json({ error: 'Failed to fetch media stats' }, { status: 500 })
        }
      },
    },
    {
      path: '/check-duplicate',
      method: 'post',
      handler: checkDuplicateHandler,
    },
    {
      path: '/check-duplicates-batch',
      method: 'post',
      handler: checkDuplicatesBatchHandler,
    },
    {
      path: '/multipart/initiate',
      method: 'post',
      handler: initiateMultipartHandler,
    },
    {
      path: '/multipart/sign-parts',
      method: 'post',
      handler: signPartsHandler,
    },
    {
      path: '/multipart/list-parts',
      method: 'post',
      handler: listPartsHandler,
    },
    {
      path: '/multipart/complete',
      method: 'post',
      handler: completeMultipartHandler,
    },
    {
      path: '/multipart/abort',
      method: 'post',
      handler: abortMultipartHandler,
    },
    {
      path: '/multipart/sign-hls-file',
      method: 'post',
      handler: signHlsFileHandler,
    },
    {
      path: '/folders',
      method: 'get',
      handler: getFoldersHandler,
    },
    {
      path: '/create-folder',
      method: 'post',
      handler: createFolderHandler,
    },
    {
      path: '/bulk-delete',
      method: 'post',
      handler: bulkDeleteMediaHandler,
    },
    {
      path: '/bulk-move-folder',
      method: 'post',
      handler: bulkMoveMediaFolderHandler,
    },
  ],
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: anyone,
    update: authenticated,
  },
  hooks: {
    beforeValidate: [
      ({ data, req, operation }) => {
        if (operation !== 'create' && operation !== 'update') return data

        const file =
          req.file ||
          (data && typeof data === 'object' && 'file' in data ? (data as { file?: unknown }).file : null)

        // When a file buffer is passed through the Worker / Node API, enforce 25MB limit
        if (file && typeof file === 'object' && 'size' in file) {
          const size = Number((file as { size?: number }).size)
          if (Number.isFinite(size) && size > MEDIA_MAX_FILE_BYTES) {
            throw new Error(
              `حجم الملف يتجاوز الحد الأقصى للمرفقات المباشرة (${MEDIA_MAX_FILE_BYTES / (1024 * 1024)} ميجابايت). للملفات الكبيرة كالفيديو، يرجى استخدام رفع الوسائط المباشر.`,
            )
          }
        }

        // When registered via direct R2 upload, enforce 10GB limit
        const size = typeof data?.filesize === 'number' ? data.filesize : null
        if (size != null && Number.isFinite(size) && size > DIRECT_MEDIA_MAX_BYTES) {
          throw new Error(
            `حجم الملف يتجاوز الحد الأقصى المسموح (${DIRECT_MEDIA_MAX_BYTES / (1024 * 1024 * 1024)} جيجابايت).`,
          )
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      label: 'النص البديل للصورة',
      admin: {
        description:
          '🔍 أساسي لتحسين محركات البحث وقارئات الشاشة للمكفوفين. اكتب وصفاً مختصراً ودقيقاً لما تعرضه الصورة.',
      },
    },
    {
      name: 'caption',
      type: 'richText',
      label: 'التسمية التوضيحية',
      admin: {
        description: 'تسمية توضيحية اختيارية تظهر أسفل الصورة أو في معارض الوسائط.',
      },
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
    },
    {
      name: 'sourceUrl',
      type: 'text',
      index: true,
      admin: {
        hidden: true,
        disableListColumn: true,
        disableListFilter: true,
      },
    },
  ],
  upload: {
    // Allows registering media documents when files are uploaded directly to R2
    filesRequiredOnCreate: false,
    // Upload to the public/media directory in Next.js making them publicly accessible even outside of Payload
    staticDir: path.resolve(dirname, '../../public/media'),
    mimeTypes: [
      'image/*',
      'video/*',
      'audio/*',
      'application/pdf',
      'application/epub+zip',
    ],
    adminThumbnail: ({ doc }) => {
      const url = typeof doc.url === 'string' ? doc.url : ''
      const filename = typeof doc.filename === 'string' ? doc.filename : ''
      const raw = url || (filename ? `/api/media/file/${filename}` : '')
      if (!raw) return null

      // Keep original full resolution for admin thumbnails so images are displayed in full quality
      return getMediaUrl(raw)
    },
    // Focal-point cropping needs sharp. On Workers the original is stored and
    // display sizes come from Cloudflare Image Transformations.
    focalPoint: !isCloudflareWorkers(),
    imageSizes: isCloudflareWorkers()
      ? []
      : [
          {
            name: 'thumbnail',
            width: 300,
          },
          {
            name: 'square',
            width: 500,
            height: 500,
          },
          {
            name: 'small',
            width: 600,
          },
          {
            name: 'medium',
            width: 900,
          },
          {
            name: 'large',
            width: 1400,
          },
          {
            name: 'xlarge',
            width: 1920,
          },
          {
            name: 'og',
            width: 1200,
            height: 630,
            crop: 'center',
          },
        ],
  },
}
