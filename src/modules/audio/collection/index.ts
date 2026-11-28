import type { CollectionConfig, PayloadRequest } from 'payload'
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

import { authenticated } from '../../../core/access/authenticated'
import { authenticatedOrPublished } from '../../../core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '../../../core/access/isAdminOrEditor'
import { HIJRI_MONTHS } from '../../arabic-editorial/lib/hijriDate'
import { toVideoSlug } from '../../videos/lib/videoSlug'
import { sanitizeMetaDescriptionBeforeChange } from '../../../core/hooks/sanitizeMetaDescription'
import { OCCASIONS_OPTIONS } from '../../videos/Collections/Videos/constants'
import { computeVideoDates } from '../../videos/Collections/Videos/hooks/computeVideoDates'
import { formatVideoDuration } from '../../videos/Collections/Videos/hooks/formatVideoDuration'
import { ensureAudioSlug } from './hooks/ensureAudioSlug'
import { revalidateAudio, revalidateAudioDelete } from './hooks/revalidateAudio'
import { generatePreviewPath } from '../../../core/seo/generatePreviewPath'

export const Audio: CollectionConfig<'audio'> = {
  slug: 'audio',
  typescript: {
    interface: 'Audio',
  },
  labels: {
    singular: 'تسجيل صوتي',
    plural: 'المكتبة الصوتية',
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
            req.payload.count({ collection: 'audio', req }),
            req.payload.count({
              collection: 'audio',
              where: { _status: { equals: 'published' } },
              req,
            }),
            req.payload.count({
              collection: 'audio',
              where: { _status: { equals: 'draft' } },
              req,
            }),
            req.payload.count({
              collection: 'audio',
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
          req.payload.logger.error(`Failed to fetch audio stats: ${err.message}`)
          return Response.json({ error: 'Failed to fetch audio stats' }, { status: 500 })
        }
      },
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
    coverImage: true,
    audioFile: true,
    externalAudioUrl: true,
    durationFormatted: true,
    publishedAt: true,
    hijriDate: true,
    occasion: true,
    excerpt: true,
    speaker: true,
    meta: {
      image: true,
      description: true,
    },
  },
  admin: {
    group: 'المكتبة الصوتية',
    useAsTitle: 'title',
    components: {
      beforeListTable: ['@/modules/audio/admin/AudioStatsFilter'],
    },
    defaultColumns: [
      'coverImage',
      'title',
      'occasion',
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
          collection: 'audio',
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
        collection: 'audio',
        req,
      }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان التسجيل الصوتي',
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
          label: 'الملف الصوتي والمحتوى',
          fields: [
            {
              name: 'audioFile',
              type: 'upload',
              relationTo: 'media',
              label: 'الملف الصوتي (MP3 / M4A / WAV)',
              admin: {
                components: {
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                custom: {
                  pickerFilter: 'audio',
                },
                description: 'اختر ملفاً صوتياً من مكتبة الوسائط أو ارفع تسجيلاً جديداً.',
              },
            },
            {
              name: 'externalAudioUrl',
              type: 'text',
              label: 'رابط صوتي خارجي (اختياري)',
              admin: {
                description: 'اختياري — في حال كان التسجيل مستضافاً على مصدر خارجي.',
              },
            },
            {
              name: 'coverImage',
              type: 'upload',
              relationTo: 'media',
              label: 'صورة الغلاف',
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/ThumbnailCell',
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                custom: {
                  pickerFilter: 'image',
                },
                description: 'صورة الغلاف للتسجيل الصوتي.',
              },
            },
            {
              name: 'excerpt',
              type: 'textarea',
              label: 'نبذة موجزة (المقتطف)',
              admin: {
                description: 'نبذة قصيرة تظهر في بطاقات المكتبة الصوتية ونتائج البحث.',
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: 'الوصف الكامل',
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
                  name: 'bitrate',
                  type: 'number',
                  label: 'معدل البت (kbps)',
                },
              ],
            },
          ],
        },
        {
          label: 'الفصول والمحاور (Timestamps)',
          fields: [
            {
              name: 'chapters',
              type: 'array',
              label: 'فصول ومحاور التسجيل',
              labels: {
                singular: 'فصل / محور',
                plural: 'فصول التسجيل',
              },
              admin: {
                description: 'تقسيم التسجيل إلى فصول زمنية ليسهل على المستمع الانتقال إلى محاور الكلمة.',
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
          label: 'التفريغ النصي',
          fields: [
            {
              name: 'transcript',
              type: 'textarea',
              label: 'التفريغ النصي الكامل للتسجيل',
              admin: {
                description: 'النص الكامل للتسجيل الصوتي للفهرسة والبحث النصي.',
              },
            },
          ],
        },
        {
          label: 'المحتوى والوسائط المرتبطة',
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
              name: 'associatedMedia',
              type: 'array',
              label: 'صور ومرفقات إضافية',
              labels: {
                singular: 'مرفق / صورة',
                plural: 'الصور والمرفقات',
              },
              fields: [
                {
                  name: 'media',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                  label: 'الملف / الصورة',
                  admin: {
                    components: {
                      Field: '@/core/admin/MediaLibrary/MediaPickerField',
                    },
                  },
                },
                {
                  name: 'caption',
                  type: 'text',
                  label: 'وصف مختصر للمرفق',
                },
              ],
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
                  label: 'فيديوهات مرتبطة',
                  admin: {
                    description: 'ربط هذا التسجيل الصوتي بالفيديو أو الكلمة المرئية المقابلة له.',
                  },
                },
                {
                  name: 'relatedPosts',
                  type: 'relationship',
                  relationTo: 'posts',
                  hasMany: true,
                  label: 'مقالات ونصوص مرتبطة',
                  admin: {
                    description: 'ربط التسجيل بنص الخطبة أو المقال المكتوب.',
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
                  name: 'relatedAudio',
                  type: 'relationship',
                  relationTo: 'audio',
                  hasMany: true,
                  label: 'صوتيات ذات صلة',
                  filterOptions: ({ id }) =>
                    id
                      ? {
                          id: {
                            not_in: [id],
                          },
                        }
                      : true,
                },
                {
                  name: 'linkedGalleries',
                  type: 'join',
                  label: 'التغطيات المصورة المرتبطة',
                  collection: 'galleries',
                  on: 'relatedAudio',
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
                label: 'عنوان التسجيل في نتائج البحث ومواقع التواصل',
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
                label: 'موجز التسجيل في نتائج البحث',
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
        description: 'يُستخدم لتجميع وترشيح الصوتيات في المناسبات السنوية والمواسم.',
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
      name: 'speaker',
      type: 'text',
      label: 'المتحدث / الملقي',
      admin: {
        position: 'sidebar',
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
      name: 'featured',
      type: 'checkbox',
      label: 'تسجيل مميز في الواجهة',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'legacyPostId',
      type: 'number',
      index: true,
      admin: {
        hidden: true,
      },
    },
    {
      name: 'legacySlug',
      type: 'text',
      index: true,
      admin: {
        hidden: true,
      },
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
      ensureAudioSlug,
      computeVideoDates,
      formatVideoDuration,
      sanitizeMetaDescriptionBeforeChange,
    ],
    afterChange: [revalidateAudio],
    afterDelete: [revalidateAudioDelete],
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
