import type { Block } from 'payload'
import { postSortField } from '../../portal/shared/sortOptions'

import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

export const Archive: Block = {
  slug: 'archive',
  interfaceName: 'ArchiveBlock',
  fields: [
    {
      name: 'introContent',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [
            ...rootFeatures,
            HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
            FixedToolbarFeature(),
            InlineToolbarFeature(),
          ]
        },
      }),
      label: 'مقدمة الأرشيف النصية',
    },
    {
      name: 'populateBy',
      label: 'طريقة جلب المحتوى',
      type: 'select',
      defaultValue: 'collection',
      options: [
        {
          label: 'تلقائياً حسب القسم والتصنيف',
          value: 'collection',
        },
        {
          label: 'اختيار عناصر فردية يدوياً',
          value: 'selection',
        },
      ],
    },
    {
      name: 'relationTo',
      type: 'select',
      admin: {
        condition: (_, siblingData) => siblingData.populateBy === 'collection',
      },
      defaultValue: 'posts',
      label: 'القسم المراد عرضه',
      options: [
        {
          label: 'المقالات والأخبار',
          value: 'posts',
        },
      ],
    },
    {
      name: 'categories',
      type: 'relationship',
      admin: {
        condition: (_, siblingData) => siblingData.populateBy === 'collection',
      },
      hasMany: true,
      label: 'التصنيفات المراد عرضها',
      relationTo: 'categories',
    },
    {
      name: 'limit',
      type: 'number',
      admin: {
        condition: (_, siblingData) => siblingData.populateBy === 'collection',
        step: 1,
      },
      defaultValue: 10,
      label: 'الحد الأقصى للعناصر',
    },
    postSortField((_, siblingData) => siblingData?.populateBy === 'collection'),
    {
      name: 'selectedDocs',
      type: 'relationship',
      admin: {
        condition: (_, siblingData) => siblingData.populateBy === 'selection',
      },
      hasMany: true,
      label: 'العناصر المختارة',
      relationTo: ['posts'],
    },
  ],
  labels: {
    plural: 'أقسام الأرشيف',
    singular: 'قسم أرشيف',
  },
}
