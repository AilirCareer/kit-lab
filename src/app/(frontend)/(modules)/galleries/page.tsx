import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { Pagination } from '@/components/Pagination'
import { GalleriesArchive } from './GalleriesArchive'
import { GALLERIES_PAGE_SIZE, queryGalleriesList } from './query'

export const dynamic = 'force-dynamic'
export const revalidate = 600

type Args = {
  searchParams: Promise<{
    q?: string
    type?: string
    occasion?: string
    year?: string
  }>
}

export default async function GalleriesPage({ searchParams: searchParamsPromise }: Args) {
  if (!siteConfig.features.modules.galleries) notFound()
  const { q = '', type = 'all', occasion = '', year = '' } = await searchParamsPromise
  const parsedYear = year && /^\d+$/.test(year.trim()) ? Number(year.trim()) : undefined

  const { result, availableOccasions, availableCoverageTypes, availableYears } =
    await queryGalleriesList({
      page: 1,
      limit: GALLERIES_PAGE_SIZE,
      q: q.trim() || undefined,
      coverageType: type.trim() || undefined,
      occasion: occasion.trim() || undefined,
      year: parsedYear,
    })

  return (
    <div className="container py-10" dir={siteConfig.locale.direction} lang={siteConfig.locale.defaultLanguage}>
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {tLabel('Photo Galleries', 'التغطيات المصورة')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {siteConfig.identity.defaultDescription}
        </p>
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

export function generateMetadata(): Metadata {
  return {
    title: tLabel('Photo Galleries', 'التغطيات المصورة'),
    description: siteConfig.identity.defaultDescription,
  }
}
