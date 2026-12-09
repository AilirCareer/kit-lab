import type { CollectionSlug, Field, GroupField } from 'payload'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import deepMerge from '@/core/utilities/deepMerge'

export type LinkAppearances = 'default' | 'outline'

export const appearanceOptions: Record<LinkAppearances, { label: string; value: string }> = {
  default: {
    label: tLabel('Default Button', 'زر رئيسي ممتلئ'),
    value: 'default',
  },
  outline: {
    label: tLabel('Outline Button', 'زر بإطار خارجي'),
    value: 'outline',
  },
}

const referenceCollections: CollectionSlug[] = [
  'pages',
  'posts',
  ...(siteConfig.features.modules.books ? (['books'] as unknown as CollectionSlug[]) : []),
]

type LinkType = (options?: {
  appearances?: LinkAppearances[] | false
  disableLabel?: boolean
  overrides?: Partial<GroupField>
}) => Field

export const link: LinkType = ({ appearances, disableLabel = false, overrides = {} } = {}) => {
  const linkResult: GroupField = {
    name: 'link',
    label: tLabel('Link', 'الرابط'),
    type: 'group',
    admin: {
      hideGutter: true,
    },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'type',
            label: tLabel('Link Type', 'نوع الرابط'),
            type: 'radio',
            admin: {
              layout: 'horizontal',
              width: '50%',
            },
            defaultValue: 'reference',
            options: [
              {
                label: tLabel('Internal link', 'رابط داخلي'),
                value: 'reference',
              },
              {
                label: tLabel('Custom URL', 'رابط خارجي مخصص'),
                value: 'custom',
              },
            ],
          },
          {
            name: 'newTab',
            type: 'checkbox',
            admin: {
              style: {
                alignSelf: 'flex-end',
              },
              width: '50%',
            },
            label: tLabel('Open in new tab', 'فتح في علامة تبويب جديدة'),
          },
        ],
      },
    ],
  }

  const linkTypes: Field[] = [
    {
      name: 'reference',
      type: 'relationship',
      admin: {
        condition: (_, siblingData) => siblingData?.type === 'reference',
      },
      label: tLabel('Document to link to', 'المستند المرتبط'),
      relationTo: referenceCollections,
      required: true,
    },
    {
      name: 'url',
      type: 'text',
      admin: {
        condition: (_, siblingData) => siblingData?.type === 'custom',
      },
      label: tLabel('Custom URL', 'عنوان الرابط (URL)'),
      required: true,
    },
  ]

  if (!disableLabel) {
    linkResult.fields.push({
      type: 'row',
      fields: [
        ...linkTypes,
        {
          name: 'label',
          type: 'text',
          admin: {
            width: '50%',
          },
          label: tLabel('Label', 'نص الرابط الظاهر'),
          required: true,
        },
      ],
    })
  } else {
    linkResult.fields = [...linkResult.fields, ...linkTypes]
  }

  if (appearances !== false) {
    let appearanceOptionsToUse = [appearanceOptions.default, appearanceOptions.outline]

    if (appearances) {
      appearanceOptionsToUse = appearances.map((appearance) => appearanceOptions[appearance])
    }

    linkResult.fields.push({
      name: 'appearance',
      label: tLabel('Appearance', 'مظهر الزر'),
      type: 'select',
      admin: {
        description: tLabel(
          'Choose how the link should be rendered.',
          'اختر الشكل البصري لظهور الرابط أو الزر.',
        ),
      },
      defaultValue: 'default',
      options: appearanceOptionsToUse,
    })
  }

  return deepMerge(linkResult, overrides)
}
