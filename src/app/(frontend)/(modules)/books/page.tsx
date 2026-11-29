import type { Metadata } from 'next/types'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import PageClient from './page.client'
import { BooksDirectory } from './BooksDirectory'
import type { Book, LibraryCategory } from '@/payload-types'

export const dynamic = 'force-dynamic'
export const revalidate = 600

export default async function Page() {
  if (!siteConfig.features.modules.books) notFound()
  const payload = await getPayload({ config: configPromise })

  const [booksRes, categoriesRes] = await Promise.all([
    payload.find({
      collection: 'books',
      depth: 2,
      limit: 200,
      pagination: false,
      sort: ['displayOrder', '-createdAt'],
      overrideAccess: false,
    }),
    payload.find({
      collection: 'libraryCategories',
      depth: 0,
      limit: 50,
      pagination: false,
      sort: 'id',
      overrideAccess: false,
    }),
  ])

  return (
    <>
      <PageClient />
      <Suspense fallback={<div className="container py-24 text-center text-muted-foreground">{tLabel('Loading library...', 'جاري تحميل المكتبة...')}</div>}>
        <BooksDirectory
          books={booksRes.docs as Book[]}
          categories={categoriesRes.docs as LibraryCategory[]}
        />
      </Suspense>
    </>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: tLabel('Library & Publications', 'المكتبة الرقمية والإصدارات'),
    description: siteConfig.identity.defaultDescription,
  }
}
