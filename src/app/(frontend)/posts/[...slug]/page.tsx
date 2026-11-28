import type { Metadata } from 'next'

import { RelatedPosts } from '@/blocks/portal/RelatedPosts/Component'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { permanentRedirect } from 'next/navigation'
import React, { cache } from 'react'

import type { Post } from '@/payload-types'
import { PostHero } from '@/heros/PostHero'
import { generateMeta } from '@/core/seo/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { PostViewClient } from './PostViewClient'
import { mockFallbackPosts } from '@/blocks/portal/shared/mockFallbacks'

import { isEnglishPost } from '@/core/utilities/language'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'
import { getPostHref, parsePostIdFromPathSlug } from '@/core/utilities/postPath'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { getLinkedContentForDoc, type FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'

function decodeSlugSegments(slug: string | string[] | undefined): string {
  const segments = Array.isArray(slug) ? slug : slug ? [slug] : []
  return segments.map((segment) => decodeURIComponent(segment)).join('/')
}

export async function generateStaticParams() {
  if (skipStaticParams) return []

  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  const params = posts.docs
    .map(({ slug }) => slug)
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => ({ slug: slug.split('/').filter(Boolean) }))

  return params
}

type Args = {
  params: Promise<{
    slug?: string | string[]
  }>
}

export default async function PostPage({ params: paramsPromise }: Args) {
  const { slug } = await paramsPromise
  const decodedSlug = decodeSlugSegments(slug)
  const url = '/posts/' + decodedSlug
  const { post, matchedLegacy } = await queryPostBySlug({ slug: decodedSlug })
  const payloadForDraft = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payloadForDraft)

  if (post && (matchedLegacy || getPostHref(post) !== url)) {
    permanentRedirect(getPostHref(post))
  }

  let resolved: Post | null = post

  if (!resolved) {
    resolved = mockFallbackPosts.find((p) => p.slug === decodedSlug) || null
  }

  if (!resolved) return <PayloadRedirects url={url} />

  const validPost = resolved
  const isEnglish = isEnglishPost(validPost)

  // Query next/previous articles chronologically
  const { prevPost, nextPost } = await queryPrevNextPosts({ post: validPost })

  // Query real intelligent related posts from backend
  const relatedDocs = await queryRelatedPosts({ post: validPost })

  // Query connected bundle content (Audio, Galleries, Videos, Articles, Books)
  let linkedContent: FrontendLinkedContent | null = null
  if (post) {
    try {
      linkedContent = await getLinkedContentForDoc(payloadForDraft, {
        collection: 'posts',
        id: validPost.id,
        contentBundle: validPost.contentBundle,
      })
    } catch {
      linkedContent = null
    }
  }

  return (
    <article
      className="pt-8 pb-20"
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
    >
      <PageClient />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      {/* Post Hero */}
      <PostHero isEnglish={isEnglish} post={validPost} />

      {/* Interactive Post Content Container */}
      <div className="container mt-4">
        <PostViewClient
          isEnglish={isEnglish}
          linkedContent={linkedContent}
          nextPost={nextPost}
          post={validPost}
          prevPost={prevPost}
        />

        {/* Related Content Section */}
        {relatedDocs && relatedDocs.length > 0 && (
          <section className="mt-20 border-t border-border/80 pt-14 max-w-6xl mx-auto">
            <div className="mb-8">
              <div className="flex items-center gap-2 text-xs font-bold text-red-600 dark:text-red-400 mb-2">
                <span>{isEnglish ? 'Recommended Reading' : 'محتوى مقترح للقراءة'}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-foreground">
                {isEnglish ? 'Related Articles & Reports' : 'مقالات وتقارير ذات صلة'}
              </h3>
            </div>

            <RelatedPosts docs={relatedDocs as Post[]} isEnglish={isEnglish} />
          </section>
        )}
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug } = await paramsPromise
  const decodedSlug = decodeSlugSegments(slug)
  const { post } = await queryPostBySlug({ slug: decodedSlug })
  const resolved = post || mockFallbackPosts.find((p) => p.slug === decodedSlug) || null

  return generateMeta({ doc: resolved ?? null })
}

const queryPostBySlug = cache(async ({ slug }: { slug: string }) => {
  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)

  const bySlug = await payload.find({
    collection: 'posts',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  if (bySlug.docs?.[0]) {
    return { post: bySlug.docs[0], matchedLegacy: false }
  }

  const byLegacy = await payload.find({
    collection: 'posts',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      legacySlug: {
        equals: slug,
      },
    },
  })

  if (byLegacy.docs?.[0]) {
    return { post: byLegacy.docs[0], matchedLegacy: true }
  }

  // Canonical id path with a wrong/outdated date segment → find by id and redirect
  const postId = parsePostIdFromPathSlug(slug)
  if (postId != null) {
    try {
      const byId = await payload.findByID({
        collection: 'posts',
        id: postId,
        draft,
        overrideAccess: draft,
      })
      if (byId) {
        return { post: byId, matchedLegacy: byId.slug !== slug }
      }
    } catch {
      // not found
    }
  }

  return { post: null, matchedLegacy: false }
})

/**
 * Intelligent Related Posts Query:
 * 1. Manually curated relatedPosts if set in Payload CMS
 * 2. Automatic matching from same categories
 * 3. Latest published posts fallback
 */
