import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

import { authenticated } from '../../../../core/access/authenticated'
import { authenticatedOrPublished } from '../../../../core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '../../../../core/access/isAdminOrEditor'
import { toVideoSeriesSlug } from '../../lib/videoSlug'
import { ensureSeriesSlug } from './hooks/ensureSeriesSlug'
import { revalidateDelete, revalidateSeries } from './hooks/revalidateSeries'
import { sanitizeMetaDescriptionBeforeChange } from '../../../../core/hooks/sanitizeMetaDescription'
import { generatePreviewPath } from '../../../../core/seo/generatePreviewPath'

export const VideoSeries: CollectionConfig<'video-series'> = {
  slug: 'video-series',
  typescript: {
    interface: 'VideoSeries',
  },
  labels: {
    singular: 'سلسلة مرئية',
    plural: 'السلاسل المرئية وقوائم التشغيل',
  },
  defaultSort: 'displayOrder',
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: authenticatedOrPublished,
    update: isAdminOrEditor,
  },
  admin: {
    group: 'المكتبة المرئية',
    useAsTitle: 'title',
    defaultColumns: ['coverImage', 'title', 'totalEpisodes', 'year', 'hijriYear', 'featured', '_status'],
    listSearchableFields: ['title', 'slug', 'description'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug:
            typeof data?.slug === 'string' && data.slug
              ? data.slug
              : data?.id != null
                ? String(data.id)
                : '',
          collection: 'video-series',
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
        collection: 'video-series',
        req,
      }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان السلسلة / قائمة التشغيل',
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
          label: 'بيانات السلسلة',
          fields: [
            {
              name: 'description',
              type: 'textarea',
              label: 'نبذة عن السلسلة ومحاورها',
              admin: {
                description: 'شرح موجز لأهمية السلسلة وموضوعاتها والمناسبة التي قيلت فيها.',
              },
            },
            {
              name: 'coverImage',
              type: 'upload',
              relationTo: 'media',
              label: 'صورة الغلاف / البانر',
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/ThumbnailCell',
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
                description: 'صورة تعريفية عالية الجودة للسلسلة بنسبة 16:9 أو 2:3.',
              },
            },
            {
              name: 'videos',
              type: 'join',
              label: 'الحلقات المندرجة تحت السلسلة',
              collection: 'videos',
              on: 'series',
              admin: {
                allowCreate: true,
                defaultColumns: ['episodeNumber', 'title', 'durationFormatted', 'publishedAt'],
              },
            },
            {
              name: 'totalEpisodes',
              type: 'number',
              label: 'إجمالي الحلقات',
              virtual: true,
              admin: {
                readOnly: true,
                position: 'sidebar',
                description: 'عدد الحلقات المنشورة ضمن هذه السلسلة.',
              },
              hooks: {
                afterRead: [
                  async ({ data, req }) => {
                    if (!data?.id) return 0
                    try {
                      const count = await req.payload.count({
                        collection: 'videos',
                        where: {
                          series: { equals: data.id },
                        },
                      })
                      return count.totalDocs
                    } catch {
                      return 0
                    }
                  },
                ],
              },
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
                label: 'عنوان السلسلة في نتائج البحث ومواقع التواصل',
              },
            }),
            MetaImageField({
              relationTo: 'media',
              overrides: {
                label: 'صورة مخصصة للمشاركة',
                admin: {
                  components: {
                    Field: '@/core/admin/MediaLibrary/MediaPickerField',
                  },
                },
              },
            }),
            MetaDescriptionField({
              overrides: {
                label: 'وصف السلسلة في نتائج البحث',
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
      slugify: ({ valueToSlugify }) => toVideoSeriesSlug(String(valueToSlugify || '')),
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط'
        }
        return field
      },
    }),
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
      name: 'year',
      type: 'number',
      label: 'السنة الميلادية',
      admin: {
        position: 'sidebar',
        description: 'مثال: 2021',
      },
    },
    {
      name: 'hijriYear',
      type: 'number',
      label: 'السنة الهجرية',
      admin: {
        position: 'sidebar',
        description: 'مثال: 1442',
      },
    },
    {
      name: 'occasion',
      type: 'select',
      label: 'المناسبة المرتبطة',
      admin: {
        position: 'sidebar',
      },
      options: [
        { label: 'شهر رمضان المبارك', value: 'ramadan' },
        { label: 'ليلة القدر المباركة', value: 'laylat_al_qadr' },
        { label: 'موسم عاشوراء / محرم الحرام', value: 'ashura' },
        { label: 'أربعين الإمام الحسين (ع)', value: 'arbaeen' },
        { label: 'عيد الغدير الأغر', value: 'ghadeer' },
        { label: 'عيد الفطر المبارك', value: 'eid_fitr' },
        { label: 'عيد الأضحى المبارك', value: 'eid_adha' },
        { label: 'المولد النبوي الشريف', value: 'prophet_birthday' },
        { label: 'مواليد ووفيات أهل البيت (ع)', value: 'aimmah_occasions' },
        { label: 'ذكرى انطلاق ثورة 14 فبراير', value: 'feb14' },
        { label: 'يوم القدس العالمي', value: 'quds_day' },
        { label: 'مؤتمرات وندوات علمية', value: 'scholarly_conferences' },
        { label: 'محاضرات عامة ودروس', value: 'general_lectures' },
        { label: 'مواقف وبيانات مرئية', value: 'statements_stands' },
        { label: 'أخرى', value: 'other' },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'سلسلة مميزة في الواجهة',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'displayOrder',
      type: 'number',
      label: 'ترتيب العرض',
      defaultValue: 0,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'رقم لترتيب ظهور السلاسل (الأصغر يظهر أولاً).',
      },
    },
  ],
  hooks: {
    beforeChange: [ensureSeriesSlug, sanitizeMetaDescriptionBeforeChange],
    afterChange: [revalidateSeries],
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
