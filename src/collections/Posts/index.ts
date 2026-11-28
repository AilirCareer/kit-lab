import type { CollectionConfig, Field, PayloadRequest, Tab } from 'payload'
import {
  BlocksFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
} from '@payloadcms/plugin-seo/fields'
import { slugField } from 'payload'

import { siteConfig } from '@/config/site.config'
import { Banner } from '@/blocks/core/Banner/config'
import { Code } from '@/blocks/core/Code/config'
import { MediaBlock } from '@/blocks/core/MediaBlock/config'
import { authenticated } from '@/core/access/authenticated'
import { authenticatedOrPublished } from '@/core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '@/core/access/isAdminOrEditor'
import {
  ensurePostNumericPathAfterChange,
  ensurePostPathSlug,
  uniquifyPostSlugField,
} from '@/core/hooks/ensurePostPathSlug'
import { populateAuthors } from '@/core/hooks/populateAuthors'
import {
  sanitizeMetaDescriptionAfterRead,
  sanitizeMetaDescriptionBeforeChange,
} from '@/core/hooks/sanitizeMetaDescription'
import { tLabel } from '@/core/i18n'
import { generatePreviewPath } from '@/core/seo/generatePreviewPath'
import { buildPostPathSlug, postDateSegments } from '@/core/utilities/postPath'
import { revalidateDelete, revalidatePost } from './hooks/revalidatePost'

const useDateIdSlug = siteConfig.features.postSlugStrategy === 'date-id'
const modules = siteConfig.features.modules

const relatedModuleJoins: Field[] = [
  ...(modules.audio
    ? [
        {
          name: 'linkedAudio',
          type: 'join' as const,
          label: tLabel('Linked Audio', 'التسجيلات الصوتية المرتبطة'),
          collection: 'audio' as any,
          on: 'relatedPosts',
          admin: {
            allowCreate: true,
            defaultColumns: ['title', 'durationFormatted', 'publishedAt'],
          },
        },
      ]
    : []),
  ...(modules.videos
    ? [
        {
          name: 'linkedVideos',
          type: 'join' as const,
          label: tLabel('Linked Videos', 'الفيديوهات المرتبطة'),
          collection: 'videos' as any,
          on: 'relatedPosts',
          admin: {
            allowCreate: true,
            defaultColumns: ['title', 'durationFormatted', 'publishedAt'],
          },
        },
      ]
    : []),
  ...(modules.galleries
    ? [
        {
          name: 'linkedGalleries',
          type: 'join' as const,
          label: tLabel('Linked Galleries', 'التغطيات المصورة المرتبطة'),
          collection: 'galleries' as any,
          on: 'relatedPosts',
          admin: {
            allowCreate: true,
            defaultColumns: ['title', 'photoCount', 'publishedAt'],
          },
        },
      ]
    : []),
]

const relatedContentTab: Tab = {
  label: tLabel('Related Content', 'المحتوى المرتبط'),
  fields: [
    ...(modules.contentBundles
      ? [
          {
            name: 'linkedContentPanel',
            type: 'ui' as const,
            admin: {
              components: {
                Field: '@/modules/content-bundles/admin/LinkedContentPanel',
              },
            },
          },
        ]
      : []),
    {
      type: 'collapsible',
      label: tLabel('Direct Relationships', 'إدارة العلاقات التفصيلية'),
      admin: {
        initCollapsed: true,
      },
      fields: [
        {
          name: 'relatedPosts',
          type: 'relationship',
          label: tLabel('Related Posts', 'مقالات ذات صلة'),
          filterOptions: ({ id }) => ({
            id: { not_in: [id] },
          }),
          hasMany: true,
          relationTo: 'posts',
        },
        ...relatedModuleJoins,
      ],
    },
  ],
}

