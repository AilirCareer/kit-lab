import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { TweetsArchiveClient } from './TweetsArchiveClient'
import { ArticleSearchHighlighter } from '@/components/Search/ArticleSearchHighlighter'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${tLabel('Micro-posts', 'التدوينات')} | ${siteConfig.identity.name}`,
  description: siteConfig.identity.defaultDescription,
}

export default async function TweetsArchivePage() {
  if (!siteConfig.features.modules.microPosts) notFound()
  const payload = await getPayload({ config: configPromise })

  let tweets: any[] = []
  let totalDocs = 0

  try {
    const result = await payload.find({
      collection: 'tweets' as any,
      where: {
        _status: {
          equals: 'published',
        },
      },
      sort: '-publishedAt',
      limit: 500,
      depth: 1,
    })

    tweets = result.docs
    totalDocs = result.totalDocs

    if (!tweets || tweets.length === 0) {
      const fallback = await payload.find({
        collection: 'tweets' as any,
        sort: '-publishedAt',
        limit: 500,
        depth: 1,
      })
      tweets = fallback.docs
      totalDocs = fallback.totalDocs
    }
  } catch (error) {
    console.error('Error fetching tweets archive:', error)
  }

  return (
    <>
      <Suspense fallback={null}>
        <TweetsArchiveClient tweets={tweets} totalDocs={totalDocs} />
      </Suspense>
      <ArticleSearchHighlighter />
    </>
  )
}
