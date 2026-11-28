import type { Media } from '@/payload-types'

export function isLightboxImageResource(resource: unknown): resource is Media {
  if (!resource || typeof resource !== 'object') return false
  const media = resource as Media
  if (media.mimeType?.includes('video') || media.mimeType?.includes('audio')) return false
  if (media.mimeType?.includes('pdf') || media.filename?.endsWith('.pdf')) return false
  return Boolean(media.url)
}
