import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'
import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)
import { redirects } from './redirects'

const NEXT_PUBLIC_SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL
  ? process.env.NEXT_PUBLIC_SERVER_URL
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.__NEXT_PRIVATE_ORIGIN || 'http://localhost:3000'

const useCloudflareShims =
  process.env.WORKERS_CI === '1' || process.env.OPEN_NEXT_BUILD === '1'

const dynamicRemotePatterns = [
  NEXT_PUBLIC_SERVER_URL,
  process.env.R2_PUBLIC_URL,
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL,
]
  .filter(Boolean)
  .map((item) => {
    try {
      const url = new URL(item as string)
      return {
        hostname: url.hostname,
        protocol: url.protocol.replace(':', '') as 'http' | 'https',
      }
    } catch {
      return null
    }
  })
  .filter(Boolean) as Array<{ hostname: string; protocol: 'http' | 'https' }>

const nextConfig: NextConfig = {
  transpilePackages: ['@libsql/client', '@libsql/core', '@libsql/hrana-client', 'promise-limit'],
  sassOptions: {
    loadPaths: ['./node_modules/@payloadcms/ui/dist/scss/'],
  },
  images: {
    unoptimized: useCloudflareShims,
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/branding/**',
      },
      {
        pathname: '/images/**',
      },
    ],
    qualities: [100],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
      ...dynamicRemotePatterns,
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    if (useCloudflareShims) {
      const sharpShim = path.resolve(dirname, 'src/core/runtime/cloudflare-shims/sharp.js')
      const drizzleKitShim = path.resolve(dirname, 'src/core/runtime/cloudflare-shims/drizzle-kit.ts')
      const libsqlShim = path.resolve(dirname, 'src/core/runtime/cloudflare-shims/libsql.ts')

      webpackConfig.resolve.alias = {
        ...webpackConfig.resolve.alias,
        sharp: sharpShim,
        'drizzle-kit': drizzleKitShim,
        'drizzle-kit/api': drizzleKitShim,
        '@libsql/client': '@libsql/client/web',
        libsql: libsqlShim,
      }

      const shouldBundleLibsql = (request?: string) =>
        request === '@libsql/client' ||
        Boolean(request?.startsWith('@libsql/')) ||
        request === 'promise-limit' ||
        request === 'js-base64'

      const wrapExternal = (external: unknown) => {
        if (typeof external !== 'function') return external

        return (data: { request?: string }, callback: (...args: any[]) => void) => {
          if (shouldBundleLibsql(data.request)) return callback(null, false)
          return external(data, callback)
        }
      }

      const previousExternals = webpackConfig.externals
      webpackConfig.externals = Array.isArray(previousExternals)
        ? previousExternals.map(wrapExternal)
        : wrapExternal(previousExternals)
    }

    return webpackConfig
  },
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/@libsql/client/**',
      './node_modules/@libsql/core/**',
      './node_modules/@libsql/hrana-client/**',
      './node_modules/promise-limit/**',
      './node_modules/js-base64/**',
    ],
  },
  outputFileTracingExcludes: {
    '/**': ['./node_modules/libsql/**', './node_modules/sharp/**', './node_modules/@img/**'],
  },
  reactStrictMode: true,
  redirects,
  turbopack: {
    root: path.resolve(dirname),
  },
}

const withPayloadConfig = withPayload(nextConfig, { devBundleServerPackages: false })

const pwaNoCacheHeaders = [
  {
    source: '/sw.js',
    headers: [
      { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
      { key: 'Service-Worker-Allowed', value: '/' },
    ],
  },
  {
    source: '/manifest.webmanifest',
    headers: [
      { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
      { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
    ],
  },
  {
    source: '/admin.webmanifest',
    headers: [
      { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
      { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
    ],
  },
]

export default {
  ...withPayloadConfig,
  async headers() {
    const headersFn = withPayloadConfig.headers
    const previous = typeof headersFn === 'function' ? await headersFn() : []
    return [...(previous ?? []), ...pwaNoCacheHeaders]
  },
  outputFileTracingExcludes: {
    ...withPayloadConfig.outputFileTracingExcludes,
    '/**': [
      ...((withPayloadConfig.outputFileTracingExcludes?.['/**'] as string[] | undefined) ?? []),
      './node_modules/libsql/**',
      './node_modules/sharp/**',
      './node_modules/@img/**',
    ],
  },
  webpack: (webpackConfig: any, options: any) => {
    const resolved =
      typeof withPayloadConfig.webpack === 'function'
        ? withPayloadConfig.webpack(webpackConfig, options)
        : webpackConfig

    if (!useCloudflareShims) return resolved

    const sharpShim = path.resolve(dirname, 'src/core/runtime/cloudflare-shims/sharp.js')
    resolved.resolve = resolved.resolve ?? {}
    resolved.resolve.alias = {
      ...resolved.resolve.alias,
      sharp: sharpShim,
      'drizzle-kit': path.resolve(dirname, 'src/core/runtime/cloudflare-shims/drizzle-kit.ts'),
      'drizzle-kit/api': path.resolve(dirname, 'src/core/runtime/cloudflare-shims/drizzle-kit.ts'),
    }

    const isSharpRequest = (request?: string) =>
      request === 'sharp' || Boolean(request?.startsWith('sharp/')) || Boolean(request?.startsWith('@img/'))

    const wrapExternal = (external: unknown) => {
      if (external === 'sharp' || (typeof external === 'string' && isSharpRequest(external))) {
        return undefined
      }
      if (typeof external === 'object' && external && !Array.isArray(external)) {
        const copy = { ...(external as Record<string, unknown>) }
        delete copy.sharp
        return copy
      }
      if (typeof external !== 'function') return external
      return (data: { request?: string }, callback: (...args: any[]) => void) => {
        if (isSharpRequest(data.request)) return callback(null, false)
        return external(data, callback)
      }
    }

    if (Array.isArray(resolved.externals)) {
      resolved.externals = resolved.externals.map(wrapExternal).filter(Boolean)
    } else {
      resolved.externals = wrapExternal(resolved.externals)
    }

    return resolved
  },
}

initOpenNextCloudflareForDev()
