'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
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
    <section className="relative w-full my-6 sm:my-8" dir={siteConfig.locale.direction}>
      {/* 1. Portal Section Header */}
      {showHeader && (
        <PortalSectionHeader
          title={title}
          subtitle={subtitle}
          linkUrl="/tweets"
          linkText={tLabel('View All Updates', 'عرض كل التدوينات')}
          icon={<span className="text-sm font-black select-none">𝕏</span>}
        />
      )}

      {/* 2. Compact Feed Column Container */}
      <div className="max-w-xl mx-auto">
        {/* Compact Profile Header */}
        {showProfileHeader && <ProfileHeader totalTweets={totalDocs} />}

        {/* 3. Natural Flow Tweets Preview (No nested scroll) */}
        <div className="space-y-3">
          {visibleTweets.map((tweet) => (
            <TweetCard key={tweet.id} tweet={tweet} clampLines={4} />
          ))}
        </div>

        {/* 4. Show more inline + full archive CTA */}
        <div className="pt-4 space-y-2.5">
          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 4)}
              className="w-full rounded-xl border border-border/80 bg-muted/40 px-4 py-2 text-xs sm:text-sm font-semibold text-foreground transition-colors hover:bg-muted hover:border-primary/40"
            >
              {tLabel('Show More Updates', 'عرض المزيد من التدوينات')}
            </button>
          )}
          <Link
            href="/tweets"
            className="group/archive w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/80 bg-card px-4 py-2.5 text-xs sm:text-sm font-semibold text-foreground transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground active:scale-[0.99]"
          >
            <span>
              {tLabel(
                `Browse full archive (${totalDocs} posts)`,
                `تصفح أرشيف التدوينات الكامل (${totalDocs} تدوينة)`,
              )}
            </span>
            <ChevronLeft className="h-4 w-4 transition-transform duration-200 group-hover/archive:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  )
}
