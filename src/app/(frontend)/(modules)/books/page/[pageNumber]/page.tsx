import type { Metadata } from 'next/types'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import { BooksArchive } from '@/modules/books/ui/BooksArchive'
import { PageRange } from '@/components/PageRange'
import { Pagination } from '@/components/Pagination'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import PageClient from '../../page.client'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'

type Args = {
  params: Promise<{
    pageNumber: string
  }>
}

export const dynamic = 'force-dynamic'
export const revalidate = 600

export default async function Page({ params: paramsPromise }: Args) {
  const { pageNumber } = await paramsPromise
  const sanitizedPageNumber = Number(pageNumber)

  if (!Number.isInteger(sanitizedPageNumber) || sanitizedPageNumber < 1) notFound()

  const payload = await getPayload({ config: configPromise })

  const books = await payload.find({
    collection: 'books',
    depth: 1,
    limit: 12,
    page: sanitizedPageNumber,
    sort: ['displayOrder', '-createdAt'],
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      description: true,
      coverImage: true,
      libraryCategories: true,
    },
  })

  if (sanitizedPageNumber > (books.totalPages || 1)) notFound()

  return (
    <div className="pt-24 pb-24">
      <PageClient />
      <div className="container mb-16" dir="rtl" lang="ar">
        <div className="prose dark:prose-invert max-w-none">
          <h1>المكتبة</h1>
          <p>تصفح الكتب والمراجع المتاحة للقراءة والتحميل.</p>
        </div>
      </div>

      <div className="container mb-8" dir="rtl" lang="ar">
        <PageRange
          collectionLabels={{ plural: 'كتب', singular: 'كتاب' }}
          currentPage={books.page}
          limit={12}
          totalDocs={books.totalDocs}
        />
      </div>

      <BooksArchive books={books.docs} />

      <div className="container">
        {books?.page && books?.totalPages > 1 && (
          <Suspense fallback={null}>
            <Pagination basePath="/books" page={books.page} totalPages={books.totalPages} />
          </Suspense>
        )}
      </div>
    </div>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { pageNumber } = await paramsPromise
  return {
    title: `المكتبة — صفحة ${pageNumber || ''} | الموقع الرسمي لسماحة آية الله الشيخ عيسى أحمد قاسم`,
  }
}

export async function generateStaticParams() {
  if (skipStaticParams) return []

  const payload = await getPayload({ config: configPromise })
  const { totalDocs } = await payload.count({
    collection: 'books',
    overrideAccess: false,
  })

  const totalPages = Math.ceil(totalDocs / 12)
  const pages: { pageNumber: string }[] = []

  for (let i = 1; i <= totalPages; i++) {
    pages.push({ pageNumber: String(i) })
  }

  return pages
}
