import { siteConfig } from '@/config/site.config'

const R2_PUBLIC_URL = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  process.env.R2_PUBLIC_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '')

const CF_TRANSFORMS_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_CF_TRANSFORMS === 'true' ||
  siteConfig.features.enableCloudflareImageTransforms

const TRANSFORM_ZONE = (
  process.env.NEXT_PUBLIC_CF_TRANSFORM_ZONE ||
  siteConfig.features.cloudflareTransformZone ||
  (siteConfig.identity.domain && siteConfig.identity.domain !== 'example.com'
    ? `https://${siteConfig.identity.domain}`
    : '')
)
  .trim()
  .replace(/\/+$/, '')

const RASTER_IMAGE = /\.(avif|gif|jpe?g|png|webp)$/i

export type MediaImageFit = 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad'

export type MediaImageOptions = {
  width?: number
  height?: number
  fit?: MediaImageFit
  quality?: number
}

export const mediaImagePresets = {
  content: { width: 2560, fit: 'scale-down', quality: 90 },
  thumb: { width: 720, fit: 'scale-down', quality: 85 },
  og: { width: 1200, height: 630, fit: 'cover', quality: 85 },
  logo: { width: 640, fit: 'scale-down', quality: 90 },
} as const satisfies Record<string, MediaImageOptions>

const r2Hostname = (): string => {
  if (!R2_PUBLIC_URL) return ''
  try {
    return new URL(R2_PUBLIC_URL).hostname
  } catch {
    return ''
  }
}

const isRasterImageUrl = (url: string): boolean => {
  try {
    return RASTER_IMAGE.test(new URL(url).pathname)
  } catch {
    return RASTER_IMAGE.test(url.split(/[?#]/, 1)[0] ?? url)
  }
}

export const cloudflareImageUrl = (sourceUrl: string, image: MediaImageOptions): string => {
  if (!CF_TRANSFORMS_ENABLED || !TRANSFORM_ZONE) {
    return sourceUrl
  }

  if (sourceUrl.includes('/cdn-cgi/image/')) return sourceUrl

  let parsed: URL
  try {
    parsed = new URL(sourceUrl)
  } catch {
    return sourceUrl
  }

  const host = r2Hostname()
  if (!host || parsed.hostname !== host || !isRasterImageUrl(sourceUrl)) return sourceUrl
  if (!image.width && !image.height) return sourceUrl

  const params = ['format=auto']
  if (image.width) params.push(`width=${image.width}`)
  if (image.height) params.push(`height=${image.height}`)
  if (image.fit) params.push(`fit=${image.fit}`)
  params.push(`quality=${image.quality ?? 85}`)

  return `${TRANSFORM_ZONE}/cdn-cgi/image/${params.join(',')}/${sourceUrl}`
}

export const getMediaUrl = (
  url: string | null | undefined,
  cacheTag?: string | null,
  image?: MediaImageOptions,
): string => {
  if (!url) return ''

  let finalUrl = url.trim()

  if (R2_PUBLIC_URL) {
    if (finalUrl.includes('.r2.dev/')) {
      const filename = finalUrl.split('.r2.dev/')[1] ?? ''
      finalUrl = `${R2_PUBLIC_URL}/${filename.replace(/^\/+/, '')}`
    } else if (finalUrl.startsWith('/api/media/file/')) {
      const filename = finalUrl.replace('/api/media/file/', '')
      finalUrl = `${R2_PUBLIC_URL}/${filename}`
    } else if (finalUrl.startsWith('/media/')) {
      const filename = finalUrl.replace('/media/', '')
      finalUrl = `${R2_PUBLIC_URL}/${filename}`
    }
  } else if (finalUrl.startsWith('/media/')) {
    const filename = finalUrl.replace('/media/', '')
    finalUrl = `/api/media/file/${filename}`
  }

  if (image) return cloudflareImageUrl(finalUrl, image)

  if (cacheTag && cacheTag !== '') {
    const encodedTag = encodeURIComponent(cacheTag)
    finalUrl = `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}${encodedTag}`
  }

  return finalUrl
}
