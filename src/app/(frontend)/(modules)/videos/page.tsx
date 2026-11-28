import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { getAllVideos, getAllSeries } from '@/modules/videos/ui/queries'
import VideosPageClient from './page.client'
import type { VideoSortOption } from '@/modules/videos/ui/components/VideoFilterBar'
import { mergeOpenGraph } from '@/core/seo/mergeOpenGraph'
import { getServerSideURL } from '@/core/utilities/getURL'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export const dynamic = 'force-dynamic'
export const revalidate = 600

export async function generateMetadata(): Promise<Metadata> {
  const title = `${tLabel('Videos', 'المكتبة المرئية')} | ${siteConfig.identity.name}`
  const description = siteConfig.identity.defaultDescription
  const url = `${getServerSideURL()}/videos`

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: mergeOpenGraph({
      title,
      description,
      url,
    }),
  }
}

type Args = {
  searchParams?: Promise<{
    q?: string
    occasion?: string
    series?: string
    year?: string
    sort?: string
  }>
}

export default async function VideosPage({ searchParams: searchParamsPromise }: Args) {
  if (!siteConfig.features.modules.videos) notFound()
  const searchParams = (await searchParamsPromise) || {}
  const initialQuery = typeof searchParams.q === 'string' ? searchParams.q.trim() : ''
  const initialOccasion = typeof searchParams.occasion === 'string' ? searchParams.occasion.trim() : 'all'
  const initialSeries = typeof searchParams.series === 'string' ? searchParams.series.trim() : 'all'
  const initialYear = typeof searchParams.year === 'string' ? searchParams.year.trim() : 'all'
  const initialSort = (typeof searchParams.sort === 'string' ? searchParams.sort.trim() : 'newest') as VideoSortOption

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)

  const [videos, seriesList] = await Promise.all([
    getAllVideos({ limit: 300, draft }),
    getAllSeries({ draft }),
  ])

  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      {draft && <LivePreviewListener />}
      <VideosPageClient
        initialVideos={videos}
        seriesList={seriesList}
        initialQuery={initialQuery}
        initialOccasion={initialOccasion}
        initialSeries={initialSeries}
        initialYear={initialYear}
        initialSort={initialSort}
      />
    </Suspense>
  )
}
