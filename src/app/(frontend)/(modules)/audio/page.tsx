import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React, { Suspense } from 'react'

import { Pagination } from '@/components/Pagination'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { AudioArchive } from './AudioArchive'
import { AUDIO_PAGE_SIZE, queryAudioList } from './query'

export const dynamic = 'force-dynamic'
export const revalidate = 600

type Args = {
  searchParams: Promise<{
    q?: string
    occasion?: string
    year?: string
  }>
}

export default async function AudioPage({ searchParams: searchParamsPromise }: Args) {
  if (!siteConfig.features.modules.audio) notFound()
  const { q = '', occasion = '', year = '' } = await searchParamsPromise
  const parsedYear = year && /^\d+$/.test(year.trim()) ? Number(year.trim()) : undefined

  const { result, availableOccasions, availableYears } = await queryAudioList({
    page: 1,
    limit: AUDIO_PAGE_SIZE,
    q: q.trim() || undefined,
    occasion: occasion.trim() || undefined,
    year: parsedYear,
  })

  return (
    <div className="container py-10">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {tLabel('Audio Library', 'المكتبة الصوتية')}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          {tLabel(
            'Recorded lectures, sermons, and talks. Play directly while browsing or open a recording for chapters and transcripts.',
            'خطب الجمعة والكلمات والمحاضرات الصوتية. اختر تسجيلاً للاستماع المباشر أثناء تصفحك للموقع، أو تصفح تفاصيل المحاور والنصوص المرتبطة.',
          )}
        </p>
      </header>

      <AudioArchive
        audios={result.docs}
        startIndex={0}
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

export function generateMetadata(): Metadata {
  return {
    title: tLabel('Audio Library', 'المكتبة الصوتية'),
    description: siteConfig.identity.defaultDescription,
  }
}
