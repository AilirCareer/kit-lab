import type { CollectionConfig, PayloadRequest } from 'payload'

import { authenticated } from '../../../core/access/authenticated'
import { authenticatedOrPublished } from '../../../core/access/authenticatedOrPublished'
import { isAdminOrEditor } from '../../../core/access/isAdminOrEditor'
import { tLabel } from '../../../core/i18n'
import { tweetBeforeChange } from './hooks/beforeChange'

export const Tweets: CollectionConfig<any> = {
  slug: 'tweets',
  labels: {
    singular: tLabel('Micro-post', 'تدوينة'),
    plural: tLabel('Micro-posts', 'التدوينات والتغريدات'),
  },
  defaultSort: '-publishedAt',
  access: {
    create: authenticated,
    delete: isAdminOrEditor,
    read: authenticatedOrPublished,
    update: isAdminOrEditor,
  },
  admin: {
    group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
    useAsTitle: 'title',
    components: {
      beforeListTable: ['@/modules/micro-posts/admin/TweetStatsFilter'],
    },
    defaultColumns: ['title', 'categories', 'platform', 'publishedAt', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'text', 'slug'],
    description: tLabel('Manage and publish short-form micro-posts.', 'إدارة ونشر التدوينات والتغريدات القصيرة.'),
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100,
      },
    },
    maxPerDoc: 50,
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
          const [total, published, draft] = await Promise.all([
            req.payload.count({ collection: 'tweets' as any, req }),
            req.payload.count({
              collection: 'tweets' as any,
              where: { _status: { equals: 'published' } },
              req,
            }),
            req.payload.count({
              collection: 'tweets' as any,
              where: { _status: { equals: 'draft' } },
              req,
            }),
          ])

          return Response.json({
            all: total.totalDocs,
            published: published.totalDocs,
            draft: draft.totalDocs,
          })
        } catch (err: any) {
          req.payload.logger.error(`Failed to fetch tweet stats: ${err.message}`)
          return Response.json({ error: 'Failed to fetch tweet stats' }, { status: 500 })
        }
      },
    },
  ],
  hooks: {
    beforeChange: [tweetBeforeChange],
  },
  fields: [
    {
      name: 'text',
      type: 'textarea',
      label: tLabel('Post Content', 'نص التدوينة / التغريدة'),
      required: true,
      admin: {
        components: {
          Field: '@/modules/micro-posts/admin/Tweets/TweetComposerField',
        },
        rows: 5,
        description: tLabel(
          'Write the full short-form post here with instant preview.',
          'اكتب نص التدوينة الكامل هنا. يتميز هذا القسم بالبساطة والتركيز على النص الصافي مع المعاينة الفورية.',
        ),
      },
    },
    {
      name: 'title',
      type: 'text',
      label: tLabel('Short Title', 'عنوان تعريفي مختصر'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/TitleCell',
        },
        description: tLabel(
          'Optional — auto-generated from the opening words if left blank.',
          'اختياري — إذا تُرك فارغاً، سيتم استخراجه تلقائياً من الكلمات الأولى للتدوينة.',
        ),
      },
    },
    {
      name: 'platform',
      type: 'select',
      label: tLabel('Platform / Source', 'المنصة / المصدر'),
      defaultValue: 'x',
      options: [
        { label: tLabel('X (Twitter)', 'منصة إكس (Twitter / X)'), value: 'x' },
        { label: tLabel('Telegram', 'تليغرام (Telegram)'), value: 'telegram' },
        { label: tLabel('Official Site', 'الموقع الرسمي'), value: 'official' },
        { label: tLabel('Other', 'أخرى'), value: 'other' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'sourceUrl',
      type: 'text',
      label: tLabel('Source URL', 'رابط التدوينة الأصلية'),
      admin: {
        position: 'sidebar',
        description: tLabel('Link to the original post on X or another source if any.', 'رابط التدوينة على منصة إكس أو المصدر الخارجي إن وُجد.'),
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: tLabel('Published Date', 'تاريخ نشر التدوينة'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/DateCell',
        },
        position: 'sidebar',
        date: {
          pickerAppearance: 'dayAndTime',
        },
        description: tLabel('Original publish date and time.', 'تاريخ وتوقيت النشر الأصلي للتدوينة.'),
      },
    },
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      label: tLabel('Attached Image / Screenshot', 'صورة مرفقة / لقطة شاشة'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/ThumbnailCell',
          Field: '@/core/admin/MediaLibrary/MediaPickerField',
        },
        position: 'sidebar',
        description: tLabel('Optional image attachment or screenshot.', 'اختياري — صورة مرفقة أو لقطة شاشة من المنصة.'),
      },
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      label: tLabel('Categories', 'التصنيف'),
      admin: {
        components: {
          Cell: '@/core/admin/TableCells/CategoriesCell',
        },
        position: 'sidebar',
        description: tLabel('Assign categories to organize micro-posts.', 'تحديد التصنيف لتنظيم التدوينات.'),
      },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      label: tLabel('Author', 'الناشر'),
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'slug',
      type: 'text',
      label: tLabel('Slug', 'المعرف الفريد (Slug)'),
      index: true,
      admin: {
        position: 'sidebar',
        description: tLabel('Auto-generated if left blank.', 'يُولد تلقائياً في حال تركه فارغاً.'),
      },
    },
  ],
}
