import React from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { TickerClient, type TickerItem } from './TickerClient'
import { mockFallbackPosts } from '@/blocks/portal/shared/mockFallbacks'

type TickerBlockProps = {
  id?: string
  badgeText?: string
  autoFetchLatest?: boolean
  items?: {
    text: string
    url?: string
    time?: string
  }[]
  showAudioBrief?: boolean
}

export const TickerBlock: React.FC<TickerBlockProps> = async (props) => {
  const {
    id,
    badgeText = 'عاجل',
    autoFetchLatest = true,
    items: manualItems,
    showAudioBrief = true,
  } = props

  let tickerItems: TickerItem[] = []

  if (autoFetchLatest) {
    try {
      const payload = await getPayload({ config: configPromise })
      const posts = await payload.find({
        collection: 'posts',
        limit: 5,
        sort: '-publishedAt',
        select: {
          title: true,
          slug: true,
          publishedAt: true,
        },
      })

      if (posts.docs && posts.docs.length > 0) {
        tickerItems = posts.docs.map((post) => ({
          id: post.id,
          text: post.title,
          url: `/posts/${post.slug}`,
          time: post.publishedAt
            ? new Date(post.publishedAt).toLocaleTimeString('ar-EG', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'الآن',
        }))
      }
    } catch {
      // Fallback
    }

    if (tickerItems.length === 0) {
      tickerItems = mockFallbackPosts.slice(0, 4).map((post, idx) => ({
        id: post.id,
        text: post.title,
        url: `/posts/${post.slug}`,
        time: idx === 0 ? 'منذ ١٠ د' : idx === 1 ? 'منذ ٣٥ د' : 'منذ ساعة',
      }))
    }
  } else if (manualItems && manualItems.length > 0) {
    tickerItems = manualItems.map((item, idx) => ({
      id: idx,
      text: item.text,
      url: item.url,
      time: item.time,
    }))
  }

  if (tickerItems.length === 0) return null

  return (
    <div className="container my-6" id={id ? `block-${id}` : undefined}>
      <TickerClient
        badgeText={badgeText}
        items={tickerItems}
        showAudioBrief={showAudioBrief}
      />
    </div>
  )
}
