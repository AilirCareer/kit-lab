import type { Payload } from 'payload'
import type { Audio, Book, ContentBundle, Gallery, Post, Video } from '@/payload-types'

export type LinkableCollection = 'posts' | 'videos' | 'audio' | 'galleries' | 'books'

export interface GetLinkedContentOptions {
  collection: LinkableCollection
  id: number | string
  contentBundle?: number | string | ContentBundle | null
  directLinks?: {
    posts?: Array<number | string | Post> | null
    videos?: Array<number | string | Video> | null
    audio?: Array<number | string | Audio> | null
    galleries?: Array<number | string | Gallery> | null
    books?: Array<number | string | Book> | null
  }
}

export interface FrontendLinkedContent {
  bundle: {
    id: number | string
    title: string
    occasion?: string | null
    eventDate?: string | null
  } | null
  posts: Post[]
  videos: Video[]
  audio: Audio[]
  galleries: Gallery[]
  books: Book[]
  totalCount: number
}

function extractNumericOrStringId(val: unknown): number | string | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (typeof val === 'string' && val.trim()) {
    const asNum = Number(val)
    return Number.isFinite(asNum) && String(asNum) === val.trim() ? asNum : val.trim()
  }
  if (val && typeof val === 'object' && 'id' in val && (val as any).id != null) {
    return extractNumericOrStringId((val as any).id)
  }
  return null
}

function extractDirectIds(items: Array<unknown> | null | undefined): Array<number | string> {
  if (!Array.isArray(items)) return []
  const ids: Array<number | string> = []
  for (const item of items) {
    const id = extractNumericOrStringId(item)
    if (id !== null) ids.push(id)
  }
  return ids
}

function mergeDocs<T extends { id: number | string }>(
  bundleDocs: T[],
  directDocs: T[],
  excludeSelfId?: number | string,
): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  const selfStr = excludeSelfId !== undefined ? String(excludeSelfId) : null

  for (const doc of [...bundleDocs, ...directDocs]) {
    if (!doc || doc.id == null) continue
    const key = String(doc.id)
    if (selfStr && key === selfStr) continue
    if (seen.has(key)) continue
    seen.add(key)
    out.push(doc)
  }
  return out
}

/**
 * Fetches all published sibling content (Posts, Videos, Audio, Galleries, Books)
 * connected to a document via its ContentBundle and/or direct relationships.
 */
export async function getLinkedContentForDoc(
  payload: Payload,
  options: GetLinkedContentOptions,
): Promise<FrontendLinkedContent> {
  const { collection, id, contentBundle, directLinks } = options
  const bundleId = extractNumericOrStringId(contentBundle)

  let bundleMeta: FrontendLinkedContent['bundle'] = null
  if (contentBundle && typeof contentBundle === 'object' && 'title' in contentBundle) {
    bundleMeta = {
      id: contentBundle.id,
      title: contentBundle.title,
      occasion: contentBundle.occasion || null,
      eventDate: contentBundle.eventDate || null,
    }
  } else if (bundleId !== null) {
    try {
      const bundleDoc = await payload.findByID({
        collection: 'content-bundles',
        id: bundleId,
        depth: 0,
      })
      if (bundleDoc) {
        bundleMeta = {
          id: bundleDoc.id,
          title: bundleDoc.title,
          occasion: bundleDoc.occasion || null,
          eventDate: bundleDoc.eventDate || null,
        }
      }
    } catch {
      // Bundle may not exist
    }
  }

  const fetchPublishedBundleMembers = async <T>(
    targetCol: LinkableCollection,
    versioned: boolean,
  ): Promise<T[]> => {
    if (bundleId === null) return []
    try {
      const res = await payload.find({
        collection: targetCol,
        where: versioned
          ? {
              and: [
                { contentBundle: { equals: bundleId } },
                { _status: { equals: 'published' } },
              ],
            }
          : { contentBundle: { equals: bundleId } },
        depth: 1,
        limit: 25,
        pagination: false,
        sort: targetCol === 'books' ? 'displayOrder' : '-publishedAt',
      })
      return res.docs as T[]
    } catch {
      return []
    }
  }

  const fetchPublishedDirect = async <T>(
    targetCol: LinkableCollection,
    ids: Array<number | string>,
    versioned: boolean,
  ): Promise<T[]> => {
    if (ids.length === 0) return []
    try {
      const res = await payload.find({
        collection: targetCol,
        where: versioned
          ? {
              and: [{ id: { in: ids } }, { _status: { equals: 'published' } }],
            }
          : { id: { in: ids } },
        depth: 1,
        limit: ids.length,
        pagination: false,
      })
      return res.docs as T[]
    } catch {
      return []
    }
  }

  const directPostIds = extractDirectIds(directLinks?.posts)
  const directVideoIds = extractDirectIds(directLinks?.videos)
  const directAudioIds = extractDirectIds(directLinks?.audio)
  const directGalleryIds = extractDirectIds(directLinks?.galleries)
  const directBookIds = extractDirectIds(directLinks?.books)

  // Sequential queries avoid saturating local Miniflare D1 loopback sockets during dev
  const bundlePosts = await fetchPublishedBundleMembers<Post>('posts', true)
  const bundleVideos = await fetchPublishedBundleMembers<Video>('videos', true)
  const bundleAudio = await fetchPublishedBundleMembers<Audio>('audio', true)
  const bundleGalleries = await fetchPublishedBundleMembers<Gallery>('galleries', true)
  const bundleBooks = await fetchPublishedBundleMembers<Book>('books', false)

  const directPosts = await fetchPublishedDirect<Post>('posts', directPostIds, true)
  const directVideos = await fetchPublishedDirect<Video>('videos', directVideoIds, true)
  const directAudio = await fetchPublishedDirect<Audio>('audio', directAudioIds, true)
  const directGalleries = await fetchPublishedDirect<Gallery>('galleries', directGalleryIds, true)
  const directBooks = await fetchPublishedDirect<Book>('books', directBookIds, false)

  const posts = mergeDocs(bundlePosts, directPosts, collection === 'posts' ? id : undefined)
  const videos = mergeDocs(bundleVideos, directVideos, collection === 'videos' ? id : undefined)
  const audio = mergeDocs(bundleAudio, directAudio, collection === 'audio' ? id : undefined)
  const galleries = mergeDocs(
    bundleGalleries,
    directGalleries,
    collection === 'galleries' ? id : undefined,
  )
  const books = mergeDocs(bundleBooks, directBooks, collection === 'books' ? id : undefined)

  const totalCount = posts.length + videos.length + audio.length + galleries.length + books.length

  return {
    bundle: bundleMeta,
    posts,
    videos,
    audio,
    galleries,
    books,
    totalCount,
  }
}
