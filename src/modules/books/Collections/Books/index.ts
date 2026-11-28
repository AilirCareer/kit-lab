import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

import { anyone } from '../../../../core/access/anyone'
import { authenticated } from '../../../../core/access/authenticated'
import { isAdminOrEditor } from '../../../../core/access/isAdminOrEditor'
import {
  sanitizeMetaDescriptionAfterRead,
  sanitizeMetaDescriptionBeforeChange,
} from '../../../../core/hooks/sanitizeMetaDescription'
import { reorderBooks } from './endpoints/reorder'
import { assignBookDisplayOrder } from './hooks/assignBookDisplayOrder'
import { ensureBookSlug } from './hooks/ensureBookSlug'
import { revalidateBook, revalidateDelete } from './hooks/revalidateBook'
import { toBookTitleSlug } from '../../lib/bookSlug'
import { generatePreviewPath } from '../../../../core/seo/generatePreviewPath'

export const Books: CollectionConfig<'books'> = {
  slug: 'books',
  labels: {
    singular: 'كتاب',
    plural: 'مكتبة الكتب',
  },
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: anyone,
    update: isAdminOrEditor,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    description: true,
    coverImage: true,
    libraryCategories: true,
    displayOrder: true,
    meta: {
      image: true,
      description: true,
    },
  },
  admin: {
    group: 'المكتبة والإصدارات',
    useAsTitle: 'title',
    defaultColumns: ['coverImage', 'title', 'libraryCategories', 'contentBundle', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'description'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: typeof data?.slug === 'string' ? data.slug : '',
          collection: 'books',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: typeof data?.slug === 'string' ? data.slug : '',
        collection: 'books',
        req,
      }),
    components: {
      views: {
        list: {
          Component: '@/modules/books/admin/BookSortView',
        },
      },
    },
  },
  endpoints: [
    {
      path: '/reorder',
      method: 'post',
      handler: reorderBooks,
    },
  ],
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان الكتاب / الإصدار',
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
          label: 'بيانات الكتاب والملفات',
          fields: [
            {
              name: 'description',
              type: 'textarea',
              label: 'وصف الكتاب / النبذة التعريفية',
              admin: {
                description: 'نبذة موجزة أو مقدمة عن موضوع الكتاب وأهم محاوره.',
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
                description:
                  '📸 غلاف الكتاب بدقة عالية. الحجم الموصى به: 600×900 بكسل بنسبة طولية 2:3.',
              },
              index: false,
            },
            {
              name: 'images',
              type: 'array',
              label: 'صفحات / صور مقتطفات الكتاب',
              labels: {
                singular: 'صورة صفحة',
                plural: 'صور الصفحات',
              },
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  label: 'صورة الصفحة',
                  required: true,
                  admin: {
                    components: {
                      Field: '@/core/admin/MediaLibrary/MediaPickerField',
                    },
                  },
                },
              ],
            },
            {
              name: 'bookFile',
              type: 'upload',
              relationTo: 'media',
              label: 'ملف الكتاب الرقمي الكامل',
              admin: {
                description: 'الملف الإلكتروني الكامل للكتاب المتاح للقراءة والتحميل المباشر.',
                custom: {
                  pickerFilter: 'pdf',
                },
                components: {
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
              },
              index: false,
            },
            {
              name: 'libraryCategories',
              type: 'relationship',
              relationTo: 'libraryCategories',
              hasMany: true,
              label: 'تصنيفات المكتبة',
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/CategoriesCell',
                },
              },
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
                  name: 'linkedAudio',
                  type: 'join',
                  label: 'التسجيلات الصوتية المرتبطة',
                  collection: 'audio',
                  on: 'relatedBooks',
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
                  on: 'relatedBooks',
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
                label: 'عنوان الكتاب في نتائج البحث',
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
                label: 'وصف الكتاب في نتائج البحث والمشاركة',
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
      slugify: ({ valueToSlugify }) => toBookTitleSlug(String(valueToSlugify || '')),
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط'
        }
        return field
      },
    }),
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
      name: 'displayOrder',
      type: 'number',
      index: true,
      label: 'ترتيب العرض',
      admin: {
        hidden: true,
        disableBulkEdit: true,
      },
    },
    {
      name: 'updatedAt',
      type: 'date',
      index: true,
      label: 'آخر تحديث',
      admin: {
        disableBulkEdit: true,
        hidden: true,
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
      },
    },
  ],
  hooks: {
    afterChange: [revalidateBook],
    afterDelete: [revalidateDelete],
    beforeChange: [assignBookDisplayOrder, ensureBookSlug, sanitizeMetaDescriptionBeforeChange],
    afterRead: [sanitizeMetaDescriptionAfterRead],
  },
}
