import type { CollectionSlug, PayloadRequest } from 'payload'
import type { PreviewSearchParams } from '@/app/(frontend)/next/preview/route'
import { getPreviewSecret } from '@/config/env'
import { encodePostPath } from '@/core/utilities/postPath'

const BASE_PREVIEW_PREFIXES: Record<string, string> = {
  posts: '/posts',
  pages: '',
  audio: '/audio',
  videos: '/videos',
  'video-series': '/videos/series',
  galleries: '/galleries',
  books: '/books',
}

type Props = {
  collection: CollectionSlug | string
  slug: string
  req: PayloadRequest
}

export const generatePreviewPath = ({ collection, slug }: Props) => {
  if (typeof slug !== 'string' || !slug.trim()) {
    return null
  }

  const prefix = BASE_PREVIEW_PREFIXES[String(collection)] ?? `/${String(collection)}`
  const path =
    collection === 'pages' && slug === 'home'
      ? '/'
      : collection === 'posts'
        ? `${prefix}/${encodePostPath(slug)}`
        : `${prefix}/${encodeURIComponent(slug)}`

  const encodedParams = new URLSearchParams({
    path,
    previewSecret: getPreviewSecret() || '',
  } satisfies PreviewSearchParams)

  return `/next/preview?${encodedParams.toString()}`
}
