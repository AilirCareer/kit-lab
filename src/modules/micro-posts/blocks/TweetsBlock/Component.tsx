import React from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { tLabel } from '@/core/i18n'
import type { TweetDoc } from '@/modules/micro-posts/types'
import { TweetsBlockClient } from './TweetsBlockClient'

export type TweetsBlockServerProps = {
  id?: string
  showHeader?: boolean
  eyebrow?: string
  title?: string
  subtitle?: string
  limit?: number
  showProfileHeader?: boolean
  feedStyle?: 'stream' | 'slider'
  disableInnerContainer?: boolean
}

export const TweetsBlock: React.FC<TweetsBlockServerProps> = async (props) => {
  const {
    id,
    showHeader = true,
    eyebrow = tLabel('Micro-posts', 'منصة إكس (X)'),
    title = tLabel('Short-form Updates', 'التدوينات والمشاركات'),
    subtitle = tLabel('Latest updates and short commentary', 'أحدث التدوينات والمشاركات القصيرة'),
    limit = 50,
    showProfileHeader = true,
    feedStyle = 'stream',
    disableInnerContainer,
  } = props

  let tweets: TweetDoc[] = []
  let totalDocs = 0

  try {
    const payload = await getPayload({ config: configPromise })

    // Primary query: Published tweets sorted newest first
    const result = await payload.find({
      collection: 'tweets' as any,
      draft: false,
      where: {
        _status: {
          equals: 'published',
        },
      },
      sort: '-publishedAt',
      limit: limit || 20,
      depth: 1,
    })

    tweets = ((result.docs || []) as TweetDoc[]).filter((t) => t._status === 'published')
    totalDocs = result.totalDocs
  } catch (error) {
    console.error('Error fetching tweets in TweetsBlock:', error)
    tweets = []
  }

  if (!tweets || tweets.length === 0) {
    return null
  }

  const content = (
    <TweetsBlockClient
      tweets={tweets}
      totalDocs={totalDocs}
      showHeader={showHeader}
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      showProfileHeader={showProfileHeader}
      feedStyle={feedStyle}
    />
  )

  if (disableInnerContainer) {
    return (
      <div id={id ? `block-${id}` : undefined} className="w-full">
        {content}
      </div>
    )
  }

  return (
    <div id={id ? `block-${id}` : undefined} className="container my-6 sm:my-8">
      {content}
    </div>
  )
}
