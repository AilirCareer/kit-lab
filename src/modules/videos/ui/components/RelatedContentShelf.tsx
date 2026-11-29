'use client'

import React from 'react'
import Link from 'next/link'
import { FileText, BookOpen, Film, ChevronRight } from 'lucide-react'
import type { Video, Post, Book } from '@/payload-types'
import type { WatchProgressEntry } from '../watchHistory'
import { VideoCard } from './VideoCard'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface RelatedContentShelfProps {
  recommendedVideos?: Video[]
  relatedPosts?: (number | Post)[] | null
  relatedBooks?: (number | Book)[] | null
  hideRecommendedOnDesktop?: boolean
  progressMap?: Record<number, WatchProgressEntry>
  className?: string
}

export const RelatedContentShelf: React.FC<RelatedContentShelfProps> = ({
  recommendedVideos = [],
  relatedPosts = [],
  relatedBooks = [],
  hideRecommendedOnDesktop = false,
  progressMap = {},
  className,
}) => {
  // Filter populated posts and books (exclude unpublished drafts defensively)
  const populatedPosts = (relatedPosts || []).filter(
    (p): p is Post =>
      typeof p === 'object' &&
      p !== null &&
      'title' in p &&
      (!('_status' in p) || p._status === 'published'),
  )

  const populatedBooks = (relatedBooks || []).filter(
    (b): b is Book =>
      typeof b === 'object' &&
      b !== null &&
      'title' in b &&
      (!('_status' in b) || b._status === 'published'),
  )

  const validRecommendedVideos = (recommendedVideos || []).filter(
    (v) => !('_status' in v) || v._status === 'published',
  )

  const hasContent =
    validRecommendedVideos.length > 0 || populatedPosts.length > 0 || populatedBooks.length > 0

  if (!hasContent) {
    return null
  }

  return (
    <div className={cn('space-y-10', className)}>
      {/* Linked Written Statements & Articles */}
      {populatedPosts.length > 0 && (
        <section aria-labelledby="related-posts-heading" className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3
              id="related-posts-heading"
              className="inline-flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <FileText className="h-5 w-5 text-primary" />
              <span>{tLabel('Related Articles & Statements', 'بيانات ومقالات ذات صلة')}</span>
            </h3>
            <span className="text-xs text-muted-foreground">
              {tLabel(`${populatedPosts.length} items`, `${populatedPosts.length} مادة مكتوبة`)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {populatedPosts.map((post) => {
              const href = `/posts/${post.slug || post.id}`
              const postDate = post.publishedAt || post.createdAt
              let dateStr = ''
              if (postDate) {
                try {
                  dateStr = new Date(postDate).toLocaleDateString(tLabel('en-US', 'ar-BH'), {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                } catch {
                  // fallback
                }
              }

              return (
                <Link
                  key={post.id}
                  href={href}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 text-card-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                      <span>{tLabel('Article', 'بيان / مقال')}</span>
                      <ChevronRight className="h-3 w-3 rtl:rotate-180" />
                    </span>
                    <h4 className="line-clamp-2 text-sm font-bold text-card-foreground group-hover:text-primary">
                      {post.title}
                    </h4>
                  </div>
                  {dateStr && (
                    <div className="mt-3 text-xs text-muted-foreground">{dateStr}</div>
                  )}
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Linked Books & Publications */}
      {populatedBooks.length > 0 && (
        <section aria-labelledby="related-books-heading" className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3
              id="related-books-heading"
              className="inline-flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <BookOpen className="h-5 w-5 text-primary" />
              <span>{tLabel('Related Books & Publications', 'كتب وإصدارات ذات صلة')}</span>
            </h3>
            <span className="text-xs text-muted-foreground">
              {tLabel(`${populatedBooks.length} books`, `${populatedBooks.length} كتاب`)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {populatedBooks.map((book) => {
              const href = `/books/${book.slug || book.id}`

              return (
                <Link
                  key={book.id}
                  href={href}
                  className="group flex min-h-[44px] items-center justify-between rounded-xl border border-border bg-card p-4 text-card-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-primary">
                      {tLabel('Publication', 'إصدار')}
                    </span>
                    <h4 className="line-clamp-1 text-sm font-bold text-card-foreground group-hover:text-primary">
                      {book.title}
                    </h4>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Recommended Videos Shelf */}
      {validRecommendedVideos.length > 0 && (
        <section
          aria-labelledby="recommended-videos-heading"
          className={cn('space-y-4', hideRecommendedOnDesktop && 'lg:hidden')}
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3
              id="recommended-videos-heading"
              className="inline-flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <Film className="h-5 w-5 text-primary" />
              <span>{tLabel('Related Videos', 'مرئيات مقترحة ذات صلة')}</span>
            </h3>
            <Link
              href="/videos"
              className="inline-flex min-h-[40px] items-center rounded-md px-2 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel('View all', 'عرض الكل')}
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {validRecommendedVideos.map((vid) => (
              <VideoCard
                key={vid.id}
                video={vid}
                showSeriesBadge={true}
                watchProgress={progressMap[vid.id]?.progress ?? null}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
