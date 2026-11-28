import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

const getVideosSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL =
      process.env.NEXT_PUBLIC_SERVER_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      'https://example.com'

    const [videosResult, seriesResult] = await Promise.all([
      payload.find({
        collection: 'videos',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1000,
        pagination: false,
        select: {
          slug: true,
          updatedAt: true,
        },
      }),
      payload.find({
        collection: 'video-series',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 200,
        pagination: false,
        select: {
          slug: true,
          updatedAt: true,
        },
      }),
    ])

    const dateFallback = new Date().toISOString()

    const videoEntries = (videosResult.docs || [])
      .filter((v) => Boolean(v?.slug))
      .map((v) => ({
        loc: `${SITE_URL}/videos/${encodeURIComponent(v.slug!)}`,
        lastmod: v.updatedAt || dateFallback,
      }))

    const seriesEntries = (seriesResult.docs || [])
      .filter((s) => Boolean(s?.slug))
      .map((s) => ({
        loc: `${SITE_URL}/videos/series/${encodeURIComponent(s.slug!)}`,
        lastmod: s.updatedAt || dateFallback,
      }))

    return [
      {
        loc: `${SITE_URL}/videos`,
        lastmod: dateFallback,
      },
      {
        loc: `${SITE_URL}/videos/series`,
        lastmod: dateFallback,
      },
      ...seriesEntries,
      ...videoEntries,
    ]
  },
  ['videos-sitemap'],
  {
    tags: ['videos-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getVideosSitemap()

  return getServerSideSitemap(sitemap)
}

