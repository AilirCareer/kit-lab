import type { CollectionConfig } from 'payload'

import { getActiveModuleLayoutBlocks } from '../../config/modules.registry'
import { authenticated } from '../../core/access/authenticated'
import { authenticatedOrPublished } from '../../core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '../../core/access/isAdminOrEditor'
import { Archive } from '../../blocks/core/ArchiveBlock/config'
import { CallToAction } from '../../blocks/core/CallToAction/config'
import { Content } from '../../blocks/core/Content/config'
import { FormBlock } from '../../blocks/core/Form/config'
import { MediaBlock } from '../../blocks/core/MediaBlock/config'
import { FeaturedGrid } from '../../blocks/portal/FeaturedGrid/config'
import { HeroSlider } from '../../blocks/portal/HeroSlider/config'
import { PostSlider } from '../../blocks/portal/PostSlider/config'
import { PostsBlock } from '../../blocks/portal/PostsBlock/config'
import { StatsBlock } from '../../blocks/portal/StatsBlock/config'
import { TickerBlock } from '../../blocks/portal/TickerBlock/config'
import { hero } from '@/heros/config'
import { slugField } from 'payload'
import { tLabel } from '../../core/i18n'
import { populatePublishedAt } from '../../core/hooks/populatePublishedAt'
import { generatePreviewPath } from '../../core/seo/generatePreviewPath'
import { revalidateDelete, revalidatePage } from './hooks/revalidatePage'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

export const Pages: CollectionConfig<'pages'> = {
  slug: 'pages',
  labels: {
    singular: tLabel('Page', 'صفحة'),
    plural: tLabel('Pages', 'الصفحات الثابتة'),
  },
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: authenticatedOrPublished,
    update: isAdminOrEditor,
  },
  defaultPopulate: {
    title: true,
    slug: true,
  },
  admin: {
    group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
    defaultColumns: ['title', 'slug', 'updatedAt'],
    listSearchableFields: ['title', 'slug'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: data?.slug,
          collection: 'pages',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: data?.slug as string,
        collection: 'pages',
        req,
      }),
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'عنوان الصفحة',
      required: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [hero],
          label: 'الترويسة البارزة',
        },
        {
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              label: 'أقسام ومحتويات الصفحة',
              labels: {
                singular: 'قسم محتوى',
                plural: 'أقسام الصفحة',
              },
              blocks: [
                CallToAction,
                Content,
                MediaBlock,
                Archive,
                FormBlock,
                HeroSlider,
                PostSlider,
                FeaturedGrid,
                PostsBlock,
                TickerBlock,
                StatsBlock,
                ...getActiveModuleLayoutBlocks(),
              ],
              required: true,
              admin: {
                initCollapsed: true,
              },
            },
          ],
          label: 'محتوى الصفحة',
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
                label: 'عنوان الصفحة في نتائج البحث',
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
                label: 'وصف الصفحة في نتائج البحث',
              },
            }),
            PreviewField({
              // if the `generateUrl` function is configured
              hasGenerateFn: true,

              // field paths to match the target field for data
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'تاريخ النشر',
      admin: {
        position: 'sidebar',
      },
    },
    slugField({
      overrides: (field) => {
        for (const subField of field.fields) {
          if ('name' in subField && subField.name === 'slug') subField.label = 'الرابط المختصر'
        }
        return field
      },
    }),
  ],
  hooks: {
    afterChange: [revalidatePage],
    beforeChange: [populatePublishedAt],
    afterDelete: [revalidateDelete],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100, // We set this interval for optimal live preview
      },
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}
