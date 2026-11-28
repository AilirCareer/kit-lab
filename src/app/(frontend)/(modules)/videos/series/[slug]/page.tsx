import type { Metadata } from 'next'
import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Layers, Play, Calendar, ChevronLeft, Film } from 'lucide-react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { generateMeta } from '@/core/seo/generateMeta'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'
import { getSeriesBySlug, getSeriesEpisodes } from '@/modules/videos/ui/queries'
import { getSeriesCoverUrl, getVideoHref } from '@/modules/videos/ui/helpers'
import { VideoCard } from '@/modules/videos/ui/components/VideoCard'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import { resolveDraftAccess } from '@/core/utilities/resolveDraftAccess'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export async function generateStaticParams() {
  if (skipStaticParams) return []

  try {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'video-series',
      draft: false,
      limit: 100,
      overrideAccess: false,
      pagination: false,
      select: {
        slug: true,
        id: true,
      },
      where: {
        _status: { equals: 'published' },
      },
    })

    return (result.docs || [])
      .map((s) => ({ slug: s.slug || String(s.id) }))
      .filter((param) => Boolean(param.slug))
  } catch {
    return []
  }
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  try {
    const { slug = '' } = await paramsPromise
    const decodedSlug = decodeURIComponent(slug).trim()
    const payload = await getPayload({ config: configPromise })
    const { draft } = await resolveDraftAccess(payload)
    const series = await getSeriesBySlug(decodedSlug, { draft })
    if (!series) return {}
    return await generateMeta({ doc: series })
  } catch {
    return {}
  }
}

export default async function SeriesDetailPage({ params: paramsPromise }: Args) {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug).trim()

  const payload = await getPayload({ config: configPromise })
  const { draft } = await resolveDraftAccess(payload)

  const series = await getSeriesBySlug(decodedSlug, { draft })

  if (!series) {
    return <PayloadRedirects url={`/videos/series/${decodedSlug}`} />
  }

  const episodes = await getSeriesEpisodes(series.id, { draft })
  const coverUrl = getSeriesCoverUrl(series)

  const yearDisplay = [
    series.hijriYear ? `${series.hijriYear} هـ` : null,
    series.year ? `${series.year} م` : null,
  ]
    .filter(Boolean)
    .join(' • ')

  const firstEpisodeHref = episodes.length > 0 ? getVideoHref(episodes[0]) : null

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {draft && <LivePreviewListener />}

      {/* Series Hero Banner */}
      <section className="relative overflow-hidden border-b border-border/80 bg-neutral-950 py-10 text-white sm:py-16">
        <div className="absolute inset-0 z-0 opacity-20">
          {coverUrl && (
            <Image
              src={coverUrl}
              alt=""
              fill
              unoptimized
              priority
              className="object-cover blur-2xl filter"
            />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/85 to-transparent" />

        <div className="container relative z-10 mx-auto px-4">
          {/* Breadcrumb */}
          <nav aria-label="مسار التنقل" className="mb-6 flex items-center gap-2 text-xs text-neutral-400">
            <Link href="/" className="hover:text-white transition-colors">
              الرئيسية
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <Link href="/videos" className="hover:text-white transition-colors">
              المكتبة المرئية
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <Link href="/videos/series" className="hover:text-white transition-colors">
              السلاسل
            </Link>
            <ChevronLeft className="h-3 w-3" />
            <span className="font-semibold text-white truncate max-w-xs">{series.title}</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Series Info */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6a0000] px-3 py-1 text-xs font-bold text-white shadow-md">
                  <Layers className="h-3.5 w-3.5" />
                  <span>سلسلة وقائمة تشغيل</span>
                </span>
                {yearDisplay && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{yearDisplay}</span>
                  </span>
                )}
                <span className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-white">
                  {episodes.length} حلقة
                </span>
              </div>

              <h1 className="text-2xl font-black leading-tight text-white sm:text-4xl">
                {series.title}
              </h1>

              {series.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
                  {series.description}
                </p>
              )}

              {firstEpisodeHref && (
                <div className="pt-2">
                  <Link
                    href={firstEpisodeHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#6a0000] px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#880000]"
                  >
                    <Play className="ms-0.5 h-4 w-4 fill-white" />
                    <span>بدء تشغيل السلسلة (الحلقة 1)</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Series Cover Preview */}
            <div className="lg:col-span-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 shadow-2xl">
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={series.title}
                    fill
                    unoptimized
                    priority
                    sizes="(max-width: 1024px) 100vw, 400px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-neutral-600">
                    <Layers className="h-16 w-16 opacity-30" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Episodes Grid Section */}
      <div className="container mx-auto px-4 py-10 sm:py-14">
        <div className="mb-8 flex items-center justify-between border-b border-border/70 pb-4">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-[#6a0000] dark:text-red-400" />
            <h2 className="text-xl font-bold text-foreground">
              حلقات السلسلة ({episodes.length})
            </h2>
          </div>

          <Link
            href="/videos/series"
            className="text-xs font-bold text-[#6a0000] hover:underline dark:text-red-400"
          >
            العودة لكل السلاسل
          </Link>
        </div>

        {episodes.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {episodes.map((episode, idx) => (
              <VideoCard
                key={episode.id}
                video={episode}
                priority={idx < 4}
                showSeriesBadge={true}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
            <Film className="h-10 w-10 text-muted-foreground opacity-50" />
            <h3 className="mt-4 text-base font-bold text-foreground">
              لا توجد حلقات مدرجة ضمن هذه السلسلة بعد
            </h3>
          </div>
        )}
      </div>
    </div>
  )
}
