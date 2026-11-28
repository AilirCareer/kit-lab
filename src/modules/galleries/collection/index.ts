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
import { toArabicSlug } from '../../../core/utilities/postPath'
import { sanitizeMetaDescriptionBeforeChange } from '../../../core/hooks/sanitizeMetaDescription'
import { OCCASIONS_OPTIONS } from '../../videos/Collections/Videos/constants'
import { computeVideoDates } from '../../videos/Collections/Videos/hooks/computeVideoDates'
import { ensureGallerySlug, syncGalleryPhotoCount } from './hooks/ensureGallerySlug'
import { revalidateGallery, revalidateGalleryDelete } from './hooks/revalidateGallery'
import { generatePreviewPath } from '../../../core/seo/generatePreviewPath'

export const Galleries: CollectionConfig<'galleries'> = {
  slug: 'galleries',
  typescript: {
    interface: 'Gallery',
  },
  labels: {
    singular: 'تغطية مصورة',
    plural: 'التغطيات المصورة',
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
            req.payload.count({ collection: 'galleries', req }),
            req.payload.count({
              collection: 'galleries',
              where: { _status: { equals: 'published' } },
              req,
            }),
            req.payload.count({
              collection: 'galleries',
              where: { _status: { equals: 'draft' } },
              req,
            }),
            req.payload.count({
              collection: 'galleries',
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
          req.payload.logger.error(`Failed to fetch galleries stats: ${err.message}`)
          return Response.json({ error: 'Failed to fetch galleries stats' }, { status: 500 })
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
    coverageType: true,
    photoCount: true,
    publishedAt: true,
    hijriDate: true,
    occasion: true,
    excerpt: true,
    location: true,
    meta: {
      image: true,
      description: true,
    },
  },
  admin: {
    group: 'التغطيات المصورة',
    useAsTitle: 'title',
    components: {
      beforeListTable: ['@/modules/galleries/admin/GalleriesStatsFilter'],
    },
    defaultColumns: [
      'coverImage',
      'title',
      'coverageType',
      'photoCount',
      'contentBundle',
      'publishedAt',
      '_status',
    ],
    listSearchableFields: ['title', 'slug', 'excerpt', 'location'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug:
            typeof data?.slug === 'string' && data.slug
              ? data.slug
              : data?.id != null
                ? String(data.id)
                : '',
          collection: 'galleries',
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
        collection: 'galleries',
        req,
      }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان التغطية المصورة',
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
          label: 'بيانات التغطية والصور',
          fields: [
            {
              name: 'coverImage',
              type: 'upload',
              relationTo: 'media',
              label: 'صورة الغلاف الرئيسية',
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/ThumbnailCell',
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                custom: {
                  pickerFilter: 'image',
                },
                description: 'الصورة الرئيسية التي تمثّل التغطية المصورة في القوائم والبطاقات.',
              },
            },
            {
              name: 'excerpt',
              type: 'textarea',
              label: 'نبذة موجزة عن التغطية',
              admin: {
                description: 'وصف قصير يظهر في بطاقات التغطيات المصورة ونتائج البحث.',
              },
            },
            {
              name: 'description',
              type: 'richText',
              label: 'تفاصيل التغطية',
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
              name: 'photos',
              type: 'array',
              label: 'صور التغطية',
              labels: {
                singular: 'صورة',
                plural: 'صور التغطية',
              },
              admin: {
                description: 'أضف صور التغطية ورتّبها بالسحب والإفلات مع تعليق اختياري لكل صورة.',
              },
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                  label: 'الصورة',
                  admin: {
                    components: {
                      Field: '@/core/admin/MediaLibrary/MediaPickerField',
                    },
                    custom: {
                      pickerFilter: 'image',
                    },
                  },
                },
                {
                  name: 'caption',
                  type: 'text',
                  label: 'التعليق على الصورة (اختياري)',
                },
                {
                  name: 'photographer',
                  type: 'text',
                  label: 'المصوّر / المصدر (اختياري)',
                },
              ],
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
              type: 'collapsible',
              label: 'إدارة العلاقات التفصيلية (عرض الجدول المتقدم)',
              admin: {
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'relatedPosts',
                  type: 'relationship',
                  relationTo: 'posts',
                  hasMany: true,
                  label: 'مقالات ونصوص مرتبطة',
                  admin: {
                    description: 'ربط التغطية بنص الكلمة أو الخبر المكتوب في قسم المقالات.',
                  },
                },
                {
                  name: 'relatedVideos',
                  type: 'relationship',
                  relationTo: 'videos',
                  hasMany: true,
                  label: 'فيديوهات مرتبطة',
                  admin: {
                    description: 'ربط التغطية بالفيديو أو التسجيل المرئي لنفس الفعالية.',
                  },
                },
                {
                  name: 'relatedAudio',
                  type: 'relationship',
                  relationTo: 'audio',
                  hasMany: true,
                  label: 'تسجيلات صوتية مرتبطة',
                  admin: {
                    description: 'ربط التغطية بالتسجيل الصوتي في المكتبة الصوتية.',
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
                  name: 'relatedGalleries',
                  type: 'relationship',
                  relationTo: 'galleries',
                  hasMany: true,
                  label: 'تغطيات مصورة ذات صلة',
                  filterOptions: ({ id }) =>
                    id
                      ? {
                          id: {
                            not_in: [id],
                          },
                        }
                      : true,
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
                label: 'عنوان التغطية في نتائج البحث ومواقع التواصل',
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
                label: 'موجز التغطية في نتائج البحث',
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
      slugify: ({ valueToSlugify }) => {
        const s = toArabicSlug(String(valueToSlugify || ''))
        return !s || s === 'مقال' ? 'تغطية' : s
      },
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط'
        }
        return field
      },
    }),
    // SIDEBAR FIELDS
    {
      name: 'coverageType',
      type: 'select',
      label: 'نوع التغطية',
      defaultValue: 'events_occasions',
      options: [
        { label: 'الكلمات والأنشطة', value: 'speeches_activities' },
        { label: 'خطب الجمعة', value: 'friday_prayers' },
        { label: 'سلسلة الدروس', value: 'lectures_series' },
        { label: 'فعاليات ومناسبات', value: 'events_occasions' },
        { label: 'تصاميم ومطبوعات', value: 'designs' },
        { label: 'أرشيف وسيرة مصورة', value: 'archive' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'photoCount',
      type: 'number',
      label: 'عدد الصور',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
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
        description: 'يُستخدم لتجميع وترشيح التغطيات المصورة في المناسبات والمواسم.',
      },
      options: OCCASIONS_OPTIONS,
    },
    {
      name: 'location',
      type: 'text',
      label: 'المكان (اختياري)',
      admin: {
        position: 'sidebar',
      },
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
      name: 'featured',
      type: 'checkbox',
      label: 'تغطية مميزة في الواجهة',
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
      ensureGallerySlug,
      syncGalleryPhotoCount,
      computeVideoDates,
      sanitizeMetaDescriptionBeforeChange,
    ],
    afterChange: [revalidateGallery],
    afterDelete: [revalidateGalleryDelete],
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
