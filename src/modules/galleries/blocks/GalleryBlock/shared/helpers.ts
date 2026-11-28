import type { Post } from '@/payload-types'
import { getPostImage } from '@/blocks/portal/PostsBlock/shared/helpers'
import type { NormalizedGalleryItem, GalleryOrientation } from './types'

export const galleryGridColumnsClass = (columns?: '2' | '3' | '4' | null): string => {
  if (columns === '2') {
    return 'grid-cols-1 sm:grid-cols-2'
  }

  if (columns === '4') {
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
  }

  return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
}

export const galleryMasonryColumnsClass = (columns?: '2' | '3' | '4' | null): string => {
  if (columns === '2') {
    return 'columns-1 sm:columns-2'
  }

  if (columns === '4') {
    return 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4'
  }

  return 'columns-1 sm:columns-2 lg:columns-3'
}

export const isPortraitOrientation = (orientation?: GalleryOrientation | null): boolean =>
  orientation === 'portrait'

export const galleryGridAspectClass = (orientation?: GalleryOrientation | null): string =>
  isPortraitOrientation(orientation) ? 'aspect-[3/4]' : 'aspect-[4/3]'

export const filmstripAspectClass = (orientation?: GalleryOrientation | null): string =>
  isPortraitOrientation(orientation) ? 'aspect-[4/5]' : 'aspect-[16/10]'

export const filmstripCardWidthClass = (orientation?: GalleryOrientation | null): string =>
  isPortraitOrientation(orientation)
    ? 'w-[min(72vw,260px)] sm:w-[280px] lg:w-[300px]'
    : 'w-[min(86vw,380px)] sm:w-[440px] lg:w-[500px]'

export const filmstripLoadMoreClass = (orientation?: GalleryOrientation | null): string =>
  isPortraitOrientation(orientation)
    ? 'aspect-[4/5] w-[min(64vw,240px)] sm:w-[260px]'
    : 'aspect-[16/10] w-[min(70vw,280px)] sm:w-[320px]'

export { getPostImage }

export const normalizePostToGalleryItem = (post: Post): NormalizedGalleryItem | null => {
  const image = getPostImage(post)
  if (!image) return null

  return {
    id: String(post.id),
    image,
    title: post.title,
    caption: post.meta?.description ?? null,
    href: post.slug ? `/posts/${post.slug}` : null,
  }
}
