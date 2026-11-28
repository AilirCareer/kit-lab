import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

const getBooksSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL =
      process.env.NEXT_PUBLIC_SERVER_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      'https://example.com'

    const results = await payload.find({
      collection: 'books',
      overrideAccess: false,
      draft: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      select: {
        slug: true,
        updatedAt: true,
      },
    })

    const dateFallback = new Date().toISOString()

    const sitemap = results.docs
      ? results.docs
          .filter((book) => Boolean(book?.slug))
          .map((book) => ({
            loc: `${SITE_URL}/books/${book?.slug}`,
            lastmod: book.updatedAt || dateFallback,
          }))
      : []

    return [
      {
        loc: `${SITE_URL}/books`,
        lastmod: dateFallback,
      },
      ...sitemap,
    ]
  },
  ['books-sitemap'],
  {
    tags: ['books-sitemap'],
  },
)

export async function GET() {
  const sitemap = await getBooksSitemap()

  return getServerSideSitemap(sitemap)
}
