'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ReadingProgressBar } from '@/components/PostComponents/ReadingProgressBar'
import { PostActionBar } from '@/components/PostComponents/PostActionBar'
import { TableOfContents, MobileTableOfContents } from '@/components/PostComponents/TableOfContents'
import { ArticleSearchHighlighter } from '@/components/Search/ArticleSearchHighlighter'
import RichText from '@/components/RichText'
import type { Post } from '@/payload-types'
import { Tag, Layers } from 'lucide-react'
import { cn } from '@/core/utilities/ui'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { isEnglishPost } from '@/core/utilities/language'
import { enhanceArabicTypography } from '@/modules/arabic-editorial/lib/enhanceArabicTypography'
import { applyTocOptions } from '@/modules/arabic-editorial/lib/buildToc'
import type { FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import {
  LinkedMediaCalloutRibbon,
  LinkedMediaSideRail,
  LinkedMediaStoryRings,
} from '@/modules/content-bundles/components/LinkedMediaHub'

type Props = {
  isEnglish?: boolean
  post: Post
  prevPost?: { title: string; slug: string } | null
  nextPost?: { title: string; slug: string } | null
  linkedContent?: FrontendLinkedContent | null
}

export const PostViewClient: React.FC<Props> = ({
  isEnglish: isEnglishFromProps,
  post,
  linkedContent,
}) => {
  const isEnglish = isEnglishFromProps ?? isEnglishPost(post)

  // -1: Compact, 0: Normal, 1: Large, 2: Extra Large
  const [fontSizeLevel, setFontSizeLevel] = useState(0)

  // Preview Friday sermons that have TOC enabled by default as a preview
  const isPreviewSermon = useMemo(() => {
    const slug = post.slug || ''
    const id = Number(post.id)
    return (
      id === 1696 ||
      id === 1691 ||
      id === 1647 ||
      slug.includes('/1696') ||
      slug.includes('/1691') ||
      slug.includes('/1647')
    )
  }, [post.id, post.slug])

  const postToc = (post.content as any)?.root?.toc || (post as any)?.toc
  const isTocEnabled = postToc?.enabled ?? isPreviewSermon

  // Enhanced typography and modern Table of Contents extraction
  const { enhancedData, tocItems } = useMemo(() => {
    const result = enhanceArabicTypography(post.content)
    const filteredToc = applyTocOptions(result.tocItems, postToc)
    return {
      enhancedData: result.enhancedData,
      tocItems: isTocEnabled ? filteredToc : [],
    }
  }, [post.content, postToc, isTocEnabled])

  // Load and persist reader font size preference in localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ailir_post_font_size')
      if (saved !== null) {
        const parsed = parseInt(saved, 10)
        if (!isNaN(parsed) && parsed >= -1 && parsed <= 2) {
          setFontSizeLevel(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const handleFontSizeChange = (delta: number) => {
    setFontSizeLevel((prev) => {
      const next = Math.max(-1, Math.min(2, prev + delta))
      try {
        localStorage.setItem('ailir_post_font_size', String(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  // Precise typographic rules for Arabic & English text elements inside the article
  const fontSizeClass = isEnglish
    ? fontSizeLevel === -1
      ? '[&_p]:text-[15px] sm:[&_p]:text-base [&_p]:leading-[1.65] [&_li]:text-[15px] sm:[&_li]:text-base [&_li]:leading-[1.65] [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h3]:text-lg sm:[&_h3]:text-xl [&_blockquote]:text-[15px]'
      : fontSizeLevel === 1
        ? '[&_p]:text-lg sm:[&_p]:text-xl [&_p]:leading-[1.85] [&_li]:text-lg sm:[&_li]:text-xl [&_li]:leading-[1.85] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-lg sm:[&_blockquote]:text-xl'
        : fontSizeLevel === 2
          ? '[&_p]:text-xl sm:[&_p]:text-2xl [&_p]:leading-[1.95] [&_li]:text-xl sm:[&_li]:text-2xl [&_li]:leading-[1.95] [&_h2]:text-3xl sm:[&_h2]:text-4xl [&_h3]:text-2xl sm:[&_h3]:text-3xl [&_blockquote]:text-xl sm:[&_blockquote]:text-2xl'
          : '[&_p]:text-base sm:[&_p]:text-lg [&_p]:leading-[1.75] [&_li]:text-base sm:[&_li]:text-lg [&_li]:leading-[1.75] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-base sm:[&_blockquote]:text-lg'
    : fontSizeLevel === -1
      ? '[&_p]:text-[15px] sm:[&_p]:text-base [&_p]:leading-[1.85] [&_li]:text-[15px] sm:[&_li]:text-base [&_li]:leading-[1.85] [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h3]:text-lg sm:[&_h3]:text-xl [&_blockquote]:text-[15px]'
      : fontSizeLevel === 1
        ? '[&_p]:text-lg sm:[&_p]:text-xl [&_p]:leading-[2.2] [&_li]:text-lg sm:[&_li]:text-xl [&_li]:leading-[2.1] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-lg sm:[&_blockquote]:text-xl'
      : fontSizeLevel === 2
        ? '[&_p]:text-xl sm:[&_p]:text-2xl [&_p]:leading-[2.35] [&_li]:text-xl sm:[&_li]:text-2xl [&_li]:leading-[2.25] [&_h2]:text-3xl sm:[&_h2]:text-4xl [&_h3]:text-2xl sm:[&_h3]:text-3xl [&_blockquote]:text-xl sm:[&_blockquote]:text-2xl'
        : '[&_p]:text-base sm:[&_p]:text-lg [&_p]:leading-[2] [&_li]:text-base sm:[&_li]:text-lg [&_li]:leading-[2] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-base sm:[&_blockquote]:text-lg'

  return (
    <>
      {/* Scroll Reading Progress Bar */}
      <ReadingProgressBar title={post.title} />

      <div
        className="max-w-7xl mx-auto px-4 sm:px-6"
        dir={isEnglish ? 'ltr' : 'rtl'}
        lang={isEnglish ? 'en' : 'ar'}
      >
        <div className="xl:flex xl:gap-10 xl:justify-center items-start">
          {/* Main Reading Content Container */}
          <div className="w-full max-w-[50rem] mx-auto xl:mx-0">
            {/* Post Quick Action Bar */}
            <PostActionBar
              title={post.title}
              slug={post.slug || ''}
              url={`/posts/${post.slug}`}
              isEnglish={isEnglish}
              fontSizeLevel={fontSizeLevel}
              onFontSizeChange={handleFontSizeChange}
            />

            {/* Mobile/Tablet: Interactive Story Rings */}
            {linkedContent && linkedContent.totalCount > 0 && (
              <LinkedMediaStoryRings
                linked={linkedContent}
                currentCollection="posts"
                isEnglish={isEnglish}
                className="my-5 xl:hidden"
              />
            )}

            {/* Desktop: 1-line Callout Ribbon pointing to Sticky Side-Rail */}
            {linkedContent && linkedContent.totalCount > 0 && (
              <LinkedMediaCalloutRibbon
                linked={linkedContent}
                currentCollection="posts"
                isEnglish={isEnglish}
                className="my-5 hidden xl:flex"
              />
            )}

            {/* Main Article Rich Content with Responsive Font Scaling */}
            <div
              className={cn(
                'article-body my-8 prose dark:prose-invert max-w-none transition-all duration-200',
                isEnglish ? 'text-left font-sans' : 'text-right font-sans',
                fontSizeClass,
              )}
            >
              <RichText data={enhancedData} enableGutter={false} />
            </div>

            {/* Article Categories & Topics Section */}
            {post.categories && post.categories.length > 0 && (
              <div className="my-8 rounded-2xl border border-border/80 bg-card p-4 sm:p-6 shadow-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className={cn(
                      'flex items-center gap-1.5 text-xs font-bold text-muted-foreground',
                      isEnglish ? 'mr-2' : 'ml-2',
                    )}
                  >
                    <Tag className="h-4 w-4 text-red-500" />
                    <span>{isEnglish ? 'Categories & Topics:' : 'التصنيفات والوسوم:'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {post.categories.map((cat, idx) => {
                      if (typeof cat === 'object' && cat !== null) {
                        return (
                          <Link
                            key={idx}
                            href={getCategoryPath(cat)}
                            className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:border-red-500/50 hover:bg-red-500/5 hover:text-red-600 dark:hover:text-red-400 transition-all"
                          >
                            <Layers className="h-3 w-3 text-red-500/70" />
                            <span>{cat.title}</span>
                          </Link>
                        )
                      }
                      return null
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Sticky Sidebar: Event Attachments Rail + Table of Contents */}
          {(tocItems.length > 0 || (linkedContent && linkedContent.totalCount > 0)) && (
            <aside className="hidden xl:block w-80 shrink-0 sticky top-24 pt-2 space-y-5">
              {linkedContent && linkedContent.totalCount > 0 && (
                <LinkedMediaSideRail
                  linked={linkedContent}
                  currentCollection="posts"
                  isEnglish={isEnglish}
                />
              )}
              {tocItems.length > 0 && <TableOfContents items={tocItems} isEnglish={isEnglish} />}
            </aside>
          )}
        </div>

        {/* Mobile Floating TOC Button & Slide-up Drawer */}
        {tocItems.length > 0 && (
          <MobileTableOfContents items={tocItems} isEnglish={isEnglish} />
        )}

        {/* In-Article Search Term Highlighter & Match Navigator */}
        <ArticleSearchHighlighter isEnglish={isEnglish} />
      </div>
    </>
  )
}
