import 'dotenv/config'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { CloudflareContext, getCloudflareContext } from '@opennextjs/cloudflare'
import { realpathSync } from 'fs'
import path from 'path'
import { buildConfig, type PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'
import type { GetPlatformProxyOptions } from 'wrangler'

import { getCronSecret, getPayloadSecret } from '@/config/env'
import { getActiveModuleCollections, getActiveModuleEndpoints } from '@/config/modules.registry'
import { siteSchema } from '@/config/site.collections'
import { siteConfig } from '@/config/site.config'
import { dashboardStatsHandler } from '@/core/endpoints/dashboardStats'
import { defaultLexical } from '@/core/fields/defaultLexical'
import { getPayloadI18nConfig } from '@/core/i18n'
import { buildCorePlugins } from '@/core/plugins'
import { cloudflareLogger } from '@/core/runtime/cloudflareLogger'
import { isCloudflareWorkers } from '@/core/runtime/isCloudflareWorkers'
import { getServerSideURL } from '@/core/utilities/getURL'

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
const isRealWorkerRuntime = globalThis.navigator?.userAgent === 'Cloudflare-Workers'
// Payload CLI commands (e.g. `payload migrate` during Cloudflare deploy) run in Node even when WORKERS_CI=1,
// so detect CLI independently of WORKERS_CI while still blocking real Worker runtime and `next build`.
const isCLI =
  !isRealWorkerRuntime &&
  process.argv.some((value) => {
    if (
      /(?:^|[\\/])payload(?:[\\/]bin\.js)?$/.test(value) ||
      /^(generate|migrate):?/.test(value) ||
      value.includes(`${path.sep}scripts${path.sep}`)
    ) {
      return true
    }
    try {
      const resolved = realpathSync(value)
      return (
        resolved.endsWith(path.join('payload', 'bin.js')) ||
        resolved.endsWith(path.join('scripts', 'seed.ts')) ||
        resolved.includes(`${path.sep}scripts${path.sep}`)
      )
    } catch {
      return false
    }
  })

const hasGlobalCfContext = Boolean(
  (globalThis as unknown as Record<symbol, unknown>)[Symbol.for('__cloudflare-context__')],
)

const cloudflare =
  isCLI || !isProduction
    ? await getCloudflareContextFromWrangler()
    : isWorker && !hasGlobalCfContext
      ? ({ env: process.env as unknown as CloudflareEnv } as CloudflareContext)
      : await getCloudflareContext({ async: true })

const cfEnv = cloudflare?.env as Record<string, any> | undefined

const securityCfg = (
  siteConfig as typeof siteConfig & { security?: { allowedOrigins?: string[] } }
).security
const contentLocalization = (
  siteConfig.locale as typeof siteConfig.locale & {
    contentLocalization?: {
      locales: ('en' | 'ar')[]
      defaultLocale: 'en' | 'ar'
      fallback?: boolean
    }
  }
).contentLocalization

const allowedOrigins = Array.from(
  new Set([getServerSideURL(), ...(securityCfg?.allowedOrigins ?? [])].filter(Boolean)),
)

export default buildConfig({
  i18n: getPayloadI18nConfig(),
  ...(contentLocalization ? { localization: contentLocalization } : {}),
  admin: {
    components: {
      beforeLogin: siteSchema.adminComponents?.beforeLogin ?? ['@/core/admin/BeforeLogin'],
      afterLogin: siteSchema.adminComponents?.afterLogin ?? ['@/core/admin/AfterLogin'],
      beforeDashboard: siteSchema.adminComponents?.beforeDashboard ?? [
        '@/core/admin/BeforeDashboard',
      ],
      providers: [
        ...(siteConfig.admin.pwaEnabled ? ['@/core/admin/AdminPwa'] : []),
        ...(siteConfig.admin.mobileNavEnabled ? ['@/core/admin/AdminMobileNav'] : []),
      ],
      graphics: {
        Logo: siteSchema.adminComponents?.logo ?? '@/core/admin/Logo/Logo',
        Icon: siteSchema.adminComponents?.icon ?? '@/core/admin/Logo/Icon',
      },
      ...(siteSchema.adminComponents?.views ? { views: siteSchema.adminComponents.views } : {}),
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
    user: siteSchema.adminUserSlug || 'users',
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
    ...(siteSchema.endpoints ?? []),
    ...getActiveModuleEndpoints(),
  ],
  editor: defaultLexical,
  db: sqliteD1Adapter({
    binding: cloudflare.env.D1,
    push:
      !isWorker && process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_ENABLE_PUSH === '1',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  collections: [...siteSchema.collections, ...getActiveModuleCollections()],
  cors: allowedOrigins,
  csrf: allowedOrigins,
  globals: siteSchema.globals,
  plugins: buildCorePlugins({ cloudflareEnv: cfEnv }),
  logger: isWorker || isProduction ? cloudflareLogger : undefined,
  secret: getPayloadSecret(cfEnv),
  ...(sharp ? { sharp } : {}),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        if (req.user) return true
        const secret = getCronSecret(cfEnv)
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
    const remoteBindings =
      process.env.WRANGLER_REMOTE === '1' ||
      process.env.CF_D1_REMOTE === '1' ||
      process.env.USE_REMOTE_CLOUDFLARE_BINDINGS === 'true'

    globalForCf.__payloadCfContextPromise = import(
      /* webpackIgnore: true */ `${'__wrangler'.replaceAll('_', '')}`
    )
      .then(({ getPlatformProxy }) =>
        getPlatformProxy({
          environment: process.env.CLOUDFLARE_ENV,
          remoteBindings,
        } satisfies GetPlatformProxyOptions),
      )
      .catch((err) => {
        delete globalForCf.__payloadCfContextPromise
        throw err
      })
  }
  return globalForCf.__payloadCfContextPromise
}
