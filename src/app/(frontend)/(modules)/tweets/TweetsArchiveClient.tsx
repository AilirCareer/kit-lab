'use client'

import React, { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Home,
  MessageSquareQuote,
} from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import type { TweetDoc } from '@/modules/micro-posts/types'
import { ProfileHeader } from '@/modules/micro-posts/blocks/TweetsBlock/ProfileHeader'
import { TweetCard } from '@/modules/micro-posts/blocks/TweetsBlock/TweetCard'

interface TweetsArchiveClientProps {
  tweets: TweetDoc[]
  totalDocs: number
}

const STORAGE_KEY = `${siteConfig.identity.shortName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_bookmarked_tweets`
const PER_PAGE = 12

export const TweetsArchiveClient: React.FC<TweetsArchiveClientProps> = ({
  tweets: allTweets,
  totalDocs,
}) => {
  const searchParams = useSearchParams()
  const targetTweetParam = searchParams.get('tweet')
  const targetTweetId = targetTweetParam ? Number(targetTweetParam) : null

  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([])
  const searchBarRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!targetTweetId || Number.isNaN(targetTweetId)) return
    const idx = allTweets.findIndex((t) => Number(t.id) === targetTweetId)
    if (idx === -1) return

    const targetPage = Math.floor(idx / PER_PAGE) + 1
    setPage(targetPage)

    const timer = setTimeout(() => {
      const el = document.getElementById(`tweet-${targetTweetId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 120)

    return () => clearTimeout(timer)
  }, [targetTweetId, allTweets])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        setBookmarkedIds(JSON.parse(stored))
      }
    } catch {
      // Ignore
    }
  }, [])

  const handleToggleBookmark = (id: number) => {
    setBookmarkedIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // Ignore
      }
      return updated
    })
  }

  // Filtered tweets based on search query
  const filteredTweets = useMemo(() => {
    let list = allTweets

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (t) =>
          (t.text && t.text.toLowerCase().includes(q)) ||
          (t.title && t.title.toLowerCase().includes(q)),
      )
    }

    return list
  }, [allTweets, searchQuery])

  // Pagination
  const totalPages = Math.ceil(filteredTweets.length / PER_PAGE) || 1
  const paginatedTweets = useMemo(() => {
    const start = (page - 1) * PER_PAGE
    return filteredTweets.slice(start, start + PER_PAGE)
  }, [filteredTweets, page])

  // Scroll to top of list when page changes
  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    if (searchBarRef.current) {
      searchBarRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className="container mx-auto max-w-4xl py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav
        aria-label={tLabel('Breadcrumb', 'مسار التنقل')}
        className="mb-4 flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Home className="h-3.5 w-3.5" />
          <span>{tLabel('Home', 'الرئيسية')}</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <span className="font-semibold text-foreground">
          {tLabel('Micro-posts Archive', 'التدوينات والتغريدات الرسمية')}
        </span>
      </nav>

      {/* Profile Header */}
      <ProfileHeader totalTweets={totalDocs} />

      {/* Toolbar / Search */}
      <div
        ref={searchBarRef}
        className="sticky top-0 z-20 -mx-1 my-3 bg-background px-1 py-3"
      >
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            placeholder={tLabel('Filter micro-posts...', 'بحث فوري في نصوص التدوينات والتغريدات...')}
            aria-label={tLabel('Search micro-posts', 'بحث في التدوينات والتغريدات')}
            className="min-h-[44px] w-full rounded-xl border border-border bg-card pe-32 ps-10 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pe-36 sm:text-sm"
          />
          <div className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setPage(1)
                }}
                aria-label={tLabel('Clear search', 'مسح البحث')}
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="select-none whitespace-nowrap rounded-lg bg-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
              {filteredTweets.length}{' '}
              {searchQuery.trim()
                ? tLabel('results', 'نتيجة')
                : tLabel('posts', 'تدوينة')}
            </span>
          </div>
        </div>
      </div>

      {/* Tweets Feed */}
      <div className="space-y-3.5" data-search-highlight-area="true">
        {paginatedTweets.length > 0 ? (
          paginatedTweets.map((tweet) => (
            <TweetCard
              key={tweet.id}
              tweet={tweet}
              isBookmarked={bookmarkedIds.includes(Number(tweet.id))}
              onToggleBookmark={handleToggleBookmark}
              isHighlighted={targetTweetId !== null && Number(tweet.id) === targetTweetId}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center text-card-foreground">
            <MessageSquareQuote className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">
              {searchQuery
                ? tLabel('No micro-posts match your search.', 'لا توجد تدوينات تطابق بحثك.')
                : tLabel('No micro-posts available.', 'لا توجد تدوينات متاحة حالياً.')}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 inline-flex min-h-[40px] items-center rounded-md px-3 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {tLabel('Reset search', 'إعادة ضبط البحث')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            <span>{tLabel('Previous', 'الصفحة السابقة')}</span>
          </button>

          <span className="font-mono text-xs text-muted-foreground">
            {tLabel(
              `Page ${page} of ${totalPages} (${filteredTweets.length} posts)`,
              `صفحة ${page} من ${totalPages} (${filteredTweets.length} تدوينة)`,
            )}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-card-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 sm:text-sm"
          >
            <span>{tLabel('Next', 'الصفحة التالية')}</span>
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  )
}
