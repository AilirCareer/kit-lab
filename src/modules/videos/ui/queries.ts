import { cache } from 'react'
import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import type { Video, VideoSeries } from '@/payload-types'

export async function getAllVideos(options?: {
  limit?: number
  sort?: string
  where?: Where
  draft?: boolean
}): Promise<Video[]> {
  try {
    const payload = await getPayload({ config: configPromise })
    const draft = Boolean(options?.draft)

    const baseWhere: Where[] = draft ? [] : [{ _status: { equals: 'published' } }]
    const userWhere: Where[] = options?.where ? [options.where] : []
    const combinedWhere: Where | undefined =
      baseWhere.length + userWhere.length > 1
        ? { and: [...baseWhere, ...userWhere] }
        : baseWhere.length === 1
          ? baseWhere[0]
          : userWhere.length === 1
            ? userWhere[0]
            : undefined

    let result = await payload.find({
      collection: 'videos',
      depth: 1,
      draft,
      limit: options?.limit ?? 300,
      pagination: false,
      sort: options?.sort ?? '-publishedAt',
      where: combinedWhere,
      overrideAccess: draft,
    })

    if (!result.docs?.length) {
      result = await payload.find({
        collection: 'videos',
        depth: 1,
        draft,
        limit: options?.limit ?? 300,
        pagination: false,
        sort: options?.sort ?? '-publishedAt',
        where: combinedWhere,
        overrideAccess: true,
      })
    }

    const docs = (result.docs || []) as Video[]
    return draft ? docs : docs.filter((v) => v._status === 'published')
  } catch (err) {
    console.error('Error in getAllVideos:', err)
    return []
  }
}

export const getVideoBySlug = cache(
  async (slugOrId: string | number, options?: { draft?: boolean }): Promise<Video | null> => {
    try {
      const payload = await getPayload({ config: configPromise })
      const decoded =
        typeof slugOrId === 'string' ? decodeURIComponent(slugOrId).trim() : String(slugOrId)
      const isNumeric = /^\d+$/.test(decoded)
      const draft = Boolean(options?.draft)

      const variations = Array.from(
        new Set([
          decoded,
          String(slugOrId),
          encodeURIComponent(decoded),
          decoded.replace(/هـ$/, 'ه').replace(/-هـ$/, '-ه'),
          decoded.replace(/ه$/, 'هـ').replace(/-ه$/, '-هـ'),
          decoded.replace(/\s+/g, '-'),
        ]),
      ).filter(Boolean)

      const slugWhere: Where = { or: variations.map((val) => ({ slug: { equals: val } })) }
      const combinedWhere: Where = draft
        ? slugWhere
        : { and: [{ _status: { equals: 'published' } }, slugWhere] }

      // 1. Try finding by slug (with published access check)
      let result = await payload.find({
        collection: 'videos',
        depth: 1,
        draft,
        limit: 1,
        pagination: false,
        where: combinedWhere,
        overrideAccess: draft,
      })

      if (result.docs?.length) {
        const doc = result.docs[0] as Video
        if (draft || doc._status === 'published') return doc
      }

      // 2. Fallback to overrideAccess: true (still strictly enforcing published status if not draft)
      result = await payload.find({
        collection: 'videos',
        depth: 1,
        draft,
        limit: 1,
        pagination: false,
        where: combinedWhere,
        overrideAccess: true,
      })

      if (result.docs?.length) {
        const doc = result.docs[0] as Video
        if (draft || doc._status === 'published') return doc
      }

      // 3. Lookup by numeric ID
      if (isNumeric) {
        try {
          const doc = (await payload.findByID({
            collection: 'videos',
            id: Number(decoded),
            depth: 1,
            draft,
            overrideAccess: true,
          })) as Video | null

          if (doc && (draft || doc._status === 'published')) {
            return doc
          }
        } catch {
          // not found
        }
      }
    } catch (err) {
      console.error('Error in getVideoBySlug:', err)
    }

    return null
  },
)

