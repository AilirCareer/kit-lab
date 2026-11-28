import type { Metadata } from 'next'
import { siteConfig } from '@/config/site.config'
import { getServerSideURL } from '@/core/utilities/getURL'

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  const defaultOpenGraph: Metadata['openGraph'] = {
    type: 'website',
    description: siteConfig.identity.defaultDescription,
    images: [
      {
        url: `${getServerSideURL()}${siteConfig.branding.ogImageUrl}`,
      },
    ],
    siteName: siteConfig.identity.name,
    title: siteConfig.identity.name,
  }

  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
