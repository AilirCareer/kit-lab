import type { Metadata } from 'next'
import React from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { generateMeta } from '@/core/seo/generateMeta'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'
import { getLinkedContentForDoc, type FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import { queryGalleryBySlug } from '../query'
import { GalleryDetailClient } from './GalleryDetailClient'

export async function generateStaticParams() {
  if (skipStaticParams) return []

  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'galleries',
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
      .map((g) => ({ slug: g.slug || String(g.id) }))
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
    const gallery = await queryGalleryBySlug(decodedSlug, { draft })
    if (!gallery) return {}
    return await generateMeta({ doc: gallery })
  } catch {
    return {}
  }
}

export default async function GalleryDetailPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug).trim()

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)
  const gallery = await queryGalleryBySlug(decodedSlug, { draft })

  if (!gallery) {
    return <PayloadRedirects url={`/galleries/${decodedSlug}`} />
  }

  let linkedContent: FrontendLinkedContent | null = null
  try {
    linkedContent = await getLinkedContentForDoc(payload, {
      collection: 'galleries',
      id: gallery.id,
      contentBundle: gallery.contentBundle,
      directLinks: {
        posts: gallery.relatedPosts,
        videos: gallery.relatedVideos,
        audio: gallery.relatedAudio,
        books: gallery.relatedBooks,
        galleries: gallery.relatedGalleries,
      },
    })
  } catch {
    linkedContent = null
  }

  return (
    <>
      {draft && <LivePreviewListener />}
      <PayloadRedirects disableNotFound url={`/galleries/${decodedSlug}`} />
      <GalleryDetailClient gallery={gallery} linkedContent={linkedContent} />
    </>
  )
}
