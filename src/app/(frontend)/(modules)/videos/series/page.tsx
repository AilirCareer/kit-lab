import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'
import Link from 'next/link'
import { Layers, ChevronRight, Film } from 'lucide-react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { getAllSeries } from '@/modules/videos/ui/queries'
import { SeriesCard } from '@/modules/videos/ui/components/SeriesCard'
import { mergeOpenGraph } from '@/core/seo/mergeOpenGraph'
import { getServerSideURL } from '@/core/utilities/getURL'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export const dynamic = 'force-dynamic'
export const revalidate = 600

export async function generateMetadata(): Promise<Metadata> {
  const title = `${tLabel('Video Series', 'السلاسل المرئية')} | ${siteConfig.identity.name}`
  const description = siteConfig.identity.defaultDescription
  const url = `${getServerSideURL()}/videos/series`

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: mergeOpenGraph({
      title,
      description,
      url,
    }),
  }
}

export default async function SeriesIndexPage() {
  if (!siteConfig.features.modules.videos) notFound()
  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)
  const seriesList = await getAllSeries({ draft })

  return (
    <div className="min-h-screen bg-background py-8 text-foreground sm:py-12">
      {draft && <LivePreviewListener />}
      <div className="container mx-auto px-4">
        {/* Breadcrumb & Navigation */}
        <nav
          aria-label={tLabel('Breadcrumb', 'مسار التنقل')}
          className="mb-6 flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Link
            href="/"
            className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Home', 'الرئيسية')}
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0 rtl:rotate-180" />
          <Link
            href="/videos"
            className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {tLabel('Video Library', 'المكتبة المرئية')}
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0 rtl:rotate-180" />
          <span className="font-semibold text-foreground">
            {tLabel('Series & Playlists', 'السلاسل وقوائم التشغيل')}
          </span>
        </nav>

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-bold text-foreground">
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>{tLabel('Curated Playlists', 'قوائم التشغيل المصنفة')}</span>
            </div>
            <h1 className="text-2xl font-black text-foreground sm:text-3xl md:text-4xl">
              {tLabel('Video Series', 'السلاسل المرئية المتسلسلة')}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {tLabel(
                'Collections of lectures and lessons organized into sequential playlists for continuous viewing.',
                'مجموعات المحاضرات والدروس المرتبة في سلاسل وقوائم تشغيل متسلسلة لمتابعتها تباعاً.',
              )}
            </p>
          </div>

          <Link
            href="/videos"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-card-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Film className="h-4 w-4 text-primary" />
            <span>{tLabel('Browse individual videos', 'استعراض كل التسجيلات الفردية')}</span>
          </Link>
        </div>

        {/* Series Grid */}
        {seriesList.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {seriesList.map((series) => (
              <SeriesCard key={series.id} series={series} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <Layers className="h-10 w-10 text-muted-foreground opacity-50" />
            <h3 className="mt-4 text-base font-bold text-foreground">
              {tLabel('No video series published yet', 'لا توجد سلاسل مرئية منشورة حالياً')}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {tLabel(
                'You can browse individual recordings in the video library.',
                'يمكنك متابعة التسجيلات الفردية عبر المكتبة المرئية.',
              )}
            </p>
            <Link
              href="/videos"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tLabel('Go to Video Library', 'الذهاب إلى المكتبة المرئية')}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
