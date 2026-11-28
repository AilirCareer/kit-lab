import type { CollectionConfig } from 'payload'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { slugField } from 'payload'

import { siteConfig } from '../../config/site.config'
import { anyone } from '../../core/access/anyone'
import { authenticated } from '../../core/access/authenticated'
import { isAdminOrEditor } from '../../core/access/isAdminOrEditor'
import { tLabel } from '../../core/i18n'
import { revalidateCategory, revalidateDelete } from './hooks/revalidateCategory'

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: {
    singular: tLabel('Category', 'تصنيف'),
    plural: tLabel('Categories', 'تصنيفات المحتوى'),
  },
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: anyone,
    update: isAdminOrEditor,
  },
  admin: {
    group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'parent', 'postCount', 'layout', 'updatedAt'],
    listSearchableFields: ['title', 'slug'],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: tLabel('Title', 'اسم التصنيف'),
      required: true,
    },
    {
      name: 'postCount',
      type: 'number',
      label: tLabel('Post Count', 'عدد المقالات / المحتوى'),
      virtual: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: tLabel(
          'Total items assigned to this category.',
          'إجمالي المقالات والمواد المندرجة تحت هذا التصنيف.',
        ),
      },
      hooks: {
        afterRead: [
          async ({ data, req }) => {
            if (!data?.id) return 0
            try {
              const postsResult = await req.payload.count({
                collection: 'posts',
                where: { categories: { in: [data.id] } },
              })
              if (!siteConfig.features.modules.microPosts) {
                return postsResult.totalDocs || 0
              }
              const tweetsResult = await req.payload.count({
                collection: 'tweets' as any,
                where: { categories: { in: [data.id] } },
              })
              return (postsResult.totalDocs || 0) + (tweetsResult.totalDocs || 0)
            } catch {
              return 0
            }
          },
        ],
      },
    },
    {
      name: 'posts',
      type: 'join',
      label: tLabel('Posts in Category', 'المقالات المرتبطة بالقسم'),
      collection: 'posts',
      on: 'categories',
      admin: {
        allowCreate: false,
        defaultColumns: ['title', 'slug', 'updatedAt'],
      },
    },
    ...(siteConfig.features.modules.microPosts
      ? [
          {
            name: 'tweets',
            type: 'join' as const,
            label: tLabel('Micro-posts', 'التدوينات والتغريدات المرتبطة'),
            collection: 'tweets' as any,
            on: 'categories',
            admin: {
              allowCreate: false,
              defaultColumns: ['title', 'platform', 'publishedAt'],
            },
          },
        ]
      : []),
    {
      name: 'description',
      type: 'textarea',
      label: 'وصف التصنيف',
      admin: {
        description: 'وصف موجز يظهر في محركات البحث وفي رأس صفحة التصنيف.',
      },
    },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      label: 'صورة البانر الرأسي للقسم',
      admin: {
        description: 'صورة مميزة تظهر كخلفية أو بانر في أعلى صفحة القسم.',
        components: {
          Field: '@/core/admin/MediaLibrary/MediaPickerField',
        },
      },
    },
    {
      name: 'layout',
      type: 'select',
      label: 'تخطيط صفحة القسم',
      defaultValue: 'default',
      options: [
        { label: 'قياسي (عرض شبكي افتراضي)', value: 'default' },
        { label: 'مجلة (تصميم تحريري موسّع)', value: 'magazine' },
        { label: 'بوابة شاملة (أقسام وتفريعات)', value: 'hub' },
      ],
      admin: {
        description: 'القالب المعتمد لعرض صفحة التصنيف (يُتجاوز تلقائياً في حال ربط صفحة مخصصة أدناه).',
      },
    },
    {
      name: 'showSubcategories',
      type: 'checkbox',
      label: 'إظهار التصنيفات الفرعية في صفحة القسم',
      defaultValue: true,
      admin: {
        description: 'يعرض شريط الأقسام الفرعية التابعة لهذا التصنيف في أعلى الصفحة.',
      },
    },
    {
      name: 'customPage',
      type: 'relationship',
      relationTo: 'pages',
      label: 'صفحة مخصصة بديلة',
      admin: {
        description: 'اختياري — عند تحديد صفحة ثابتة هنا، سيتم عرضها بدلاً من التخطيط القياسي للقسم.',
      },
    },
    slugField({
      position: undefined,
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط المختصر'
        }
        return field
      },
    }),
    {
      name: 'meta',
      type: 'group',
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
            label: 'عنوان التصنيف في نتائج البحث',
          },
        }),
        MetaImageField({
          relationTo: 'media',
          overrides: {
            label: 'صورة المشاركة في الشبكات الاجتماعية',
            admin: {
              components: {
                Field: '@/core/admin/MediaLibrary/MediaPickerField',
              },
            },
          },
        }),
        MetaDescriptionField({
          overrides: {
            label: 'وصف التصنيف في نتائج البحث',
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
  hooks: {
    afterChange: [revalidateCategory],
    afterDelete: [revalidateDelete],
  },
}
