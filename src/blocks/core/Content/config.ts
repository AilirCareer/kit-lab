import type { Block, Field } from 'payload'

import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { link } from '@/core/fields/link'

const columnFields: Field[] = [
  {
    name: 'size',
    label: 'عرض العمود',
    type: 'select',
    defaultValue: 'oneThird',
    options: [
      {
        label: 'ثلث العرض (1/3)',
        value: 'oneThird',
      },
      {
        label: 'نصف العرض (1/2)',
        value: 'half',
      },
      {
        label: 'ثلثا العرض (2/3)',
        value: 'twoThirds',
      },
      {
        label: 'العرض الكامل',
        value: 'full',
      },
    ],
  },
  {
    name: 'richText',
    type: 'richText',
    editor: lexicalEditor({
      features: ({ rootFeatures }) => {
        return [
          ...rootFeatures,
          HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
          FixedToolbarFeature(),
          InlineToolbarFeature(),
        ]
      },
    }),
    label: false,
  },
  {
    name: 'enableLink',
    label: 'إضافة رابط في نهاية العمود',
    type: 'checkbox',
  },
  link({
    overrides: {
      admin: {
        condition: (_data, siblingData) => {
          return Boolean(siblingData?.enableLink)
        },
      },
    },
  }),
]

export const Content: Block = {
  slug: 'content',
  interfaceName: 'ContentBlock',
  labels: {
    singular: 'محتوى نصي بأعمدة',
    plural: 'أقسام محتوى نصي',
  },
  fields: [
    {
      name: 'columns',
      label: 'الأعمدة النصية',
      labels: {
        singular: 'عمود نصي',
        plural: 'أعمدة نصية',
      },
      type: 'array',
      admin: {
        initCollapsed: true,
      },
      fields: columnFields,
    },
  ],
}