async function queryRelatedPosts({ post }: { post: Post }): Promise<Post[]> {
  try {
    const payload = await getPayload({ config: configPromise })
    const results: Post[] = []
    const seenIds = new Set<string | number>()

    if (post.id != null) {
      seenIds.add(post.id)
    }

    // 1. Check manually curated relatedPosts on the post
    if (post.relatedPosts && Array.isArray(post.relatedPosts)) {
      for (const rel of post.relatedPosts) {
        if (typeof rel === 'object' && rel !== null && rel.id != null) {
          if (!seenIds.has(rel.id) && rel.slug !== post.slug) {
            seenIds.add(rel.id)
            results.push(rel as Post)
          }
        }
      }
    }

    // 2. If we need more (target: 3), query posts from the same categories
    if (results.length < 3 && post.categories && Array.isArray(post.categories) && post.categories.length > 0) {
      const categoryIds = post.categories
        .map((cat) => (typeof cat === 'object' && cat !== null ? cat.id : cat))
        .filter((id): id is number => typeof id === 'number')

      if (categoryIds.length > 0) {
        const categoryPosts = await payload.find({
          collection: 'posts',
          draft: false,
          limit: 6,
          overrideAccess: false,
          where: {
            and: [
              {
                id: {
                  not_in: Array.from(seenIds),
                },
              },
              {
                _status: {
                  equals: 'published',
                },
              },
              {
                categories: {
                  in: categoryIds,
                },
              },
            ],
          },
          sort: '-publishedAt',
          depth: 1,
        })

        for (const doc of categoryPosts.docs) {
          if (doc && doc.id != null && !seenIds.has(doc.id) && doc.slug !== post.slug) {
            seenIds.add(doc.id)
            results.push(doc as Post)
            if (results.length >= 3) break
          }
        }
      }
    }

    // 3. If still under 3, fill with latest published posts
    if (results.length < 3) {
      const latestPosts = await payload.find({
        collection: 'posts',
        draft: false,
        limit: 4,
        overrideAccess: false,
        where: {
          and: [
            {
              id: {
                not_in: Array.from(seenIds),
              },
            },
            {
              _status: {
                equals: 'published',
              },
            },
          ],
        },
        sort: '-publishedAt',
        depth: 1,
      })

      for (const doc of latestPosts.docs) {
        if (doc && doc.id != null && !seenIds.has(doc.id) && doc.slug !== post.slug) {
          seenIds.add(doc.id)
          results.push(doc as Post)
          if (results.length >= 3) break
        }
      }
    }

    if (results.length > 0) {
      return results
    }
  } catch (error) {
    console.error('Error fetching related posts:', error)
  }

  // Graceful fallback for mock mode
  return mockFallbackPosts.filter((p) => p.slug !== post.slug).slice(0, 3) as Post[]
}

/**
 * Chronological Previous / Next Post Query based on publishedAt
 */
async function queryPrevNextPosts({ post }: { post: Post }): Promise<{
  prevPost: { title: string; slug: string } | null
  nextPost: { title: string; slug: string } | null
}> {
  let prevPost: { title: string; slug: string } | null = null
  let nextPost: { title: string; slug: string } | null = null

  try {
    const payload = await getPayload({ config: configPromise })
    const postDate = post.publishedAt || post.createdAt

    if (postDate && post.id != null) {
      // Previous post (older)
      const prevResult = await payload.find({
        collection: 'posts',
        draft: false,
        limit: 1,
        overrideAccess: false,
        where: {
          and: [
            { id: { not_equals: post.id } },
            { _status: { equals: 'published' } },
            { publishedAt: { less_than: postDate } },
          ],
        },
        sort: '-publishedAt',
        select: {
          title: true,
          slug: true,
        },
      })

      if (prevResult.docs && prevResult.docs.length > 0) {
        prevPost = prevResult.docs[0]
      }

      // Next post (newer)
      const nextResult = await payload.find({
        collection: 'posts',
        draft: false,
        limit: 1,
        overrideAccess: false,
        where: {
          and: [
            { id: { not_equals: post.id } },
            { _status: { equals: 'published' } },
            { publishedAt: { greater_than: postDate } },
          ],
        },
        sort: 'publishedAt',
        select: {
          title: true,
          slug: true,
        },
      })

      if (nextResult.docs && nextResult.docs.length > 0) {
        nextPost = nextResult.docs[0]
      }
    }
  } catch (error) {
    console.error('Error fetching prev/next posts:', error)
  }

  // Fallback if none found and mock fallback is active
  if (!prevPost && mockFallbackPosts.length > 1) {
    const fallbackPrev = mockFallbackPosts.find((p) => p.slug !== post.slug)
    if (fallbackPrev) {
      prevPost = { title: fallbackPrev.title, slug: fallbackPrev.slug || '' }
    }
  }

  if (!nextPost && mockFallbackPosts.length > 2) {
    const fallbackNext = mockFallbackPosts.filter((p) => p.slug !== post.slug && p.slug !== prevPost?.slug)[0]
    if (fallbackNext) {
      nextPost = { title: fallbackNext.title, slug: fallbackNext.slug || '' }
    }
  }

  return { prevPost, nextPost }
}

