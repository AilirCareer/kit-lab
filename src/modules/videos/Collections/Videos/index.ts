import type { CollectionBeforeChangeHook, CollectionConfig, PayloadRequest } from 'payload'
import { slugField } from 'payload'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { authenticated } from '../../../../core/access/authenticated'
import { authenticatedOrPublished } from '../../../../core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '../../../../core/access/isAdminOrEditor'
import { HIJRI_MONTHS } from '../../../arabic-editorial/lib/hijriDate'
import { toVideoSlug } from '../../lib/videoSlug'
import { sanitizeMetaDescriptionBeforeChange } from '../../../../core/hooks/sanitizeMetaDescription'
import { computeVideoDates } from './hooks/computeVideoDates'
import { ensureVideoSlug } from './hooks/ensureVideoSlug'
import { formatVideoDuration } from './hooks/formatVideoDuration'
import { revalidateDelete, revalidateVideo } from './hooks/revalidateVideo'
import { generatePreviewPath } from '../../../../core/seo/generatePreviewPath'
import { OCCASIONS_OPTIONS } from './constants'
import { downloadVideoHandler } from './download'
import {
  cleanupOldSourceHandler,
  hlsPreflightHandler,
  matchVideoHlsHandler,
  replaceVideoHlsHandler,
} from './replaceHls'

const syncVideoSourceType: CollectionBeforeChangeHook = async ({ data }) => {
  if (!data) return data
  const hasMaster = Boolean(
    typeof data.hlsStream?.masterUrl === 'string' && data.hlsStream.masterUrl.trim(),
  )
  const hasFile = Boolean(data.videoFile)
  const hasExt = Boolean(
    typeof data.externalVideoUrl === 'string' && data.externalVideoUrl.trim(),
  )

  if (data.videoSourceType === 'external' && hasExt) {
    return data
  }
  if (hasMaster && !hasFile) {
    data.videoSourceType = 'hls'
  } else if (!hasMaster && hasFile) {
    data.videoSourceType = 'mp4'
  } else if (!hasMaster && !hasFile && hasExt) {
    data.videoSourceType = 'external'
  }
  return data
}

export { OCCASIONS_OPTIONS } from './constants'

