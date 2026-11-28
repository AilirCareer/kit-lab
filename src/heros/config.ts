import type { Field } from 'payload'

import {
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { linkGroup } from '@/core/fields/linkGroup'

export const hero: Field = {
  name: 'hero',
  type: 'group',
  fields: [
    {
      name: 'type',
      type: 'select',
      defaultValue: 'lowImpact',
      label: 'نمط الترويسة البارزة',
      options: [
        {
          label: 'بدون ترويسة بارزة',
          value: 'none',
        },
        {
          label: 'ترويسة بارزة كبيرة (مع خلفية صورة)',
          value: 'highImpact',
        },
        {
          label: 'ترويسة متوسطة (مع صورة مرفقة)',
          value: 'mediumImpact',
        },
        {
          label: 'ترويسة نصية بسيطة',
          value: 'lowImpact',
        },
      ],
      required: true,
    },
    {
      name: 'richText',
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
      label: 'نص الترويسة',
    },
    linkGroup({
      overrides: {
        maxRows: 2,
      },
    }),
    {
      name: 'media',
      label: 'صورة الترويسة',
      type: 'upload',
      admin: {
        condition: (_, { type } = {}) => ['highImpact', 'mediumImpact'].includes(type),
        components: {
          Field: '@/core/admin/MediaLibrary/MediaPickerField',
        },
      },
      relationTo: 'media',
      required: true,
    },
  ],
  label: false,
}
