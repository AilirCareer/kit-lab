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
import { queryAudioBySlug } from '../query'
import { AudioDetailClient } from './AudioDetailClient'

export async function generateStaticParams() {
  if (skipStaticParams) return []

  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'audio',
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
      .map((a) => ({ slug: a.slug || String(a.id) }))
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
    const audio = await queryAudioBySlug(decodedSlug, { draft })
    if (!audio) return {}
    return await generateMeta({ doc: audio })
  } catch {
    return {}
  }
}

export default async function AudioDetailPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug).trim()

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)
  const audio = await queryAudioBySlug(decodedSlug, { draft })

  if (!audio) {
    return <PayloadRedirects url={`/audio/${decodedSlug}`} />
  }

  let linkedContent: FrontendLinkedContent | null = null
  try {
    linkedContent = await getLinkedContentForDoc(payload, {
      collection: 'audio',
      id: audio.id,
      contentBundle: audio.contentBundle,
      directLinks: {
        posts: audio.relatedPosts,
        videos: audio.relatedVideos,
        books: audio.relatedBooks,
        audio: audio.relatedAudio,
      },
    })
  } catch {
    linkedContent = null
  }

  return (
    <>
      {draft && <LivePreviewListener />}
      <PayloadRedirects disableNotFound url={`/audio/${decodedSlug}`} />
      <AudioDetailClient audio={audio} linkedContent={linkedContent} />
    </>
  )
}
