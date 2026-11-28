import type { CollectionConfig, Tab } from 'payload'

import { siteConfig } from '@/config/site.config'
import { anyone } from '../../../core/access/anyone'
import { authenticated } from '../../../core/access/authenticated'
import { isAdminOrEditor } from '../../../core/access/isAdminOrEditor'
import { tLabel } from '../../../core/i18n'
import { revalidateBundleMembers } from '../lib/revalidateBundle'
import { OCCASIONS_OPTIONS } from '../../videos/Collections/Videos/constants'

const moduleTabs: Tab[] = [
  {
    label: tLabel('Posts', 'المقالات'),
    fields: [
      {
        name: 'posts',
        type: 'join',
        collection: 'posts',
        on: 'contentBundle',
        label: tLabel('Linked Posts', 'المقالات المرتبطة بهذا الملف'),
        admin: {
          allowCreate: true,
          defaultColumns: ['title', 'publishedAt', '_status'],
        },
      },
    ],
  },
  ...(siteConfig.features.modules.videos
    ? [
        {
          label: tLabel('Videos', 'الفيديوهات'),
          fields: [
            {
              name: 'videos',
              type: 'join' as const,
              collection: 'videos' as any,
              on: 'contentBundle',
              label: tLabel('Linked Videos', 'الفيديوهات المرتبطة بهذا الملف'),
              admin: {
                allowCreate: true,
                defaultColumns: ['title', 'durationFormatted', 'publishedAt', '_status'],
              },
            },
          ],
        },
      ]
    : []),
  ...(siteConfig.features.modules.audio
    ? [
        {
          label: tLabel('Audio', 'الصوتيات'),
          fields: [
            {
              name: 'audio',
              type: 'join' as const,
              collection: 'audio' as any,
              on: 'contentBundle',
              label: tLabel('Linked Audio', 'التسجيلات الصوتية المرتبطة بهذا الملف'),
              admin: {
                allowCreate: true,
                defaultColumns: ['title', 'durationFormatted', 'publishedAt', '_status'],
              },
            },
          ],
        },
      ]
    : []),
  ...(siteConfig.features.modules.galleries
    ? [
        {
          label: tLabel('Galleries', 'التغطيات المصورة'),
          fields: [
            {
              name: 'galleries',
              type: 'join' as const,
              collection: 'galleries' as any,
              on: 'contentBundle',
              label: tLabel('Linked Galleries', 'التغطيات المصورة المرتبطة بهذا الملف'),
              admin: {
                allowCreate: true,
                defaultColumns: ['title', 'photoCount', 'publishedAt', '_status'],
              },
            },
          ],
        },
      ]
    : []),
  ...(siteConfig.features.modules.books
    ? [
        {
          label: tLabel('Books', 'الكتب والإصدارات'),
          fields: [
            {
              name: 'books',
              type: 'join' as const,
              collection: 'books' as any,
              on: 'contentBundle',
              label: tLabel('Linked Books', 'الكتب المرتبطة بهذا الملف'),
              admin: {
                allowCreate: true,
                defaultColumns: ['title', 'updatedAt'],
              },
            },
          ],
        },
      ]
    : []),
]

export const ContentBundles: CollectionConfig<'content-bundles'> = {
  slug: 'content-bundles',
  typescript: {
    interface: 'ContentBundle',
  },
  labels: {
    singular: 'ملف / فعالية مرتبطة',
    plural: 'الملفات والفعاليات المرتبطة',
  },
  defaultSort: '-updatedAt',
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: anyone,
    update: isAdminOrEditor,
  },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        if (!req.context?.disableRevalidate && doc?.id != null) {
          await revalidateBundleMembers(req.payload, doc.id, req)
        }
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (!req.context?.disableRevalidate && doc?.id != null) {
          await revalidateBundleMembers(req.payload, doc.id, req)
        }
      },
    ],
  },
  admin: {
    group: 'المحتوى والتحرير',
    useAsTitle: 'title',
    defaultColumns: ['title', 'bundleSummary', 'occasion', 'eventDate', 'updatedAt'],
    listSearchableFields: ['title', 'description'],
    description:
      'ملفات وفعاليات تجمع المقالات والفيديوهات والصوتيات والتغطيات المصورة والكتب المرتبطة ببعضها تلقائياً.',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'عنوان الملف / الفعالية',
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/TitleCell',
        },
      },
    },
    {
      name: 'bundleSummary',
      type: 'text',
      virtual: true,
      label: 'المواد المرتبطة',
      admin: {
        hidden: true,
        components: {
          Cell: '@/core/admin/TableCells/ConnectionsCell',
        },
      },
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'نبذة عن الملف أو الفعالية (اختياري)',
    },
    {
      type: 'tabs',
      tabs: moduleTabs,
    },
    {
      name: 'eventDate',
      type: 'date',
      label: 'تاريخ الفعالية / الحدث',
      admin: {
        position: 'sidebar',
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
    },
    {
      name: 'occasion',
      type: 'select',
      label: 'المناسبة المرتبطة',
      options: OCCASIONS_OPTIONS,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'autoCreated',
      type: 'checkbox',
      label: 'أُنشئ تلقائياً عبر الربط السريع',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
}
