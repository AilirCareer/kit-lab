import type { Metadata } from 'next'

import { BookHero } from '@/modules/books/ui/BookHero'
import { BookReader } from '@/modules/books/ui/BookReader'
import { BookStickyBar } from '@/modules/books/ui/BookStickyBar'
import { RelatedBooks } from '@/modules/books/ui/RelatedBooks'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React, { cache } from 'react'

import type { Book } from '@/payload-types'
import { generateMeta } from '@/core/seo/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'
import { getLinkedContentForDoc, type FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import { LinkedMediaSideRail, LinkedMediaStoryRings } from '@/modules/content-bundles/components/LinkedMediaHub'

export async function generateStaticParams() {
  if (skipStaticParams) return []

  const payload = await getPayload({ config: configPromise })
  const books = await payload.find({
    collection: 'books',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  return books.docs.map(({ slug }) => ({ slug }))
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function BookPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/books/' + decodedSlug
  const book = await queryBookBySlug({ slug: decodedSlug })

  if (!book) return <PayloadRedirects url={url} />

  // Determine category ID for related books
  const firstCat =
    book.libraryCategories && Array.isArray(book.libraryCategories) && book.libraryCategories[0]
      ? typeof book.libraryCategories[0] === 'object'
        ? book.libraryCategories[0].id
        : book.libraryCategories[0]
      : undefined

  const relatedBooks = await queryRelatedBooks({
    currentSlug: decodedSlug,
    categoryId: firstCat,
  })

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)

  let linkedContent: FrontendLinkedContent | null = null
  try {
    linkedContent = await getLinkedContentForDoc(payload, {
      collection: 'books',
      id: book.id,
      contentBundle: book.contentBundle,
    })
  } catch {
    linkedContent = null
  }

  const hasLinked = Boolean(linkedContent && linkedContent.totalCount > 0)

  return (
    <article className="min-h-screen pt-4 pb-20 sm:pt-8 sm:pb-24">
      <PageClient />
      <PayloadRedirects disableNotFound url={url} />
      {draft && <LivePreviewListener />}
      <BookHero book={book} />
      {hasLinked && (
        <div className="container my-6 xl:hidden">
          <LinkedMediaStoryRings linked={linkedContent} currentCollection="books" />
        </div>
      )}
      {hasLinked ? (
        <div className="container xl:grid xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-8 xl:items-start">
          <div className="min-w-0">
            <BookReader book={book} embedded />
          </div>
          <aside className="hidden xl:block sticky top-24 my-8">
            <LinkedMediaSideRail linked={linkedContent} currentCollection="books" />
          </aside>
        </div>
      ) : (
        <BookReader book={book} />
      )}
      {relatedBooks.length > 0 && <RelatedBooks books={relatedBooks} />}
      <BookStickyBar book={book} />
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const book = await queryBookBySlug({ slug: decodedSlug })

  return generateMeta({ doc: book })
}

const queryBookBySlug = cache(async ({ slug }: { slug: string }): Promise<Book | null> => {
  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'books',
    depth: 2,
    draft: false,
    limit: 1,
    overrideAccess: false,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})

const queryRelatedBooks = cache(
  async ({
    currentSlug,
    categoryId,
  }: {
    currentSlug: string
    categoryId?: string | number
  }): Promise<Book[]> => {
    const payload = await getPayload({ config: configPromise })

    try {
      if (categoryId) {
        const byCat = await payload.find({
          collection: 'books',
          depth: 1,
          draft: false,
          limit: 4,
          overrideAccess: false,
          pagination: false,
          sort: ['displayOrder', '-createdAt'],
          where: {
            and: [
              {
                slug: {
                  not_equals: currentSlug,
                },
              },
              {
                libraryCategories: {
                  contains: categoryId,
                },
              },
            ],
          },
        })

        if (byCat.docs && byCat.docs.length > 0) {
          return byCat.docs
        }
      }

      const fallback = await payload.find({
        collection: 'books',
        depth: 1,
        draft: false,
        limit: 4,
        overrideAccess: false,
        pagination: false,
        where: {
          slug: {
            not_equals: currentSlug,
          },
        },
        sort: ['displayOrder', '-createdAt'],
      })

      return fallback.docs || []
    } catch {
      return []
    }
  },
)