export const Posts: CollectionConfig<'posts'> = {
  slug: 'posts',
  labels: {
    singular: tLabel('Post', 'مقال'),
    plural: tLabel('Posts', 'المقالات والأخبار'),
  },
  defaultSort: '-publishedAt',
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: authenticatedOrPublished,
    update: isAdminOrEditor,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    publishedAt: true,
    categories: true,
    heroImage: true,
    meta: {
      image: true,
      description: true,
    },
  },
  endpoints: [
    {
      path: '/stats',
      method: 'get',
      handler: async (req: PayloadRequest) => {
        if (!req.user) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        try {
          const [total, published, draft, linked] = await Promise.all([
            req.payload.count({ collection: 'posts', req }),
            req.payload.count({
              collection: 'posts',
              where: { _status: { equals: 'published' } },
              req,
            }),
            req.payload.count({
              collection: 'posts',
              where: { _status: { equals: 'draft' } },
              req,
            }),
            modules.contentBundles
              ? req.payload.count({
                  collection: 'posts',
                  where: { contentBundle: { exists: true } } as any,
                  req,
                })
              : Promise.resolve({ totalDocs: 0 }),
          ])

          return Response.json({
            all: total.totalDocs,
            published: published.totalDocs,
            draft: draft.totalDocs,
            linked: linked.totalDocs,
          })
        } catch (err: any) {
          req.payload.logger.error(`Failed to fetch post stats: ${err?.message || err}`)
          return Response.json({ error: 'Failed to fetch post stats' }, { status: 500 })
        }
      },
    },
  ],
  admin: {
    group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
    components: {
      beforeListTable: ['@/core/admin/PostStatsFilter'],
    },
    defaultColumns: [
      'heroImage',
      'title',
      'categories',
      ...(modules.contentBundles ? ['contentBundle'] : []),
      'publishedAt',
      '_status',
    ],
    listSearchableFields: ['title', 'slug'],
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: data?.slug,
          collection: 'posts',
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: data?.slug as string,
        collection: 'posts',
        req,
      }),
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: tLabel('Title', 'عنوان المقال / الخبر'),
      required: true,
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
          label: tLabel('Content', 'المحتوى والنص'),
          fields: [
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              label: tLabel('Featured Image', 'الصورة البارزة'),
              admin: {
                components: {
                  Cell: '@/core/admin/TableCells/ThumbnailCell',
                  Field: '@/core/admin/MediaLibrary/MediaPickerField',
                },
              },
            },
            {
              name: 'content',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ rootFeatures }) => [
                  ...rootFeatures,
                  HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                  BlocksFeature({ blocks: [Banner, Code, MediaBlock] }),
                  FixedToolbarFeature(),
                  InlineToolbarFeature(),
                  HorizontalRuleFeature(),
                ],
              }),
              label: false,
              required: true,
            },
            ...(modules.arabicEditorial
              ? [
                  {
                    name: 'tocEditor',
                    type: 'ui' as const,
                    admin: {
                      components: {
                        Field: '@/modules/arabic-editorial/admin/TocEditor',
                      },
                    },
                  },
                ]
              : []),
          ],
        },
        relatedContentTab,
        {
          name: 'meta',
          label: tLabel('SEO & Social', 'محركات البحث والمشاركة'),
          fields: [
            {
              name: 'seoPreview',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/core/admin/SeoLivePreview',
                },
              },
            },
            MetaTitleField({
              hasGenerateFn: true,
              overrides: {
                label: tLabel('Meta Title', 'عنوان المقال في نتائج البحث'),
              },
            }),
            MetaDescriptionField({
              overrides: {
                label: tLabel('Meta Description', 'موجز المقال ومقتطف البحث'),
              },
            }),
            MetaImageField({
              relationTo: 'media',
              overrides: {
                label: tLabel('Social Share Image', 'صورة مخصصة للمشاركة'),
                admin: {
                  components: {
                    Field: '@/core/admin/MediaLibrary/MediaPickerField',
                  },
                },
              },
            }),
          ],
        },
      ],
    },
    {
      name: 'categories',
      type: 'relationship',
      label: tLabel('Categories', 'التصنيفات'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/CategoriesCell',
        },
        position: 'sidebar',
      },
      hasMany: true,
      relationTo: 'categories',
    },
    ...(modules.contentBundles
      ? [
          {
            name: 'contentBundle',
            type: 'relationship' as const,
            relationTo: 'content-bundles' as any,
            label: tLabel('Content Bundle', 'المحتوى المرتبط'),
            index: true,
            admin: {
              hidden: true,
              components: {
                Cell: '@/core/admin/TableCells/ConnectionsCell',
              },
            },
          },
        ]
      : []),
    {
      name: 'publishedAt',
      type: 'date',
      label: tLabel('Published Date', 'تاريخ النشر'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
        date: {
          pickerAppearance: 'dayAndTime',
        },
        position: 'sidebar',
      },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) => {
            if (siblingData._status === 'published' && !value) {
              return new Date()
            }
            return value
          },
        ],
      },
    },
    {
      name: 'authors',
      type: 'relationship',
      label: tLabel('Authors', 'الكاتب / المحرر'),
      defaultValue: ({ user }: any) => (user ? [user.id] : []),
      admin: {
        position: 'sidebar',
        hidden: true,
      },
      hasMany: true,
      relationTo: 'users',
    },
    {
      name: 'populatedAuthors',
      type: 'array',
      access: {
        update: () => false,
      },
      admin: {
        disabled: true,
        readOnly: true,
      },
      fields: [
        { name: 'id', type: 'text' },
        { name: 'name', type: 'text' },
      ],
    },
    useDateIdSlug
      ? slugField({
          slugify: ({ data }) => {
            const record = data as { id?: number | string; publishedAt?: string } | undefined
            if (record?.id != null) {
              return buildPostPathSlug(record.id, record.publishedAt)
            }
            const [year, month, day] = postDateSegments(record?.publishedAt)
            return `${year}/${month}/${day}/pending`
          },
          overrides: (field) => {
            for (const subField of field.fields) {
              if ('name' in subField && subField.name === 'slug' && subField.type === 'text') {
                subField.label = tLabel('Slug', 'الرابط')
                subField.admin = {
                  ...subField.admin,
                  readOnly: true,
                }
                subField.hooks = {
                  ...subField.hooks,
                  beforeChange: [...(subField.hooks?.beforeChange || []), uniquifyPostSlugField],
                }
              }
            }
            return field
          },
        })
      : slugField({
          overrides: (field) => {
            for (const subField of field.fields) {
              if ('name' in subField && subField.name === 'slug') {
                subField.label = tLabel('Slug', 'الرابط')
              }
            }
            return field
          },
        }),
    {
      name: 'legacySlug',
      type: 'text',
      index: true,
      admin: {
        hidden: true,
      },
    },
    {
      name: 'updatedAt',
      type: 'date',
      index: true,
      label: tLabel('Updated At', 'آخر تحديث'),
      admin: {
        disableBulkEdit: true,
        hidden: true,
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
      },
    },
    {
      name: '_status',
      type: 'select',
      label: tLabel('Status', 'الحالة'),
      options: [
        { label: tLabel('Draft', 'مسودة'), value: 'draft' },
        { label: tLabel('Published', 'منشور'), value: 'published' },
      ],
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/StatusBadgeCell',
        },
      },
    },
  ],
  hooks: {
    beforeChange: [
      ...(useDateIdSlug ? [ensurePostPathSlug] : []),
      sanitizeMetaDescriptionBeforeChange,
    ],
    afterChange: [
      ...(useDateIdSlug ? [ensurePostNumericPathAfterChange] : []),
      revalidatePost,
    ],
    afterRead: [sanitizeMetaDescriptionAfterRead, populateAuthors],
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