export async function getAllSeries(options?: { draft?: boolean }): Promise<VideoSeries[]> {
  try {
    const payload = await getPayload({ config: configPromise })
    const draft = Boolean(options?.draft)
    const where: Where | undefined = draft ? undefined : { _status: { equals: 'published' } }

    let result = await payload.find({
      collection: 'video-series',
      depth: 1,
      draft,
      limit: 50,
      pagination: false,
      sort: 'displayOrder',
      where,
      overrideAccess: draft,
    })

    if (!result.docs?.length) {
      result = await payload.find({
        collection: 'video-series',
        depth: 1,
        draft,
        limit: 50,
        pagination: false,
        sort: 'displayOrder',
        where,
        overrideAccess: true,
      })
    }

    const docs = (result.docs || []) as VideoSeries[]
    return draft ? docs : docs.filter((s) => s._status === 'published')
  } catch (err) {
    console.error('Error in getAllSeries:', err)
    return []
  }
}

export const getSeriesBySlug = cache(
  async (slugOrId: string | number, options?: { draft?: boolean }): Promise<VideoSeries | null> => {
    try {
      const payload = await getPayload({ config: configPromise })
      const decoded =
        typeof slugOrId === 'string' ? decodeURIComponent(slugOrId).trim() : String(slugOrId)
      const isNumeric = /^\d+$/.test(decoded)
      const draft = Boolean(options?.draft)

      const variations = Array.from(
        new Set([
          decoded,
          String(slugOrId),
          encodeURIComponent(decoded),
          decoded.replace(/هـ$/, 'ه').replace(/-هـ$/, '-ه'),
          decoded.replace(/ه$/, 'هـ').replace(/-ه$/, '-هـ'),
          decoded.replace(/\s+/g, '-'),
        ]),
      ).filter(Boolean)

      const slugWhere: Where = { or: variations.map((val) => ({ slug: { equals: val } })) }
      const combinedWhere: Where = draft
        ? slugWhere
        : { and: [{ _status: { equals: 'published' } }, slugWhere] }

      let result = await payload.find({
        collection: 'video-series',
        depth: 1,
        draft,
        limit: 1,
        pagination: false,
        where: combinedWhere,
        overrideAccess: draft,
      })

      if (result.docs?.length) {
        const doc = result.docs[0] as VideoSeries
        if (draft || doc._status === 'published') return doc
      }

      result = await payload.find({
        collection: 'video-series',
        depth: 1,
        draft,
        limit: 1,
        pagination: false,
        where: combinedWhere,
        overrideAccess: true,
      })

      if (result.docs?.length) {
        const doc = result.docs[0] as VideoSeries
        if (draft || doc._status === 'published') return doc
      }

      if (isNumeric) {
        try {
          const doc = (await payload.findByID({
            collection: 'video-series',
            id: Number(decoded),
            depth: 1,
            draft,
            overrideAccess: true,
          })) as VideoSeries | null

          if (doc && (draft || doc._status === 'published')) {
            return doc
          }
        } catch {
          // not found
        }
      }
    } catch (err) {
      console.error('Error in getSeriesBySlug:', err)
    }

    return null
  },
)

export const getSeriesEpisodes = cache(
  async (seriesId: number | string, options?: { draft?: boolean }): Promise<Video[]> => {
    try {
      const payload = await getPayload({ config: configPromise })
      const numId = Number(seriesId)
      const draft = Boolean(options?.draft)

      const where: Where = draft
        ? { series: { equals: numId } }
        : {
            and: [
              { series: { equals: numId } },
              { _status: { equals: 'published' } },
            ],
          }

      let result = await payload.find({
        collection: 'videos',
        depth: 1,
        draft,
        limit: 100,
        pagination: false,
        sort: 'episodeNumber',
        where,
        overrideAccess: draft,
      })

      if (!result.docs?.length) {
        result = await payload.find({
          collection: 'videos',
          depth: 1,
          draft,
          limit: 100,
          pagination: false,
          sort: 'episodeNumber',
          where,
          overrideAccess: true,
        })
      }

      const docs = (result.docs || []) as Video[]
      return draft ? docs : docs.filter((v) => v._status === 'published')
    } catch (err) {
      console.error('Error in getSeriesEpisodes:', err)
      return []
    }
  },
)
