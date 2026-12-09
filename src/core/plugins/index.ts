import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { nestedDocsPlugin } from '@payloadcms/plugin-nested-docs'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { searchPlugin } from '@payloadcms/plugin-search'
import { seoPlugin } from '@payloadcms/plugin-seo'
import type { GenerateTitle, GenerateURL } from '@payloadcms/plugin-seo/types'
import { FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { s3Storage } from '@payloadcms/storage-s3'
import type { CollectionSlug, Plugin } from 'payload'

import { getR2PublicBaseUrl } from '@/config/env'
import { getActiveModuleCollections } from '@/config/modules.registry'
import { siteSchema } from '@/config/site.collections'
import { siteConfig } from '@/config/site.config'
import { revalidateRedirects } from '@/core/hooks/revalidateRedirects'
import { tLabel } from '@/core/i18n'
import { beforeSyncWithSearch } from '@/core/search/beforeSync'
import { searchFields } from '@/core/search/fieldOverrides'
import { ALLOWED_SEARCH_COLLECTIONS } from '@/core/search/searchUtils'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { getServerSideURL } from '@/core/utilities/getURL'
import type { Category } from '@/payload-types'

const defaultGenerateTitle: GenerateTitle<any> = ({ doc }) => {
  const siteTitle = siteConfig.identity.name
  if (!doc?.title) return siteTitle
  if (doc.title.includes(siteTitle)) return doc.title
  return `${doc.title} | ${siteTitle}`
}

const defaultGenerateURL: GenerateURL<any> = ({ doc }) => {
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

export function buildCorePlugins(options?: { cloudflareEnv?: Record<string, any> }): Plugin[] {
  const registeredSlugs = new Set<string>([
    ...siteSchema.collections.map((c) => c.slug),
    ...getActiveModuleCollections().map((c) => c.slug),
  ])

  const redirectCollections = Array.from(
    new Set([
      'pages',
      'posts',
      ...(siteConfig.features.modules.books ? ['books'] : []),
      ...(siteSchema.extraRedirectCollections ?? []),
    ]),
  ).filter((slug) => registeredSlugs.has(slug)) as CollectionSlug[]

  const searchCollections = Array.from(
    new Set(
      siteSchema.searchCollections ?? [
        ...ALLOWED_SEARCH_COLLECTIONS,
        ...(siteSchema.extraSearchCollections ?? []),
      ],
    ),
  ).filter((slug) => registeredSlugs.has(slug)) as CollectionSlug[]

  const isGenerateCli =
    typeof process !== 'undefined' && process.argv?.some((arg) => arg.includes('generate'))

  const cfEnv = options?.cloudflareEnv
  const storageCfg = (
    siteConfig as typeof siteConfig & { storage?: { mode?: string; s3Prefix?: string } }
  ).storage
  const storageMode = storageCfg?.mode ?? 's3-presigned'
  const s3Prefix = storageCfg?.s3Prefix?.trim() || undefined
  const r2BucketName =
    process.env.R2_BUCKET || (typeof cfEnv?.R2_BUCKET === 'string' ? cfEnv.R2_BUCKET : '')
  const r2Endpoint =
    process.env.R2_ENDPOINT || (typeof cfEnv?.R2_ENDPOINT === 'string' ? cfEnv.R2_ENDPOINT : '')
  const r2AccessKeyId =
    process.env.R2_ACCESS_KEY_ID ||
    (typeof cfEnv?.R2_ACCESS_KEY_ID === 'string' ? cfEnv.R2_ACCESS_KEY_ID : '')
  const r2SecretAccessKey =
    process.env.R2_SECRET_ACCESS_KEY ||
    (typeof cfEnv?.R2_SECRET_ACCESS_KEY === 'string' ? cfEnv.R2_SECRET_ACCESS_KEY : '')

  const isProduction = process.env.NODE_ENV === 'production'
  const storagePlugins: Plugin[] =
    storageMode === 'r2-binding'
      ? cfEnv?.R2
        ? [
            r2Storage({
              bucket: cfEnv.R2,
              clientUploads: true,
              collections: { media: true },
            }),
          ]
        : []
      : r2BucketName || isGenerateCli || isProduction
        ? [
            s3Storage({
              collections: {
                media: {
                  ...(s3Prefix ? { prefix: s3Prefix } : {}),
                  generateFileURL: ({ filename, prefix }) => {
                    const publicUrl = getR2PublicBaseUrl(cfEnv)
                    const relativePath = prefix ? `${prefix}/${filename}` : filename
                    return publicUrl ? `${publicUrl}/${relativePath}` : `/api/media/file/${filename}`
                  },
                },
              },
              bucket: r2BucketName || 'dummy-bucket-for-importmap',
              config: {
                credentials: {
                  accessKeyId: r2AccessKeyId || 'dummy',
                  secretAccessKey: r2SecretAccessKey || 'dummy',
                },
                region: 'auto',
                endpoint: r2Endpoint || 'https://dummy.r2.cloudflarestorage.com',
                forcePathStyle: true,
                requestChecksumCalculation: 'WHEN_REQUIRED',
                responseChecksumValidation: 'WHEN_REQUIRED',
              },
            }),
          ]
        : []

  return [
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
        fields: (({ defaultFields }: { defaultFields: any[] }) =>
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
          })) as any,
        hooks: {
          afterChange: [revalidateRedirects],
        },
      },
    }),
    ...(siteSchema.enableNestedCategories !== false && registeredSlugs.has('categories')
      ? [
          nestedDocsPlugin({
            collections: ['categories'],
            generateURL: (docs) => docs.reduce((url, doc) => `${url}/${doc.slug}`, ''),
          }),
        ]
      : []),
    seoPlugin({
      uploadsCollection: 'media',
      generateTitle: siteSchema.seoOverrides?.generateTitle ?? defaultGenerateTitle,
      generateURL: siteSchema.seoOverrides?.generateURL ?? defaultGenerateURL,
      ...(siteSchema.seoOverrides?.generateDescription
        ? { generateDescription: siteSchema.seoOverrides.generateDescription }
        : {}),
      ...(siteSchema.seoOverrides?.generateImage
        ? { generateImage: siteSchema.seoOverrides.generateImage }
        : {}),
    }),
    ...(siteSchema.enableFormBuilder !== false
      ? [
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
                    return {
                      ...field,
                      label: tLabel('Confirmation Type', 'نوع التأكيد بعد الإرسال'),
                    }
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
        ]
      : []),
    (() => {
      const searchMode = siteSchema.searchConfig?.mode ?? 'core'
      const useSkipSync = siteSchema.searchConfig?.enableSkipSync ?? searchMode === 'core'
      const beforeSync =
        searchMode === 'custom'
          ? siteSchema.searchConfig?.beforeSync
          : searchMode === 'core'
            ? beforeSyncWithSearch
            : undefined
      const customFields =
        searchMode === 'custom'
          ? (siteSchema.searchConfig?.customFields ?? [])
          : searchMode === 'core'
            ? searchFields
            : null

      return searchPlugin({
        collections: searchCollections,
        ...(useSkipSync
          ? {
              skipSync: ({ collectionSlug, doc }) => {
                if (doc?._status && doc._status !== 'published') return true
                if (collectionSlug === 'pages' && doc?.slug === 'home') return true
                return false
              },
              syncDrafts: false,
              deleteDrafts: true,
            }
          : {}),
        ...(beforeSync ? { beforeSync } : {}),
        searchOverrides: {
          admin: {
            group: tLabel('Content & Editorial', 'المحتوى والتحرير'),
          },
          labels: {
            singular: tLabel('Search Index Item', 'عنصر مفهرس'),
            plural: tLabel('Search Index', 'فهرس البحث السريع'),
          },
          ...(customFields
            ? { fields: ({ defaultFields }) => [...defaultFields, ...customFields] }
            : {}),
        },
      })
    })(),
    ...storagePlugins,
  ]
}

export const plugins: Plugin[] = buildCorePlugins()
