import type { Metadata } from 'next'
import React from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { VideoSeries } from '@/payload-types'
import { generateMeta } from '@/core/seo/generateMeta'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'
import { getVideoBySlug, getSeriesEpisodes, getAllVideos, getSeriesBySlug } from '@/modules/videos/ui/queries'
import { getRecommendedVideos } from '@/modules/videos/ui/helpers'
import WatchVideoClient from './page.client'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { getLinkedContentForDoc, type FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'

export async function generateStaticParams() {
  if (skipStaticParams) return []

  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'videos',
      draft: false,
      limit: 1000,
      overrideAccess: false,
      pagination: false,
      select: {
        slug: true,
        id: true,
      },
      where: {
        _status: { equals: 'published' },
      },
    })

    return (result.docs || [])
      .map((v) => ({ slug: v.slug || String(v.id) }))
      .filter((param) => Boolean(param.slug))
  } catch {
    return []
  }
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  try {
    const { slug = '' } = await paramsPromise
    const decodedSlug = decodeURIComponent(slug).trim()
    const payload = await getPayload({ config: configPromise })
    const { draft } = await resolveDraftAccess(payload)
    const video = await getVideoBySlug(decodedSlug, { draft })
    if (!video) return {}
    return await generateMeta({ doc: video })
  } catch {
    return {}
  }
}

export default async function VideoWatchPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug).trim()

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)

  const video = await getVideoBySlug(decodedSlug, { draft })

  if (!video) {
    return <PayloadRedirects url={`/videos/${decodedSlug}`} />
  }

  // If video has a series, fetch the series and its episodes
  let series: VideoSeries | null = null
  let seriesEpisodes: any[] = []

  const seriesId =
    typeof video.series === 'object' && video.series !== null
      ? video.series.id
      : typeof video.series === 'number'
        ? video.series
        : null

  if (seriesId) {
    if (typeof video.series === 'object' && video.series !== null) {
      series = video.series as VideoSeries
    } else {
      try {
        series = await getSeriesBySlug(seriesId, { draft })
      } catch {
        // fallback
      }
    }
    seriesEpisodes = await getSeriesEpisodes(seriesId, { draft })
  }

  // Get sample of videos for recommendations (strictly published unless draft mode)
  let recommendedVideos: any[] = []
  try {
    const candidateVideos = await getAllVideos({ limit: 30, draft })
    recommendedVideos = getRecommendedVideos(video, candidateVideos, 8)
  } catch {
    // fallback
  }

  let linkedContent: FrontendLinkedContent | null = null
  try {
    linkedContent = await getLinkedContentForDoc(payload, {
      collection: 'videos',
      id: video.id,
      contentBundle: video.contentBundle,
      directLinks: {
        posts: video.relatedPosts,
        books: video.relatedBooks,
      },
    })
  } catch {
    linkedContent = null
  }

  return (
    <>
      {draft && <LivePreviewListener />}
      <WatchVideoClient
        video={video}
        series={series}
        seriesEpisodes={seriesEpisodes}
        recommendedVideos={recommendedVideos}
        linkedContent={linkedContent}
      />
    </>
  )
}
