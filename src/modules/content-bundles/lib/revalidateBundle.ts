import type { Payload, PayloadRequest } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'

export type LinkableCollection = 'posts' | 'videos' | 'audio' | 'galleries' | 'books'

const LINKABLE_COLLECTIONS: LinkableCollection[] = [
  'posts',
  'videos',
  'audio',
  'galleries',
  'books',
]

export function revalidateItemSurface(
  collection: LinkableCollection,
  slug?: string | null,
): void {
  try {
    revalidatePath('/')
    if (collection === 'posts') {
      revalidateTag('posts-sitemap', 'max')
      if (slug) revalidatePath(`/posts/${slug}`)
    } else if (collection === 'videos') {
      revalidatePath('/videos')
      revalidateTag('videos-sitemap', 'max')
      if (slug) revalidatePath(`/videos/${slug}`)
    } else if (collection === 'audio') {
      revalidatePath('/audio')
      revalidateTag('audio-sitemap', 'max')
      if (slug) revalidatePath(`/audio/${slug}`)
    } else if (collection === 'galleries') {
      revalidatePath('/galleries')
      revalidateTag('galleries-sitemap', 'max')
      if (slug) revalidatePath(`/galleries/${slug}`)
    } else if (collection === 'books') {
      revalidatePath('/books')
      revalidateTag('books-sitemap', 'max')
      if (slug) revalidatePath(`/books/${slug}`)
    }
  } catch {
    // Ignored outside Next.js request context
  }
}

export async function revalidateBundleMembers(
  payload: Payload,
  bundleId: number | string | null | undefined,
  req?: PayloadRequest,
): Promise<void> {
  if (bundleId === null || bundleId === undefined) return

  try {
    const results = await Promise.all(
      LINKABLE_COLLECTIONS.map((col) =>
        payload
          .find({
            collection: col,
            where: { contentBundle: { equals: bundleId } },
            depth: 0,
            limit: 50,
            pagination: false,
            select: { slug: true } as any,
            overrideAccess: true,
            ...(req ? { req } : {}),
          })
          .then((res) => ({ col, docs: res.docs as Array<{ slug?: string | null }> }))
          .catch(() => ({ col, docs: [] as Array<{ slug?: string | null }> })),
      ),
    )

    for (const { col, docs } of results) {
      for (const doc of docs) {
        revalidateItemSurface(col, doc.slug)
      }
    }
  } catch {
    // Non-fatal revalidation failure
  }
}
