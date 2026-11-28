import 'dotenv/config'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { CloudflareContext, getCloudflareContext } from '@opennextjs/cloudflare'
import path from 'path'
import { buildConfig, type PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'
import type { GetPlatformProxyOptions } from 'wrangler'

import { getCronSecret, getPayloadSecret } from '@/config/env'
import { getActiveModuleCollections, getActiveModuleEndpoints } from '@/config/modules.registry'
import { siteConfig } from '@/config/site.config'
import { Categories } from '@/collections/Categories'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { Users } from '@/collections/Users'
import { dashboardStatsHandler } from '@/core/endpoints/dashboardStats'
import { defaultLexical } from '@/core/fields/defaultLexical'
import { getPayloadI18nConfig } from '@/core/i18n'
import { plugins } from '@/core/plugins'
import { isCloudflareWorkers } from '@/core/runtime/isCloudflareWorkers'
import { getServerSideURL } from '@/core/utilities/getURL'
import { Footer } from '@/globals/Footer/config'
import { Header } from '@/globals/Header/config'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Keep `sharp` isolated behind isCloudflareWorkers() so OpenNext bundles never import native sharp.
const sharp = isCloudflareWorkers()
  ? undefined
  : (await import('./core/runtime/loadSharp.node')).default

const globalForCf = globalThis as unknown as {
  __payloadCfContextPromise?: Promise<CloudflareContext>
}

const isWorker = isCloudflareWorkers()
const isProduction = process.env.NODE_ENV === 'production'

const cloudflare =
  isWorker || isProduction
    ? await getCloudflareContext({ async: true })
    : await getCloudflareContextFromWrangler()

export default buildConfig({
  i18n: getPayloadI18nConfig(),
  admin: {
    components: {
      beforeLogin: ['@/core/admin/BeforeLogin'],
      afterLogin: ['@/core/admin/AfterLogin'],
      beforeDashboard: ['@/core/admin/BeforeDashboard'],
      providers: [
        ...(siteConfig.admin.pwaEnabled ? ['@/core/admin/AdminPwa'] : []),
        ...(siteConfig.admin.mobileNavEnabled ? ['@/core/admin/AdminMobileNav'] : []),
      ],
      graphics: {
        Logo: '@/core/admin/Logo/Logo',
        Icon: '@/core/admin/Logo/Icon',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: siteConfig.admin.titleSuffix,
      manifest: '/admin.webmanifest',
      appleWebApp: {
        capable: true,
        title: siteConfig.identity.shortName,
        statusBarStyle: 'black-translucent',
      },
      icons: [
        {
          rel: 'icon',
          type: 'image/x-icon',
          url: '/favicon.ico',
        },
      ],
      openGraph: {
        images: [
          {
            url: siteConfig.branding.ogImageUrl,
          },
        ],
      },
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  endpoints: [
    {
      path: '/dashboard-stats',
      method: 'get',
      handler: dashboardStatsHandler,
    },
    ...getActiveModuleEndpoints(),
  ],
  editor: defaultLexical,
  db: sqliteD1Adapter({
    binding: cloudflare.env.D1,
    push:
      !isWorker && process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_ENABLE_PUSH === '1',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  collections: [Pages, Posts, Categories, Media, Users, ...getActiveModuleCollections()],
  cors: [getServerSideURL()].filter(Boolean),
  globals: [Header, Footer],
  plugins,
  secret: getPayloadSecret(),
  ...(sharp ? { sharp } : {}),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        if (req.user) return true
        const secret = getCronSecret()
        if (!secret) return false
        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${secret}`
      },
    },
    tasks: [],
  },
})

function getCloudflareContextFromWrangler(): Promise<CloudflareContext> {
  if (!globalForCf.__payloadCfContextPromise) {
    globalForCf.__payloadCfContextPromise = import(
      /* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`
    )
      .then(({ getPlatformProxy }) =>
        getPlatformProxy({
          environment: process.env.CLOUDFLARE_ENV,
          remoteBindings: process.env.WRANGLER_REMOTE === '1',
        } satisfies GetPlatformProxyOptions),
      )
      .catch((err) => {
        delete globalForCf.__payloadCfContextPromise
        throw err
      })
  }
  return globalForCf.__payloadCfContextPromise
}
