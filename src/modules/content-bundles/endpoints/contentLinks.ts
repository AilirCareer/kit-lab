import type { Endpoint, PayloadRequest } from 'payload'
import { siteConfig } from '@/config/site.config'
import { getMediaUrl } from '../../../core/storage/getMediaUrl'
import { revalidateBundleMembers, revalidateItemSurface } from '../lib/revalidateBundle'

export type LinkableCollection = 'posts' | 'videos' | 'audio' | 'galleries' | 'books'

const LINKABLE_COLLECTIONS: LinkableCollection[] = [
  'posts',
  ...(siteConfig.features.modules.videos ? (['videos'] as const) : []),
  ...(siteConfig.features.modules.audio ? (['audio'] as const) : []),
  ...(siteConfig.features.modules.galleries ? (['galleries'] as const) : []),
  ...(siteConfig.features.modules.books ? (['books'] as const) : []),
]

const VERSIONED_COLLECTIONS = new Set<LinkableCollection>(['posts', 'videos', 'audio', 'galleries'])

/** Maps (ownerCollection -> targetCollection) to the direct relationship field name if one exists */
const DIRECT_REL_MAP: Record<LinkableCollection, Partial<Record<LinkableCollection, string>>> = {
  posts: {
    posts: 'relatedPosts',
  },
  videos: {
    posts: 'relatedPosts',
    videos: 'relatedVideos',
    books: 'relatedBooks',
  },
  audio: {
    posts: 'relatedPosts',
    videos: 'relatedVideos',
    audio: 'relatedAudio',
    books: 'relatedBooks',
  },
  galleries: {
    posts: 'relatedPosts',
    videos: 'relatedVideos',
    audio: 'relatedAudio',
    books: 'relatedBooks',
    galleries: 'relatedGalleries',
  },
  books: {},
}

export interface NormalizedLinkedItem {
  collection: LinkableCollection
  id: number | string
  title: string
  slug: string
  status: 'published' | 'draft'
  date: string
  thumbnailUrl: string | null
  metaText: string
  via?: 'bundle' | 'direct'
  matchReason?: string
}

const ARABIC_STOP_WORDS = new Set([
  'في',
  'من',
  'على',
  'إلى',
  'الى',
  'عن',
  'مع',
  'بين',
  'حول',
  'أن',
  'ان',
  'إن',
  'ما',
  'لا',
  'لم',
  'لن',
  'هذا',
  'هذه',
  'التي',
  'الذي',
  'كلمة',
  'تغطية',
  'مصورة',
  'مصور',
  'بالصور',
  'فيديو',
  'صوت',
])

function isLinkableCollection(value: unknown): value is LinkableCollection {
  return typeof value === 'string' && LINKABLE_COLLECTIONS.includes(value as LinkableCollection)
}

function extractId(value: unknown): number | string | null {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim()) {
    const asNum = Number(value)
    return Number.isFinite(asNum) && String(asNum) === value.trim() ? asNum : value.trim()
  }
  if (value && typeof value === 'object' && 'id' in value && (value as any).id != null) {
    return extractId((value as any).id)
  }
  return null
}

function resolveDocThumbnail(doc: Record<string, any>, collection: LinkableCollection): string | null {
  const mediaField =
    collection === 'posts'
      ? doc.heroImage
      : collection === 'videos'
        ? doc.thumbnail
        : doc.coverImage

  if (!mediaField || typeof mediaField !== 'object') return null

  const candidate =
    mediaField.sizes?.thumbnail?.url ||
    mediaField.sizes?.small?.url ||
    mediaField.url ||
    (mediaField.filename ? `/api/media/file/${mediaField.filename}` : null) ||
    mediaField.thumbnailURL

  if (!candidate || typeof candidate !== 'string') return null
  return getMediaUrl(candidate) || null
}

