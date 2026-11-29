'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowRight, Clock } from 'lucide-react'
import { Media } from '@/components/Media'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { tLabel } from '@/core/i18n'
import { sanitizeText } from '@/core/search/sanitizeText'
import {
  formatDate,
  getCategoryTitles,
  getPostImage,
} from '../shared/helpers'
import type { StyleComponentProps } from '../shared/types'

export const PortalNewsGridStyle: React.FC<StyleComponentProps> = (props) => {
  const {
    posts: rawPosts,
    title = tLabel('News', 'أخبار'),
    subtitle,
    showCategories = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    ctaLabel = tLabel('Read more', 'أكمل القراءة'),
    headerLinkLabel,
    headerLinkUrl,
  } = props

  if (!rawPosts || rawPosts.length === 0) return null

  const posts = rawPosts.map((p) => ({
    ...p,
    title: sanitizeText(p.title),
    meta: p.meta
      ? {
          ...p.meta,
          title: sanitizeText(p.meta.title),
          description: sanitizeText(p.meta.description),
        }
      : p.meta,
  }))

  const isGenericLink =
    headerLinkUrl === '/posts' ||
    (typeof headerLinkLabel === 'string' && headerLinkLabel.includes('كل المقالات'))

  const effectiveLinkUrl = isGenericLink || !headerLinkUrl ? undefined : headerLinkUrl
  const effectiveLinkText = isGenericLink || !headerLinkLabel ? undefined : headerLinkLabel

  return (
    <section className="py-6">
      <PortalSectionHeader
        title={title || tLabel('News', 'أخبار')}
        subtitle={subtitle}
        linkUrl={effectiveLinkUrl}
        linkText={effectiveLinkText}
      />

      <div className="grid grid-cols-1 gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const formattedDate = formatDate(post.publishedAt || post.createdAt, 'long')
          const categoryBadge = categories[0] || tLabel('News', 'أخبار')

          return (
            <article
              key={post.id}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
            >
              {/* Image Container with Rounded Top */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                <Link
                  href={`/posts/${post.slug}`}
                  className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={post.title}
                >
                  {image ? (
                    <>
                      <Media
                        fill
                        resource={image}
                        size="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                    </>
                  ) : (
                    <CategoryFallbackCover
                      category={post.categories?.[0] as any}
                      title={post.title}
                    />
                  )}
                </Link>

                {/* Floating Modern Badge (Only for real photo cards) */}
                {image && showCategories && (
                  <div className="pointer-events-none absolute bottom-3 start-3 z-10">
                    <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-bold text-primary-foreground shadow-sm">
                      {categoryBadge}
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  {/* Date with Clock */}
                  {showDate && formattedDate && (
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <time dateTime={post.publishedAt || post.createdAt}>{formattedDate}</time>
                    </div>
                  )}

                  {/* Title */}
                  <h3 className="mb-3 line-clamp-2 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {post.title}
                    </Link>
                  </h3>

                  {/* Excerpt */}
                  {showExcerpt && post.meta?.description && (
                    <p className="mb-5 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                      {post.meta.description}
                    </p>
                  )}
                </div>

                {/* Action Button */}
                {showReadCta && (
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="group/btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{ctaLabel || tLabel('Read more', 'أكمل القراءة')}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 rtl:rotate-180 rtl:group-hover/btn:-translate-x-0.5" />
                    </Link>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
