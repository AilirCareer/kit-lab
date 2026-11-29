import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import { Pagination } from '@/components/Pagination'
import { tLabel } from '@/core/i18n'
import { GalleriesArchive } from '../../GalleriesArchive'
import { GALLERIES_PAGE_SIZE, queryGalleriesList } from '../../query'

export const dynamic = 'force-dynamic'
export const revalidate = 600

type Args = {
  params: Promise<{
    pageNumber: string
  }>
  searchParams: Promise<{
    q?: string
    type?: string
    occasion?: string
    year?: string
  }>
}

export default async function GalleriesPageNumber({
  params: paramsPromise,
  searchParams: searchParamsPromise,
}: Args) {
  const [{ pageNumber }, { q = '', type = 'all', occasion = '', year = '' }] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
  ])

  const page = Number(pageNumber)
  if (!Number.isInteger(page) || page < 2) notFound()

  const parsedYear = year && /^\d+$/.test(year.trim()) ? Number(year.trim()) : undefined

  const { result, availableOccasions, availableCoverageTypes, availableYears } =
    await queryGalleriesList({
      page,
      limit: GALLERIES_PAGE_SIZE,
      q: q.trim() || undefined,
      coverageType: type.trim() || undefined,
      occasion: occasion.trim() || undefined,
      year: parsedYear,
    })

  if (page > (result.totalPages || 1)) notFound()

  return (
    <div className="container py-10">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {tLabel('Photo Galleries', 'التغطيات المصورة')}
        </h1>
      </header>

      <GalleriesArchive
        galleries={result.docs}
        totalDocs={result.totalDocs}
        searchQuery={q}
        activeType={type}
        activeOccasion={occasion}
        activeYear={year}
        availableCoverageTypes={availableCoverageTypes}
        availableOccasions={availableOccasions}
        availableYears={availableYears}
      />

      {result.page && result.totalPages > 1 ? (
        <Suspense fallback={null}>
          <Pagination basePath="/galleries" page={result.page} totalPages={result.totalPages} />
        </Suspense>
      ) : null}
    </div>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { pageNumber } = await paramsPromise
  return {
    title: tLabel(`Photo Galleries — Page ${pageNumber}`, `التغطيات المصورة — صفحة ${pageNumber}`),
  }
}
