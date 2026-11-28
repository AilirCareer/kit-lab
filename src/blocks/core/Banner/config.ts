import type { Block } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

export const Banner: Block = {
  slug: 'banner',
  labels: {
    singular: 'صندوق تنبيه / ملاحظة',
    plural: 'صناديق التنبيه والملاحظات',
  },
  fields: [
    {
      name: 'style',
      label: 'نوع التنبيه',
      type: 'select',
      defaultValue: 'info',
      options: [
        { label: 'معلومة', value: 'info' },
        { label: 'تحذير', value: 'warning' },
        { label: 'تنبيه هام', value: 'error' },
        { label: 'نجاح / تأكيد', value: 'success' },
      ],
      required: true,
    },
    {
      name: 'content',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
      label: false,
      required: true,
    },
  ],
  interfaceName: 'BannerBlock',
}
