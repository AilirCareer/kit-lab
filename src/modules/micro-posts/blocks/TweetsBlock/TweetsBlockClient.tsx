'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, MessageSquareQuote } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import type { TweetDoc } from '@/modules/micro-posts/types'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { ProfileHeader } from './ProfileHeader'
import { TweetCard } from './TweetCard'

interface TweetsBlockClientProps {
  tweets: TweetDoc[]
  totalDocs?: number
  showHeader?: boolean
  eyebrow?: string
  title?: string
  subtitle?: string
  showProfileHeader?: boolean
  feedStyle?: 'stream' | 'slider'
}

export const TweetsBlockClient: React.FC<TweetsBlockClientProps> = ({
  tweets = [],
  totalDocs = 0,
  showHeader = true,
  title = tLabel('Short-form Updates', 'التدوينات السريعة'),
  subtitle = tLabel('Latest updates and short commentary', 'أحدث التدوينات والمشاركات القصيرة'),
  showProfileHeader = true,
}) => {
  const [visibleCount, setVisibleCount] = useState(4)
  const visibleTweets = tweets.slice(0, visibleCount)
  const hasMore = visibleCount < tweets.length

  return (
    <section className="relative my-6 w-full sm:my-8">
      {/* 1. Portal Section Header */}
      {showHeader && (
        <PortalSectionHeader
          title={title}
          subtitle={subtitle}
          linkUrl="/tweets"
          linkText={tLabel('View All Updates', 'عرض كل التدوينات')}
          icon={<MessageSquareQuote className="h-4 w-4" />}
        />
      )}

      {/* 2. Compact Feed Column Container */}
      <div className="mx-auto max-w-xl">
        {/* Compact Profile Header */}
        {showProfileHeader && <ProfileHeader totalTweets={totalDocs} />}

        {/* 3. Natural Flow Tweets Preview (No nested scroll) */}
        <div className="space-y-3">
          {visibleTweets.map((tweet) => (
            <TweetCard key={tweet.id} tweet={tweet} clampLines={4} />
          ))}
        </div>

        {/* 4. Show more inline + full archive CTA */}
        <div className="space-y-2.5 pt-4">
          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 4)}
              className="min-h-[44px] w-full rounded-xl border border-border bg-muted/50 px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
            >
              {tLabel('Show More Updates', 'عرض المزيد من التدوينات')}
            </button>
          )}
          <Link
            href="/tweets"
            className="group/archive inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-card-foreground transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          >
            <span>
              {tLabel(
                `Browse full archive (${totalDocs} posts)`,
                `تصفح أرشيف التدوينات الكامل (${totalDocs} تدوينة)`,
              )}
            </span>
            <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover/archive:translate-x-0.5 rtl:rotate-180 rtl:group-hover/archive:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
