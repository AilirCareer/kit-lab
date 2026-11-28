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
    <div className="container max-w-4xl mx-auto py-6 sm:py-10" dir={siteConfig.locale.direction}>
      {/* Breadcrumb */}
      <nav
        aria-label={tLabel('Breadcrumb', 'مسار التنقل')}
        className="flex items-center gap-2 text-xs text-muted-foreground mb-4"
      >
        <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
          <Home className="h-3.5 w-3.5" />
          <span>{tLabel('Home', 'الرئيسية')}</span>
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">
          {tLabel('Micro-posts Archive', 'التدوينات والتغريدات الرسمية')}
        </span>
      </nav>

      {/* Profile Header */}
      <ProfileHeader totalTweets={totalDocs} />

      {/* Toolbar / Search */}
      <div
        ref={searchBarRef}
        className="sticky top-0 z-20 -mx-1 px-1 py-3 my-3 bg-background/95 backdrop-blur-md"
      >
        <div className="relative flex items-center">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            placeholder={tLabel('Filter micro-posts...', 'بحث فوري في نصوص التدوينات والتغريدات...')}
            aria-label={tLabel('Search micro-posts', 'بحث في التدوينات والتغريدات')}
            className="w-full h-11 ps-10 pe-28 sm:pe-32 rounded-xl text-xs sm:text-sm bg-card border border-border/80 text-foreground placeholder:text-muted-foreground/70 shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all"
          />
          <div className="absolute end-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setPage(1)
                }}
                aria-label={tLabel('Clear search', 'مسح البحث')}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="text-[11px] font-medium text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-lg tabular-nums select-none whitespace-nowrap">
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
          <div className="py-16 text-center rounded-2xl border border-dashed border-border bg-card/40">
            <MessageSquareQuote className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm font-medium text-foreground">
              {searchQuery
                ? tLabel('No micro-posts match your search.', 'لا توجد تدوينات تطابق بحثك.')
                : tLabel('No micro-posts available.', 'لا توجد تدوينات متاحة حالياً.')}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 text-xs text-primary hover:underline font-semibold"
              >
                {tLabel('Reset search', 'إعادة ضبط البحث')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-8 pt-4 border-t border-border">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-border bg-card hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
            <span>{tLabel('Previous', 'الصفحة السابقة')}</span>
          </button>

          <span className="text-xs text-muted-foreground font-mono">
            {tLabel(
              `Page ${page} of ${totalPages} (${filteredTweets.length} posts)`,
              `صفحة ${page} من ${totalPages} (${filteredTweets.length} تدوينة)`,
            )}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-border bg-card hover:bg-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <span>{tLabel('Next', 'الصفحة التالية')}</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}
