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
  const [fontSizeLevel, setFontSizeLevel] = useState(0)

  const postToc = (post.content as { root?: { toc?: { enabled?: boolean } } } | null)?.root?.toc
  const isTocEnabled = Boolean(postToc?.enabled)

  const { enhancedData, tocItems } = useMemo(() => {
    const result = enhanceArabicTypography(post.content)
    const filteredToc = applyTocOptions(result.tocItems, postToc)
    return {
      enhancedData: result.enhancedData,
      tocItems: isTocEnabled ? filteredToc : [],
    }
  }, [post.content, postToc, isTocEnabled])

  useEffect(() => {
    try {
      const saved = localStorage.getItem('starter_post_font_size')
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
        localStorage.setItem('starter_post_font_size', String(next))
      } catch {
        // ignore
      }
      return next
    })
  }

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
        ? '[&_p]:text-lg sm:[&_p]:text-xl [&_p]:leading-[2.15] [&_li]:text-lg sm:[&_li]:text-xl [&_li]:leading-[2.05] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-lg sm:[&_blockquote]:text-xl'
        : fontSizeLevel === 2
          ? '[&_p]:text-xl sm:[&_p]:text-2xl [&_p]:leading-[2.3] [&_li]:text-xl sm:[&_li]:text-2xl [&_li]:leading-[2.2] [&_h2]:text-3xl sm:[&_h2]:text-4xl [&_h3]:text-2xl sm:[&_h3]:text-3xl [&_blockquote]:text-xl sm:[&_blockquote]:text-2xl'
          : '[&_p]:text-base sm:[&_p]:text-lg [&_p]:leading-[1.95] [&_li]:text-base sm:[&_li]:text-lg [&_li]:leading-[1.95] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h3]:text-xl sm:[&_h3]:text-2xl [&_blockquote]:text-base sm:[&_blockquote]:text-lg'

  return (
    <>
      <ReadingProgressBar title={post.title} />

      <div
        className="mx-auto max-w-7xl px-4 sm:px-6"
        dir={isEnglish ? 'ltr' : 'rtl'}
        lang={isEnglish ? 'en' : 'ar'}
      >
        <div className="items-start xl:flex xl:justify-center xl:gap-10">
          <div className="mx-auto w-full max-w-[48rem] xl:mx-0">
            <PostActionBar
              title={post.title}
              slug={post.slug || ''}
              url={`/posts/${post.slug}`}
              isEnglish={isEnglish}
              fontSizeLevel={fontSizeLevel}
              onFontSizeChange={handleFontSizeChange}
            />

            {linkedContent && linkedContent.totalCount > 0 && (
              <LinkedMediaStoryRings
                linked={linkedContent}
                currentCollection="posts"
                isEnglish={isEnglish}
                className="my-5 xl:hidden"
              />
            )}

            {linkedContent && linkedContent.totalCount > 0 && (
              <LinkedMediaCalloutRibbon
                linked={linkedContent}
                currentCollection="posts"
                isEnglish={isEnglish}
                className="my-5 hidden xl:flex"
              />
            )}

            <div
              className={cn(
                'article-body prose my-8 max-w-none text-start font-sans dark:prose-invert',
                fontSizeClass,
              )}
            >
              <RichText data={enhancedData} enableGutter={false} />
            </div>

            {post.categories && post.categories.length > 0 && (
              <div className="my-8 rounded-xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="me-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <Tag className="h-4 w-4" />
                    <span>{isEnglish ? 'Categories:' : 'التصنيفات:'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {post.categories.map((cat, idx) => {
                      if (typeof cat === 'object' && cat !== null) {
                        return (
                          <Link
                            key={idx}
                            href={getCategoryPath(cat)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Layers className="h-3 w-3 text-muted-foreground" />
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

          {(tocItems.length > 0 || (linkedContent && linkedContent.totalCount > 0)) && (
            <aside className="sticky top-24 hidden w-80 shrink-0 space-y-5 pt-2 xl:block">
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

        {tocItems.length > 0 && (
          <MobileTableOfContents items={tocItems} isEnglish={isEnglish} />
        )}

        <ArticleSearchHighlighter isEnglish={isEnglish} />
      </div>
    </>
  )
}
