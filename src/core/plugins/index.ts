import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { searchPlugin } from '@payloadcms/plugin-search'
import { s3Storage } from '@payloadcms/storage-s3'
import type { CollectionSlug, Plugin } from 'payload'
import type { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

import { getR2PublicBaseUrl } from '@/config/env'
import { siteConfig } from '@/config/site.config'
import { revalidateRedirects } from '@/core/hooks/revalidateRedirects'
import { tLabel } from '@/core/i18n'
import { beforeSyncWithSearch } from '@/core/search/beforeSync'
import { searchFields } from '@/core/search/fieldOverrides'
import { ALLOWED_SEARCH_COLLECTIONS } from '@/core/search/searchUtils'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { getServerSideURL } from '@/core/utilities/getURL'
import type { Category } from '@/payload-types'

const generateTitle: GenerateTitle<any> = ({ doc }) => {
  const siteTitle = siteConfig.identity.name
  if (!doc?.title) return siteTitle
  if (doc.title.includes(siteTitle)) return doc.title
  return `${doc.title} | ${siteTitle}`
}

const generateURL: GenerateURL<any> = ({ doc }) => {
  const url = getServerSideURL()
  if (!doc?.slug) return url

  if ('breadcrumbs' in doc) {
    return `${url}${getCategoryPath(doc as Category)}`
  }
  if ('audioFile' in doc && !('videoFile' in doc) && !('hlsStream' in doc)) {
    return `${url}/audio/${doc.slug}`
  }
  if ('videoFile' in doc || 'duration' in doc || 'durationFormatted' in doc) {
    return `${url}/videos/${doc.slug}`
  }
  if ('totalEpisodes' in doc) {
    return `${url}/videos/series/${doc.slug}`
  }
  if ('libraryCategories' in doc || 'bookFile' in doc || 'coverImage' in doc) {
    return `${url}/books/${doc.slug}`
  }
  if ('photos' in doc || 'coverageType' in doc) {
    return `${url}/galleries/${doc.slug}`
  }
  if ('content' in doc) {
    return `${url}/posts/${doc.slug}`
  }

  return `${url}/${doc.slug}`
}

const redirectCollections: CollectionSlug[] = [
  'pages',
  'posts',
  ...(siteConfig.features.modules.books ? (['books'] as CollectionSlug[]) : []),
]

export const plugins: Plugin[] = [
  redirectsPlugin({
    collections: redirectCollections,
    overrides: {
      admin: {
        group: tLabel('Site & Navigation', 'إعدادات الموقع والتنقل'),
      },
      labels: {
        singular: tLabel('Redirect', 'تحويل رابط'),
        plural: tLabel('Redirects', 'إعادة التوجيه للروابط'),
      },
      // @ts-expect-error - Valid field mapping override for redirectsPlugin
      fields: ({ defaultFields }) =>
        defaultFields.map((field) => {
          if ('name' in field && field.name === 'from') {
            return {
              ...field,
              label: tLabel('From URL', 'الرابط القديم (من)'),
              admin: {
                description: tLabel(
                  'Relative path visitors should be redirected from.',
                  'أدخل المسار القديم الذي تريد تحويل الزوار منه تلقائياً.',
                ),
              },
            }
          }
          if ('name' in field && field.name === 'to') {
            return {
              ...field,
              label: tLabel('To Destination', 'الوجهة الجديدة (إلى)'),
            }
          }
          return field
        }),
      hooks: {
        afterChange: [revalidateRedirects],
      },
    },
  }),
  nestedDocsPlugin({
    collections: ['categories'],
    generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
  }),
  seoPlugin({
    generateTitle,
    generateURL,
  }),
  formBuilderPlugin({
    fields: {
      payment: false,
    },
    formOverrides: {
      admin: {
        group: tLabel('Site & Navigation', 'إعدادات الموقع والتنقل'),
      },
      labels: {
        singular: tLabel('Form', 'نموذج تواصل'),
        plural: tLabel('Forms', 'نماذج التواصل'),
      },
      fields: ({ defaultFields }) =>
        defaultFields.map((field) => {
          if ('name' in field && field.name === 'title') {
            return { ...field, label: tLabel('Form Title', 'عنوان النموذج') }
          }
          if ('name' in field && field.name === 'submitButtonLabel') {
            return { ...field, label: tLabel('Submit Button Label', 'نص زر الإرسال') }
          }
          if ('name' in field && field.name === 'confirmationType') {
            return { ...field, label: tLabel('Confirmation Type', 'نوع التأكيد بعد الإرسال') }
          }
          if ('name' in field && field.name === 'confirmationMessage') {
            return {
              ...field,
              label: tLabel('Confirmation Message', 'رسالة التأكيد للمستخدم'),
              editor: lexicalEditor({
                features: ({ rootFeatures }) => [
                  ...rootFeatures,
                  FixedToolbarFeature(),
                  HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                ],
              }),
            }
          }
          return field
        }),
    },
    formSubmissionOverrides: {
      admin: {
        group: tLabel('Site & Navigation', 'إعدادات الموقع والتنقل'),
      },
      labels: {
        singular: tLabel('Submission', 'رسالة واردة'),
        plural: tLabel('Form Submissions', 'الرسائل والاستجابات الواردة'),
      },
    },
  }),
  searchPlugin({
    collections: [...ALLOWED_SEARCH_COLLECTIONS] as CollectionSlug[],
    skipSync: ({ collectionSlug, doc }) => {
      if (doc?._status && doc._status !== 'published') return true
      if (collectionSlug === 'pages' && doc?.slug === 'home') return true
      return false
    },
    syncDrafts: false,
    deleteDrafts: true,
    beforeSync: beforeSyncWithSearch,
    searchOverrides: {
      admin: {
        group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
      },
      labels: {
        singular: tLabel('Search Index Item', 'عنصر مفهرس'),
        plural: tLabel('Search Index', 'فهرس البحث السريع'),
      },
      fields: ({ defaultFields }) => [...defaultFields, ...searchFields],
    },
  }),
  ...(process.env.R2_BUCKET ||
  (typeof process !== 'undefined' && process.argv?.some((arg) => arg.includes('generate')))
    ? [
        s3Storage({
          collections: {
            media: {
              generateFileURL: ({ filename }) => {
                const publicUrl = getR2PublicBaseUrl()
                return publicUrl ? `${publicUrl}/${filename}` : `/api/media/file/${filename}`
              },
            },
          },
          bucket: process.env.R2_BUCKET || 'dummy-bucket-for-importmap',
          config: {
            credentials: {
              accessKeyId: process.env.R2_ACCESS_KEY_ID || 'dummy',
              secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || 'dummy',
            },
            region: 'auto',
            endpoint: process.env.R2_ENDPOINT || 'https://dummy.r2.cloudflarestorage.com',
            forcePathStyle: true,
          },
        }),
      ]
    : []),
]
