'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, Clock } from 'lucide-react'
import { Media } from '@/components/Media'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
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
    title = 'أخبار',
    subtitle,
    showCategories = true,
    showDate = true,
    showExcerpt = true,
    showReadCta = true,
    ctaLabel = 'أكمل القراءة',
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
    <section className="py-6" dir="rtl" lang="ar">
      <PortalSectionHeader
        title={title || 'أخبار'}
        linkUrl={effectiveLinkUrl}
        linkText={effectiveLinkText}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
        {posts.slice(0, 3).map((post) => {
          const image = getPostImage(post)
          const categories = getCategoryTitles(post)
          const formattedDate = formatDate(post.publishedAt || post.createdAt, 'long')
          const categoryBadge = categories[0] || 'أخبار'

          return (
            <article
              key={post.id}
              className="group flex flex-col justify-between overflow-hidden rounded-3xl bg-card/80 backdrop-blur-sm border border-border/60 shadow-sm transition-all duration-300 hover:shadow-xl hover:border-[#6a0000]/35 hover:-translate-y-1.5"
            >
              {/* Image Container with Rounded Top */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                <Link href={`/posts/${post.slug}`} className="block h-full w-full" aria-label={post.title}>
                  {image ? (
                    <>
                      <Media
                        fill
                        resource={image}
                        size="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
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
                    <span className="rounded-full bg-[#6a0000] px-3 py-0.5 text-xs font-bold text-white shadow-md backdrop-blur-md">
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
                      <Clock className="h-3.5 w-3.5 text-muted-foreground/80" />
                      <time dateTime={post.publishedAt || post.createdAt}>{formattedDate}</time>
                    </div>
                  )}

                  {/* Title */}
                  <h3 className="mb-3 text-base sm:text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-2">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>

                  {/* Excerpt */}
                  {showExcerpt && post.meta?.description && (
                    <p className="mb-5 text-xs sm:text-[13px] leading-relaxed text-muted-foreground line-clamp-2">
                      {post.meta.description}
                    </p>
                  )}
                </div>

                {/* Modern Action Button with Smooth Arrow Interaction */}
                {showReadCta && (
                  <div className="pt-2 border-t border-border/40 flex items-center justify-between">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="group/btn inline-flex items-center gap-2 rounded-xl bg-[#6a0000] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#520000] hover:shadow-md active:scale-95"
                    >
                      <span>{ctaLabel || 'أكمل القراءة'}</span>
                      <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:-translate-x-1" />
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
