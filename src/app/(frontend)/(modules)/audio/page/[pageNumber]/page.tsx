import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import { Pagination } from '@/components/Pagination'
import { tLabel } from '@/core/i18n'
import { AudioArchive } from '../../AudioArchive'
import { AUDIO_PAGE_SIZE, queryAudioList } from '../../query'

export const dynamic = 'force-dynamic'
export const revalidate = 600

type Args = {
  params: Promise<{
    pageNumber: string
  }>
  searchParams: Promise<{
    q?: string
    occasion?: string
    year?: string
  }>
}

export default async function AudioPageNumber({
  params: paramsPromise,
  searchParams: searchParamsPromise,
}: Args) {
  const [{ pageNumber }, { q = '', occasion = '', year = '' }] = await Promise.all([
    paramsPromise,
    searchParamsPromise,
  ])

  const page = Number(pageNumber)
  if (!Number.isInteger(page) || page < 2) notFound()

  const parsedYear = year && /^\d+$/.test(year.trim()) ? Number(year.trim()) : undefined

  const { result, availableOccasions, availableYears } = await queryAudioList({
    page,
    limit: AUDIO_PAGE_SIZE,
    q: q.trim() || undefined,
    occasion: occasion.trim() || undefined,
    year: parsedYear,
  })

  if (page > (result.totalPages || 1)) notFound()

  return (
    <div className="container py-10">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {tLabel('Audio Library', 'المكتبة الصوتية')}
        </h1>
      </header>

      <AudioArchive
        audios={result.docs}
        startIndex={(page - 1) * AUDIO_PAGE_SIZE}
        totalDocs={result.totalDocs}
        searchQuery={q}
        activeOccasion={occasion}
        activeYear={year}
        availableOccasions={availableOccasions}
        availableYears={availableYears}
      />

      {result.page && result.totalPages > 1 ? (
        <Suspense fallback={null}>
          <Pagination basePath="/audio" page={result.page} totalPages={result.totalPages} />
        </Suspense>
      ) : null}
    </div>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { pageNumber } = await paramsPromise
  return {
    title: tLabel(`Audio Library — Page ${pageNumber}`, `المكتبة الصوتية — صفحة ${pageNumber}`),
  }
}