function normalizeDoc(
  doc: Record<string, any>,
  collection: LinkableCollection,
  extra?: { via?: 'bundle' | 'direct'; matchReason?: string },
): NormalizedLinkedItem {
  let metaText = ''
  if (collection === 'galleries') {
    const count =
      typeof doc.photoCount === 'number'
        ? doc.photoCount
        : Array.isArray(doc.photos)
          ? doc.photos.length
          : 0
    if (count > 0) metaText = `${count} صورة`
  } else if (collection === 'videos' || collection === 'audio') {
    if (typeof doc.durationFormatted === 'string' && doc.durationFormatted.trim()) {
      metaText = doc.durationFormatted.trim()
    }
  }

  return {
    collection,
    id: doc.id,
    title: typeof doc.title === 'string' && doc.title.trim() ? doc.title.trim() : `#${doc.id}`,
    slug: typeof doc.slug === 'string' ? doc.slug : '',
    status: doc._status === 'draft' ? 'draft' : 'published',
    date:
      (typeof doc.publishedAt === 'string' && doc.publishedAt) ||
      (typeof doc.createdAt === 'string' && doc.createdAt) ||
      '',
    thumbnailUrl: resolveDocThumbnail(doc, collection),
    metaText,
    ...(extra || {}),
  }
}

function tokenizeArabicTitle(title: string): string[] {
  const cleaned = (title || '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, ' ')
    .toLowerCase()

  const tokens = cleaned
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !ARABIC_STOP_WORDS.has(w))

  return Array.from(new Set(tokens))
}

async function readJsonBody(req: PayloadRequest): Promise<Record<string, any> | null> {
  try {
    const data = req.json ? await req.json() : null
    return data && typeof data === 'object' ? (data as Record<string, any>) : null
  } catch {
    return null
  }
}

async function updateDocBundleSafely(
  req: PayloadRequest,
  collection: LinkableCollection,
  id: number | string,
  bundleId: number | string | null,
) {
  const isVersioned = VERSIONED_COLLECTIONS.has(collection)
  const existing = (await req.payload.findByID({
    collection,
    id,
    depth: 0,
    draft: isVersioned,
    user: req.user,
    overrideAccess: false,
    req,
  })) as Record<string, any>

  const isDraft = isVersioned && existing?._status === 'draft'

  return req.payload.update({
    collection,
    id,
    data: {
      contentBundle: bundleId,
    } as any,
    ...(isVersioned ? { draft: isDraft } : {}),
    user: req.user,
    overrideAccess: false,
    req,
  })
}

async function removeDirectRelation(
  req: PayloadRequest,
  ownerCollection: LinkableCollection,
  ownerId: number | string,
  targetCollection: LinkableCollection,
  targetId: number | string,
) {
  const fieldName = DIRECT_REL_MAP[ownerCollection]?.[targetCollection]
  if (!fieldName) return

  const isVersioned = VERSIONED_COLLECTIONS.has(ownerCollection)
  try {
    const doc = (await req.payload.findByID({
      collection: ownerCollection,
      id: ownerId,
      depth: 0,
      draft: isVersioned,
      user: req.user,
      overrideAccess: false,
      req,
    })) as Record<string, any>

    const current = Array.isArray(doc?.[fieldName]) ? doc[fieldName] : []
    const targetStr = String(targetId)
    const filtered = current
      .map((item: unknown) => extractId(item))
      .filter(
        (itemId: number | string | null): itemId is number | string =>
          itemId !== null && String(itemId) !== targetStr,
      )

    if (filtered.length === current.length) return

    await req.payload.update({
      collection: ownerCollection,
      id: ownerId,
      data: {
        [fieldName]: filtered,
      } as any,
      ...(isVersioned ? { draft: doc?._status === 'draft' } : {}),
      user: req.user,
      overrideAccess: false,
      req,
    })
  } catch {
    // Ignore if owner doc cannot be updated or doesn't exist
  }
}