export const Videos: CollectionConfig<'videos'> = {
  slug: 'videos',
  labels: {
    singular: 'فيديو / مرئي',
    plural: 'المكتبة المرئية',
  },
  defaultSort: '-publishedAt',
  endpoints: [
    {
      path: '/stats',
      method: 'get',
      handler: async (req: PayloadRequest) => {
        if (!req.user) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        try {
          const [total, published, draft, linked] = await Promise.all([
            req.payload.count({ collection: 'videos', req }),
            req.payload.count({
              collection: 'videos',
              where: { _status: { equals: 'published' } },
              req,
            }),
            req.payload.count({
              collection: 'videos',
              where: { _status: { equals: 'draft' } },
              req,
            }),
            req.payload.count({
              collection: 'videos',
              where: { contentBundle: { exists: true } },
              req,
            }),
          ])

          return Response.json({
            all: total.totalDocs,
            published: published.totalDocs,
            draft: draft.totalDocs,
            linked: linked.totalDocs,
          })
        } catch (err: any) {
          req.payload.logger.error(`Failed to fetch video stats: ${err.message}`)
          return Response.json({ error: 'Failed to fetch video stats' }, { status: 500 })
        }
      },
    },
    {
      path: '/download',
      method: 'get',
      handler: downloadVideoHandler,
    },
    {
      path: '/match-hls',
      method: 'get',
      handler: matchVideoHlsHandler,
    },
    {
      path: '/hls-preflight',
      method: 'post',
      handler: hlsPreflightHandler,
    },
    {
      path: '/replace-hls',
      method: 'post',
      handler: replaceVideoHlsHandler,
    },
    {
      path: '/cleanup-old-source',
      method: 'post',
      handler: cleanupOldSourceHandler,
    },
  ],
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: authenticatedOrPublished,
    update: isAdminOrEditor,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    thumbnail: true,
    videoSourceType: true,
    hlsStream: true,
    videoFile: true,
    externalVideoUrl: true,
    quality: true,
    series: true,
    episodeNumber: true,
    occasion: true,
    durationFormatted: true,
    publishedAt: true,
    hijriDate: true,
    excerpt: true,
    tags: true,
    topics: true,
    meta: {
      image: true,
      description: true,
    },
  },
  admin: {
    group: 'المكتبة المرئية',
    useAsTitle: 'title',
    components: {
      beforeListTable: [
        '@/modules/videos/admin/VideoStatsFilter',
        '@/modules/videos/admin/VideoBulkUpload/VideoBulkUpload',
      ],
    },
    defaultColumns: [
      'thumbnail',
      'title',
      'series',
      'contentBundle',
      'durationFormatted',
      'publishedAt',
      '_status',
    ],
    listSearchableFields: ['title', 'slug', 'excerpt'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug:
            typeof data?.slug === 'string' && data.slug
              ? data.slug
              : data?.id != null
                ? String(data.id)
                : '',
          collection: 'videos',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug:
          typeof data?.slug === 'string' && data.slug
            ? data.slug
            : data?.id != null
              ? String(data.id)
              : '',
        collection: 'videos',
        req,
      }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان الفيديو / الكلمة المرئية',
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/TitleCell',
        },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'المحتوى والملفات',
          fields: [
            {
              name: 'videoSourceUploader',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/modules/videos/admin/VideoSourceField/VideoSourceField',
                },
              },
            },
            {
              type: 'collapsible',
              label: 'إعدادات مصدر الفيديو المتقدمة (روابط يدوية / يوتيوب / بيانات تقنية)',
              admin: {
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'videoSourceType',
                  type: 'select',
                  label: 'نوع مصدر البث والتشغيل',
                  defaultValue: 'hls',
                  options: [
                    {
                      label: 'بث متكيف متعدد الجودات — Single-File HLS (من 360p حتى 4K)',
                      value: 'hls',
                    },
                    {
                      label: 'ملف فيديو مفرد (MP4 من مكتبة الوسائط)',
                      value: 'mp4',
                    },
                    {
                      label: 'رابط خارجي (YouTube / مخصص)',
                      value: 'external',
                    },
                  ],
                  admin: {
                    description:
                      'يُحدّث تلقائياً عند رفع الفيديو عبر البطاقة الموحدة أعلاه.',
                  },
                },
                {
                  name: 'hlsStream',
                  type: 'group',
                  label: 'إعدادات البث المتكيف (Single-File HLS Byte-Range)',
                  admin: {
                    description:
                      'تُملأ تلقائياً بعد رفع مجلد HLS إلى Cloudflare R2، أو يمكن إدخال رابط master.m3u8 يدوياً.',
                  },
                  fields: [
                    {
                      name: 'masterUrl',
                      type: 'text',
                      label: 'رابط ملف التشغيل الرئيسي (master.m3u8)',
                      admin: {
                        description:
                          'يُملأ تلقائياً بعد رفع المجلد إلى Cloudflare R2، أو يمكن لصق رابط master.m3u8 مباشرة.',
                      },
                    },
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'folderKey',
                          type: 'text',
                          label: 'معرف مجلد السحابة (R2 Folder Key)',
                          admin: {
                            width: '60%',
                            description: 'مثال: hls/video-123',
                          },
                        },
                        {
                          name: 'maxQuality',
                          type: 'text',
                          label: 'أعلى جودة متوفرة (مثال: 4K أو 1080p أو 720p)',
                          admin: {
                            width: '40%',
                          },
                        },
                      ],
                    },
                    {
                      name: 'variants',
                      type: 'json',
                      label: 'بيانات الجودات المتوفرة (JSON)',
                      admin: {
                        description:
                          'قائمة الجودات المكتشفة تلقائياً من master.m3u8 وروابط ملفات MP4 الخاصة بكل دقة للتحميل.',
                      },
                    },
                  ],
                },
                {
                  name: 'videoFile',
                  type: 'upload',
                  relationTo: 'media',
                  label: 'ملف الفيديو المفرد (من مكتبة الوسائط — MP4)',
                  admin: {
                    components: {
                      Field: '@/core/admin/MediaLibrary/MediaPickerField',
                    },
                    custom: {
                      pickerFilter: 'video',
                    },
                    description:
                      'ملف فيديو مفرد (MP4) مرفوع بمكتبة الوسائط على Cloudflare R2 — يُستخدم كخيار فردي أو احتياطي للفيديوهات السابقة.',
                  },
                },
                {
                  name: 'externalVideoUrl',
                  type: 'text',
                  label: 'رابط فيديو خارجي (YouTube / مخصص)',
                  admin: {
                    description:
                      'اختياري — في حال أردت دعم رابط يوتيوب أو مزود بث خارجي كبديل إضافي أو مكمل.',
                  },
                },
              ],
            },
            {
              name: 'thumbnail',
              type: 'upload',
              relationTo: 'media',
              label: 'الصورة المصغرة (الغلاف)',
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/ThumbnailCell',
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                custom: {
                  pickerFilter: 'image',
                },
                description:
                  '📸 غلاف أو صورة مصغرة للفيديو بنسبة 16:9 (الحجم الموصى به: 1280×720 بكسل).',
              },
            },
            {
              name: 'excerpt',
              type: 'textarea',
              label: 'نبذة موجزة (المقتطف)',
              admin: {
                description:
                  'نبذة قصيرة من سطرين إلى ثلاثة تظهر في بطاقات الفيديو ونتائج محركات البحث ونظام التوصيات الذكية.',
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: 'الوصف الكامل والتفصيلي',
              editor: lexicalEditor({
                features: ({ rootFeatures }) => [
                  ...rootFeatures,
                  HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
                  FixedToolbarFeature(),
                  InlineToolbarFeature(),
                ],
              }),
            },
            {
              name: 'audioFile',
              type: 'upload',
              relationTo: 'media',
              label: 'نسخة صوتية نقية (MP3)',
              admin: {
                components: {
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                custom: {
                  pickerFilter: 'audio',
                },
                description: '🎧 ملف صوتي مستخرج للاستماع المباشر في الخلفية أو أثناء التنقل.',
              },
            },
            {
              name: 'subtitlesFile',
              type: 'upload',
              relationTo: 'media',
              label: 'ملف الترجمة والنصوص (WebVTT / SRT)',
              admin: {
                components: {
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                description: 'ملف ترجمة مخصص لتشغيل النصوص المرافقة داخل مشغل الفيديو.',
              },
            },
          ],
        },
        {
          label: 'السلسلة وقوائم التشغيل',
          fields: [
            {
              name: 'series',
              type: 'relationship',
              relationTo: 'video-series',
              label: 'السلسلة / قائمة التشغيل',
              admin: {
                description: 'اختر السلسلة التي تتبعها هذه الحلقة (مثل: الحديث القرآني، شرح دعاء أبي حمزة الثمالي).',
              },
            },
            {
              name: 'episodeNumber',
              type: 'number',
              label: 'رقم الحلقة في السلسلة',
              admin: {
                description: 'ترتيب الحلقة التسلسلي (مثال: 1، 2، 3...).',
              },
            },
            {
              name: 'partNumber',
              type: 'number',
              label: 'رقم الجزء (في حال تجزئة الحلقة)',
              admin: {
                description: 'اختياري — في حال تم تقسيم الحلقة الواحدة إلى عدة مقاطع (مثال: جزء 1، جزء 2).',
              },
            },
          ],
        },
        {
          label: 'الفصول والمحاور (Timestamps)',
          fields: [
            {
              name: 'chapters',
              type: 'array',
              label: 'فصول ومحاور الفيديو',
              labels: {
                singular: 'فصل / محور',
                plural: 'فصول الفيديو',
              },
              admin: {
                description: 'تقسيم الفيديو إلى فصول زمنية ليسهل على المشاهد الانتقال إلى محاور الحديث.',
              },
              fields: [
                {
                  name: 'timestamp',
                  type: 'text',
                  required: true,
                  label: 'التوقيت المنسق (مثال: 02:45 أو 01:15:20)',
                },
                {
                  name: 'seconds',
                  type: 'number',
                  label: 'التوقيت بالثواني',
                },
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  label: 'عنوان الفصل / المحور',
                },
                {
                  name: 'description',
                  type: 'textarea',
                  label: 'توضيح مختصر للمحور',
                },
              ],
            },
          ],
        },
        {
          label: 'التفريغ النصي والذكاء الاصطناعي',
          fields: [
            {
              name: 'transcript',
              type: 'textarea',
              label: 'التفريغ الصوتي الكامل للكلمة (Transcript)',
              admin: {
                description:
                  'النص الكامل للكلمة المنطوقة. أساسي للفهرسة والبحث النصي العميق وتوليد التوصيات الذكية.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'aiGenerated',
                  type: 'checkbox',
                  label: 'تم استخراج البيانات آلياً عبر الذكاء الاصطناعي',
                  defaultValue: false,
                },
                {
                  name: 'aiConfidence',
                  type: 'number',
                  label: 'درجة الدقة المقدرة (%)',
                  admin: {
                    readOnly: true,
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'المواصفات الفنية للوسائط',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'duration',
                  type: 'number',
                  label: 'المدة بالثواني',
                },
                {
                  name: 'durationFormatted',
                  type: 'text',
                  label: 'المدة المعروضة (س:د:ث)',
                  admin: {
                    description: 'مثال: 00:48:54',
                  },
                },
                {
                  name: 'quality',
                  type: 'select',
                  label: 'الجودة / الدقة',
                  defaultValue: '1080p',
                  options: [
                    { label: '4K (Ultra HD - 2160p)', value: '4K' },
                    { label: '2K (QHD - 1440p)', value: '1440p' },
                    { label: '1080p (Full HD)', value: '1080p' },
                    { label: '720p (HD)', value: '720p' },
                    { label: '480p (SD)', value: '480p' },
                    { label: '360p', value: '360p' },
                    { label: '240p', value: '240p' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'resolution',
                  type: 'text',
                  label: 'الأبعاد (العرض × الارتفاع)',
                  admin: {
                    description: 'مثال: 1920x1080',
                  },
                },
                {
                  name: 'bitrate',
                  type: 'number',
                  label: 'معدل البت (kbps)',
                },
                {
                  name: 'aspectRatio',
                  type: 'select',
                  label: 'نسبة الأبعاد',
                  defaultValue: '16:9',
                  options: [
                    { label: '16:9 (عريض قياسي)', value: '16:9' },
                    { label: '4:3 (تقليدي)', value: '4:3' },
                    { label: '9:16 (عمودي / ريلز)', value: '9:16' },
                    { label: '1:1 (مربع)', value: '1:1' },
                  ],
                },
                {
                  name: 'codec',
                  type: 'text',
                  label: 'الترميز',
                  defaultValue: 'H.264 / AAC',
                },
              ],
            },
          ],
        },
        {
          label: 'المحتوى المرتبط',
          fields: [
            {
              name: 'linkedContentPanel',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/modules/content-bundles/admin/LinkedContentPanel',
                },
              },
            },
            {
              type: 'collapsible',
              label: 'إدارة العلاقات التفصيلية (عرض الجدول المتقدم)',
              admin: {
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'relatedVideos',
                  type: 'relationship',
                  relationTo: 'videos',
                  hasMany: true,
                  label: 'فيديوهات ذات صلة (يدوياً)',
                  filterOptions: ({ id }) => ({
                    id: {
                      not_in: [id],
                    },
                  }),
                },
                {
                  name: 'relatedPosts',
                  type: 'relationship',
                  relationTo: 'posts',
                  hasMany: true,
                  label: 'نصوص ومقالات مرتبطة',
                  admin: {
                    description: 'ربط الفيديو بنص البيان أو الخطبة المكتوبة في الموقع.',
                  },
                },
                {
                  name: 'relatedBooks',
                  type: 'relationship',
                  relationTo: 'books',
                  hasMany: true,
                  label: 'كتب وإصدارات مرتبطة',
                },
                {
                  name: 'linkedAudio',
                  type: 'join',
                  label: 'التسجيلات الصوتية المرتبطة',
                  collection: 'audio',
                  on: 'relatedVideos',
                  admin: {
                    allowCreate: true,
                    defaultColumns: ['title', 'durationFormatted', 'publishedAt'],
                  },
                },
                {
                  name: 'linkedGalleries',
                  type: 'join',
                  label: 'التغطيات المصورة المرتبطة',
                  collection: 'galleries',
                  on: 'relatedVideos',
                  admin: {
                    allowCreate: true,
                    defaultColumns: ['title', 'photoCount', 'publishedAt'],
                  },
                },
              ],
            },
          ],
        },
        {
          name: 'meta',
          label: 'محركات البحث والمشاركة',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
              overrides: {
                label: 'عنوان الفيديو في نتائج البحث ومواقع التواصل',
              },
            }),
            MetaImageField({
              relationTo: 'media',
              overrides: {
                label: 'صورة مخصصة للمشاركة في الشبكات الاجتماعية',
                admin: {
                  components: {
                    Field: '@/core/admin/MediaLibrary/MediaPickerField',
                  },
                },
              },
            }),
            MetaDescriptionField({
              overrides: {
                label: 'موجز الفيديو في نتائج البحث',
              },
            }),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    slugField({
      slugify: ({ valueToSlugify }) => toVideoSlug(String(valueToSlugify || '')),
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط'
        }
        return field
      },
    }),
    // SIDEBAR FIELDS
    {
      name: 'publishedAt',
      type: 'date',
      label: 'تاريخ النشر (ميلادي)',
      admin: {
        position: 'sidebar',
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'hijriDate',
      type: 'group',
      label: 'التاريخ الهجري',
      admin: {
        position: 'sidebar',
      },
      fields: [
        {
          name: 'formatted',
          type: 'text',
          label: 'التاريخ الهجري نصاً',
          admin: {
            description: 'مثال: 1 شهر رمضان 1442 هـ (يتم توليده آلياً إن تُرك فارغاً).',
          },
        },
        {
          name: 'day',
          type: 'number',
          label: 'اليوم',
        },
        {
          name: 'month',
          type: 'select',
          label: 'الشهر الهجري',
          options: [...HIJRI_MONTHS],
        },
        {
          name: 'year',
          type: 'number',
          label: 'السنة الهجرية',
        },
      ],
    },
    {
      name: 'occasion',
      type: 'select',
      label: 'المناسبة / الحدث المرتبط',
      admin: {
        position: 'sidebar',
        description: 'يُستخدم لتجميع وترشيح الفيديوهات في المناسبات السنوية والمواسم.',
      },
      options: OCCASIONS_OPTIONS,
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      label: 'التصنيفات العامة',
      admin: {
        position: 'sidebar',
        components: {
          Cell: '@/core/admin/TableCells/CategoriesCell',
        },
      },
    },
    {
      name: 'tags',
      type: 'array',
      label: 'الوسوم والكلمات المفتاحية',
      labels: {
        singular: 'وسم',
        plural: 'الوسوم',
      },
      admin: {
        position: 'sidebar',
      },
      fields: [
        {
          name: 'tag',
          type: 'text',
          required: true,
          label: 'الوسم',
        },
      ],
    },
    {
      name: 'topics',
      type: 'array',
      label: 'الموضوعات والمحاور الذكية',
      labels: {
        singular: 'موضوع',
        plural: 'الموضوعات',
      },
      admin: {
        position: 'sidebar',
        description: 'موضوعات معرفية وعقائدية وسياسية تفيد خوارزمية التوصية الذكية.',
      },
      fields: [
        {
          name: 'topic',
          type: 'text',
          required: true,
          label: 'الموضوع',
        },
      ],
    },
    {
      name: 'speaker',
      type: 'text',
      label: 'المتحدث / الخطيب',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'entities',
      type: 'group',
      label: 'الكيانات المذكورة في الفيديو',
      admin: {
        position: 'sidebar',
      },
      fields: [
        {
          name: 'people',
          type: 'array',
          label: 'شخصيات ورد ذكرها',
          fields: [{ name: 'name', type: 'text', label: 'الاسم' }],
        },
        {
          name: 'places',
          type: 'array',
          label: 'أماكن ورد ذكرها',
          fields: [{ name: 'name', type: 'text', label: 'المكان' }],
        },
        {
          name: 'events',
          type: 'array',
          label: 'أحداث ورد ذكرها',
          fields: [{ name: 'name', type: 'text', label: 'الحدث' }],
        },
      ],
    },
    {
      name: 'contentBundle',
      type: 'relationship',
      relationTo: 'content-bundles',
      label: 'المحتوى المرتبط',
      index: true,
      admin: {
        hidden: true,
        components: {
          Cell: '@/core/admin/TableCells/ConnectionsCell',
        },
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'فيديو مميز في الواجهة',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'importance',
      type: 'select',
      label: 'مستوى الأهمية',
      defaultValue: 'standard',
      options: [
        { label: 'كلمة عادية', value: 'standard' },
        { label: 'كلمة بارزة / مميزة', value: 'highlight' },
        { label: 'خطاب مركزي تاريخي', value: 'major_speech' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'views',
      type: 'number',
      label: 'عدد المشاهدات',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: '_status',
      type: 'select',
      label: 'الحالة',
      options: [
        { label: 'مسودة', value: 'draft' },
        { label: 'منشور', value: 'published' },
      ],
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/StatusBadgeCell',
        },
      },
    },
  ],
  hooks: {
    beforeChange: [
      ensureVideoSlug,
      computeVideoDates,
      formatVideoDuration,
      syncVideoSourceType,
      sanitizeMetaDescriptionBeforeChange,
    ],
    afterChange: [revalidateVideo],
    afterDelete: [revalidateDelete],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100,
      },
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}