export const contentLinkEndpoints: Endpoint[] = [
  {
    path: '/content-links/for-doc',
    method: 'get',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const url = new URL(req.url || '', 'https://localhost')
      const collection = url.searchParams.get('collection')
      const rawId = url.searchParams.get('id')
      const docId = extractId(rawId)

      if (!isLinkableCollection(collection) || docId === null) {
        return Response.json({ error: 'Invalid collection or id' }, { status: 400 })
      }

      try {
        const isVersioned = VERSIONED_COLLECTIONS.has(collection)
        const currentDoc = (await req.payload.findByID({
          collection,
          id: docId,
          depth: 1,
          draft: isVersioned,
          user: req.user,
          overrideAccess: false,
          req,
        })) as Record<string, any>

        const bundleId = extractId(currentDoc?.contentBundle)
        let bundle: {
          id: number | string
          title: string
          occasion?: string | null
          eventDate?: string | null
          autoCreated?: boolean
        } | null = null

        const linkedMap = new Map<string, NormalizedLinkedItem>()
        const selfKey = `${collection}:${docId}`

        if (bundleId !== null) {
          try {
            const bundleDoc = (await req.payload.findByID({
              collection: 'content-bundles',
              id: bundleId,
              depth: 0,
              user: req.user,
              overrideAccess: false,
              req,
            })) as Record<string, any>

            if (bundleDoc) {
              bundle = {
                id: bundleDoc.id,
                title: bundleDoc.title,
                occasion: bundleDoc.occasion || null,
                eventDate: bundleDoc.eventDate || null,
                autoCreated: Boolean(bundleDoc.autoCreated),
              }
            }

            const siblingResults = await Promise.all(
              LINKABLE_COLLECTIONS.map((col) =>
                req.payload
                  .find({
                    collection: col,
                    where: { contentBundle: { equals: bundleId } },
                    depth: 1,
                    limit: 50,
                    draft: VERSIONED_COLLECTIONS.has(col),
                    user: req.user,
                    overrideAccess: false,
                    req,
                  })
                  .then((res) => ({ col, docs: res.docs as Record<string, any>[] }))
                  .catch(() => ({ col, docs: [] as Record<string, any>[] })),
              ),
            )

            for (const { col, docs } of siblingResults) {
              for (const doc of docs) {
                const key = `${col}:${doc.id}`
                if (key === selfKey) continue
                linkedMap.set(key, normalizeDoc(doc, col, { via: 'bundle' }))
              }
            }
          } catch {
            // Bundle may have been deleted
          }
        }

        const forwardMap = DIRECT_REL_MAP[collection]
        for (const [targetCol, fieldName] of Object.entries(forwardMap) as Array<
          [LinkableCollection, string]
        >) {
          const relValues = Array.isArray(currentDoc?.[fieldName]) ? currentDoc[fieldName] : []
          for (const rel of relValues) {
            if (!rel) continue
            const relId = extractId(rel)
            if (relId === null) continue
            const key = `${targetCol}:${relId}`
            if (key === selfKey || linkedMap.has(key)) continue

            if (typeof rel === 'object' && 'title' in rel) {
              linkedMap.set(key, normalizeDoc(rel, targetCol, { via: 'direct' }))
            } else {
              try {
                const fetched = (await req.payload.findByID({
                  collection: targetCol,
                  id: relId,
                  depth: 1,
                  draft: VERSIONED_COLLECTIONS.has(targetCol),
                  user: req.user,
                  overrideAccess: false,
                  req,
                })) as Record<string, any>
                if (fetched) {
                  linkedMap.set(key, normalizeDoc(fetched, targetCol, { via: 'direct' }))
                }
              } catch {
                // Skip deleted target
              }
            }
          }
        }

        const reverseQueries: Array<
          Promise<{ col: LinkableCollection; docs: Record<string, any>[] }>
        > = []
        for (const ownerCol of LINKABLE_COLLECTIONS) {
          const fieldName = DIRECT_REL_MAP[ownerCol]?.[collection]
          if (!fieldName) continue
          reverseQueries.push(
            req.payload
              .find({
                collection: ownerCol,
                where: { [fieldName]: { equals: docId } },
                depth: 1,
                limit: 30,
                draft: VERSIONED_COLLECTIONS.has(ownerCol),
                user: req.user,
                overrideAccess: false,
                req,
              })
              .then((res) => ({ col: ownerCol, docs: res.docs as Record<string, any>[] }))
              .catch(() => ({ col: ownerCol, docs: [] as Record<string, any>[] })),
          )
        }

        const reverseResults = await Promise.all(reverseQueries)
        for (const { col, docs } of reverseResults) {
          for (const doc of docs) {
            const key = `${col}:${doc.id}`
            if (key === selfKey || linkedMap.has(key)) continue
            linkedMap.set(key, normalizeDoc(doc, col, { via: 'direct' }))
          }
        }

        const linked = Array.from(linkedMap.values())

        const suggestions: NormalizedLinkedItem[] = []
        const suggestionKeys = new Set<string>([selfKey, ...linkedMap.keys()])
        const currentTitle = typeof currentDoc?.title === 'string' ? currentDoc.title : ''
        const titleTokens = tokenizeArabicTitle(currentTitle)
        const pubDateStr =
          typeof currentDoc?.publishedAt === 'string' ? currentDoc.publishedAt : null
        const pubTime = pubDateStr ? new Date(pubDateStr).getTime() : NaN
        const hasValidDate = Number.isFinite(pubTime)
        const occasion = typeof currentDoc?.occasion === 'string' ? currentDoc.occasion : null

        const otherCols = LINKABLE_COLLECTIONS.filter((c) => c !== collection)
        const candidateBuckets = await Promise.all(
          otherCols.map(async (targetCol) => {
            const orConditions: any[] = []

            if (hasValidDate && targetCol !== 'books') {
              const fiveDaysMs = 5 * 24 * 60 * 60 * 1000
              orConditions.push({
                and: [
                  {
                    publishedAt: {
                      greater_than_equal: new Date(pubTime - fiveDaysMs).toISOString(),
                    },
                  },
                  {
                    publishedAt: {
                      less_than_equal: new Date(pubTime + fiveDaysMs).toISOString(),
                    },
                  },
                ],
              })
            }

            if (titleTokens.length > 0) {
              for (const tok of titleTokens.slice(0, 3)) {
                orConditions.push({ title: { contains: tok } })
              }
            }

            if (
              occasion &&
              (targetCol === 'videos' || targetCol === 'audio' || targetCol === 'galleries')
            ) {
              orConditions.push({ occasion: { equals: occasion } })
            }

            if (orConditions.length === 0) return { col: targetCol, docs: [] as Record<string, any>[] }

            try {
              const res = await req.payload.find({
                collection: targetCol,
                where: { or: orConditions },
                depth: 1,
                limit: 8,
                sort: '-publishedAt',
                draft: VERSIONED_COLLECTIONS.has(targetCol),
                user: req.user,
                overrideAccess: false,
                req,
              })
              return { col: targetCol, docs: res.docs as Record<string, any>[] }
            } catch {
              return { col: targetCol, docs: [] as Record<string, any>[] }
            }
          }),
        )

        const scored: Array<{ score: number; item: NormalizedLinkedItem }> = []
        for (const { col, docs } of candidateBuckets) {
          for (const doc of docs) {
            const key = `${col}:${doc.id}`
            if (suggestionKeys.has(key)) continue
            suggestionKeys.add(key)

            let score = 0
            let reason = ''

            const candTitle = typeof doc.title === 'string' ? doc.title : ''
            const candTokens = new Set(tokenizeArabicTitle(candTitle))
            const overlap = titleTokens.filter((t) => candTokens.has(t)).length
            if (overlap >= 2) {
              score += overlap * 3
              reason = 'تشابه في العنوان'
            } else if (overlap === 1) {
              score += 2
              reason = 'كلمة مشتركة في العنوان'
            }

            if (hasValidDate && typeof doc.publishedAt === 'string') {
              const diffDays = Math.abs(new Date(doc.publishedAt).getTime() - pubTime) / 86400000
              if (Number.isFinite(diffDays) && diffDays <= 5) {
                score += diffDays <= 1.5 ? 5 : 3
                reason = diffDays <= 1.5 ? 'نفس التاريخ' : 'تاريخ نشر متقارب'
              }
            }

            if (occasion && doc.occasion && doc.occasion === occasion) {
              score += 2
              if (!reason) reason = 'نفس المناسبة'
            }

            if (score >= 3) {
              scored.push({
                score,
                item: normalizeDoc(doc, col, { matchReason: reason || 'محتوى مشابه' }),
              })
            }
          }
        }

        scored.sort((a, b) => b.score - a.score)
        for (const entry of scored.slice(0, 6)) {
          suggestions.push(entry.item)
        }

        return Response.json({
          bundle,
          linked,
          suggestions,
        })
      } catch (err: any) {
        req.payload.logger.error(`Error loading content links: ${err?.message || err}`)
        return Response.json({ error: 'Failed to load content links' }, { status: 500 })
      }
    },
  },

  {
    path: '/content-links/search',
    method: 'get',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const url = new URL(req.url || '', 'https://localhost')
      const q = (url.searchParams.get('q') || '').trim()
      const typeParam = url.searchParams.get('type') || 'all'
      const excludeCollection = url.searchParams.get('excludeCollection')
      const excludeId = extractId(url.searchParams.get('excludeId'))
      const excludeKey =
        excludeCollection && excludeId !== null ? `${excludeCollection}:${excludeId}` : ''

      const targetCols: LinkableCollection[] = isLinkableCollection(typeParam)
        ? [typeParam]
        : LINKABLE_COLLECTIONS

      const perColLimit = targetCols.length === 1 ? 18 : 6

      try {
        const results = await Promise.all(
          targetCols.map(async (col) => {
            const where: any = q
              ? {
                  or: [{ title: { contains: q } }, { slug: { contains: q } }],
                }
              : undefined

            try {
              const res = await req.payload.find({
                collection: col,
                ...(where ? { where } : {}),
                depth: 1,
                limit: perColLimit,
                sort: col === 'books' ? '-updatedAt' : '-publishedAt',
                draft: VERSIONED_COLLECTIONS.has(col),
                user: req.user,
                overrideAccess: false,
                req,
              })
              return (res.docs as Record<string, any>[])
                .filter((doc) => `${col}:${doc.id}` !== excludeKey)
                .map((doc) => normalizeDoc(doc, col))
            } catch {
              return [] as NormalizedLinkedItem[]
            }
          }),
        )

        const items = results
          .flat()
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
          .slice(0, 24)

        return Response.json({ items })
      } catch (err: any) {
        req.payload.logger.error(`Error searching linkable content: ${err?.message || err}`)
        return Response.json({ error: 'Search failed' }, { status: 500 })
      }
    },
  },

  {
    path: '/content-links/link',
    method: 'post',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      try {
        const body = await readJsonBody(req)
        const sourceCol = body?.sourceCollection
        const targetCol = body?.targetCollection
        const sourceId = extractId(body?.sourceId)
        const targetId = extractId(body?.targetId)

        if (
          !isLinkableCollection(sourceCol) ||
          !isLinkableCollection(targetCol) ||
          sourceId === null ||
          targetId === null
        ) {
          return Response.json({ error: 'Invalid link parameters' }, { status: 400 })
        }

        if (sourceCol === targetCol && String(sourceId) === String(targetId)) {
          return Response.json({ error: 'Cannot link a document to itself' }, { status: 400 })
        }

        const [sourceDoc, targetDoc] = (await Promise.all([
          req.payload.findByID({
            collection: sourceCol,
            id: sourceId,
            depth: 0,
            draft: VERSIONED_COLLECTIONS.has(sourceCol),
            user: req.user,
            overrideAccess: false,
            req,
          }),
          req.payload.findByID({
            collection: targetCol,
            id: targetId,
            depth: 0,
            draft: VERSIONED_COLLECTIONS.has(targetCol),
            user: req.user,
            overrideAccess: false,
            req,
          }),
        ])) as [Record<string, any>, Record<string, any>]

        const sourceBundleId = extractId(sourceDoc?.contentBundle)
        const targetBundleId = extractId(targetDoc?.contentBundle)

        let activeBundleId: number | string

        if (sourceBundleId === null && targetBundleId === null) {
          const created = await req.payload.create({
            collection: 'content-bundles',
            data: {
              title: String(sourceDoc?.title || targetDoc?.title || 'ملف مرتبط').slice(0, 180),
              eventDate: sourceDoc?.publishedAt || targetDoc?.publishedAt || undefined,
              occasion: sourceDoc?.occasion || targetDoc?.occasion || undefined,
              autoCreated: true,
            },
            user: req.user,
            overrideAccess: false,
            req,
          })
          activeBundleId = created.id
          await updateDocBundleSafely(req, sourceCol, sourceId, activeBundleId)
          await updateDocBundleSafely(req, targetCol, targetId, activeBundleId)
        } else if (sourceBundleId !== null && targetBundleId === null) {
          activeBundleId = sourceBundleId
          await updateDocBundleSafely(req, targetCol, targetId, activeBundleId)
        } else if (sourceBundleId === null && targetBundleId !== null) {
          activeBundleId = targetBundleId
          await updateDocBundleSafely(req, sourceCol, sourceId, activeBundleId)
        } else if (String(sourceBundleId) === String(targetBundleId)) {
          activeBundleId = sourceBundleId!
        } else {
          activeBundleId = sourceBundleId!
          for (const col of LINKABLE_COLLECTIONS) {
            const members = await req.payload.find({
              collection: col,
              where: { contentBundle: { equals: targetBundleId } },
              depth: 0,
              limit: 100,
              draft: VERSIONED_COLLECTIONS.has(col),
              user: req.user,
              overrideAccess: false,
              req,
            })
            for (const member of members.docs) {
              await updateDocBundleSafely(req, col, member.id, activeBundleId)
            }
          }
          try {
            await req.payload.delete({
              collection: 'content-bundles',
              id: targetBundleId!,
              user: req.user,
              overrideAccess: false,
              req,
            })
          } catch {
            // Ignore cleanup failure
          }
        }

        await revalidateBundleMembers(req.payload, activeBundleId, req)

        return Response.json({ success: true, bundleId: activeBundleId })
      } catch (err: any) {
        req.payload.logger.error(`Error linking content: ${err?.message || err}`)
        return Response.json({ error: err?.message || 'Link failed' }, { status: 500 })
      }
    },
  },

  {
    path: '/content-links/unlink',
    method: 'post',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      try {
        const body = await readJsonBody(req)
        const sourceCol = body?.sourceCollection
        const targetCol = body?.targetCollection
        const sourceId = extractId(body?.sourceId)
        const targetId = extractId(body?.targetId)

        if (
          !isLinkableCollection(sourceCol) ||
          !isLinkableCollection(targetCol) ||
          sourceId === null ||
          targetId === null
        ) {
          return Response.json({ error: 'Invalid unlink parameters' }, { status: 400 })
        }

        const [sourceDoc, targetDoc] = (await Promise.all([
          req.payload.findByID({
            collection: sourceCol,
            id: sourceId,
            depth: 0,
            draft: VERSIONED_COLLECTIONS.has(sourceCol),
            user: req.user,
            overrideAccess: false,
            req,
          }),
          req.payload.findByID({
            collection: targetCol,
            id: targetId,
            depth: 0,
            draft: VERSIONED_COLLECTIONS.has(targetCol),
            user: req.user,
            overrideAccess: false,
            req,
          }),
        ])) as [Record<string, any>, Record<string, any>]

        const sourceBundleId = extractId(sourceDoc?.contentBundle)
        const targetBundleId = extractId(targetDoc?.contentBundle)

        if (
          sourceBundleId !== null &&
          targetBundleId !== null &&
          String(sourceBundleId) === String(targetBundleId)
        ) {
          await updateDocBundleSafely(req, targetCol, targetId, null)

          try {
            const bundleDoc = (await req.payload.findByID({
              collection: 'content-bundles',
              id: sourceBundleId,
              depth: 0,
              user: req.user,
              overrideAccess: false,
              req,
            })) as Record<string, any>

            if (bundleDoc?.autoCreated) {
              const remaining: Array<{ col: LinkableCollection; id: number | string }> = []
              for (const col of LINKABLE_COLLECTIONS) {
                const res = await req.payload.find({
                  collection: col,
                  where: { contentBundle: { equals: sourceBundleId } },
                  depth: 0,
                  limit: 3,
                  draft: VERSIONED_COLLECTIONS.has(col),
                  user: req.user,
                  overrideAccess: false,
                  req,
                })
                for (const d of res.docs) {
                  remaining.push({ col, id: d.id })
                }
              }

              if (remaining.length <= 1) {
                for (const lone of remaining) {
                  await updateDocBundleSafely(req, lone.col, lone.id, null)
                }
                await req.payload.delete({
                  collection: 'content-bundles',
                  id: sourceBundleId,
                  user: req.user,
                  overrideAccess: false,
                  req,
                })
              }
            }
          } catch {
            // Non-fatal cleanup error
          }
        }

        await Promise.all([
          removeDirectRelation(req, sourceCol, sourceId, targetCol, targetId),
          removeDirectRelation(req, targetCol, targetId, sourceCol, sourceId),
        ])

        await Promise.all([
          revalidateBundleMembers(req.payload, sourceBundleId, req),
          Promise.resolve(revalidateItemSurface(sourceCol, sourceDoc?.slug)),
          Promise.resolve(revalidateItemSurface(targetCol, targetDoc?.slug)),
        ])

        return Response.json({ success: true })
      } catch (err: any) {
        req.payload.logger.error(`Error unlinking content: ${err?.message || err}`)
        return Response.json({ error: err?.message || 'Unlink failed' }, { status: 500 })
      }
    },
  },

  {
    path: '/content-links/bundle',
    method: 'patch',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      try {
        const body = await readJsonBody(req)
        const bundleId = extractId(body?.bundleId)
        const title = (typeof body?.title === 'string' ? body.title : '').trim()

        if (bundleId === null || !title) {
          return Response.json({ error: 'bundleId and title are required' }, { status: 400 })
        }

        const updated = await req.payload.update({
          collection: 'content-bundles',
          id: bundleId,
          data: {
            title,
            autoCreated: false,
          },
          user: req.user,
          overrideAccess: false,
          req,
        })

        await revalidateBundleMembers(req.payload, bundleId, req)

        return Response.json({ success: true, bundle: { id: updated.id, title: updated.title } })
      } catch (err: any) {
        req.payload.logger.error(`Error renaming bundle: ${err?.message || err}`)
        return Response.json({ error: err?.message || 'Update failed' }, { status: 500 })
      }
    },
  },

  {
    path: '/content-links/batch-summary',
    method: 'get',
    handler: async (req: PayloadRequest) => {
      if (!req.user) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 })
      }

      const url = new URL(req.url || '', 'https://localhost')
      const rawIds = (url.searchParams.get('bundleIds') || '')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => /^\d+$/.test(s))
        .map((s) => Number(s))

      const bundleIds = Array.from(new Set(rawIds)).slice(0, 100)
      if (bundleIds.length === 0) {
        return Response.json({ bundles: {} })
      }

      const summaryMap: Record<string, Record<LinkableCollection, number>> = {}
      for (const bid of bundleIds) {
        summaryMap[String(bid)] = {
          posts: 0,
          videos: 0,
          audio: 0,
          galleries: 0,
          books: 0,
        }
      }

      try {
        const results = await Promise.all(
          LINKABLE_COLLECTIONS.map((col) =>
            req.payload
              .find({
                collection: col,
                where: { contentBundle: { in: bundleIds } },
                depth: 0,
                limit: 500,
                pagination: false,
                select: {
                  contentBundle: true,
                } as any,
                draft: VERSIONED_COLLECTIONS.has(col),
                user: req.user,
                overrideAccess: false,
                req,
              })
              .then((res) => ({ col, docs: res.docs as Array<Record<string, any>> }))
              .catch(() => ({ col, docs: [] as Array<Record<string, any>> })),
          ),
        )

        for (const { col, docs } of results) {
          for (const doc of docs) {
            const bid = extractId(doc?.contentBundle)
            if (bid !== null && summaryMap[String(bid)]) {
              summaryMap[String(bid)][col] += 1
            }
          }
        }

        return Response.json({ bundles: summaryMap })
      } catch (err: any) {
        req.payload.logger.error(`Error loading batch bundle summary: ${err?.message || err}`)
        return Response.json({ error: 'Failed to load batch summary' }, { status: 500 })
      }
    },
  },
]
