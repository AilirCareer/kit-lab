import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Clock, Play, PlayCircle, Video as VideoIcon } from 'lucide-react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Video as VideoType, Media } from '@/payload-types'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { sanitizeText } from '@/core/search/sanitizeText'
import { tLabel } from '@/core/i18n'

export type VideosBlockServerProps = {
  id?: string
  title?: string
  subtitle?: string
  limit?: number
  disableInnerContainer?: boolean
}

export const VideosBlock: React.FC<VideosBlockServerProps> = async (props) => {
  const {
    id,
    title = tLabel('Videos', 'فيديو'),
    subtitle,
    limit = 3,
    disableInnerContainer,
  } = props

  let videos: VideoType[] = []

  try {
    const payload = await getPayload({ config: configPromise })
    let fetched = await payload.find({
      collection: 'videos',
      depth: 2,
      limit: limit || 3,
      sort: '-publishedAt',
      draft: false,
      overrideAccess: false,
      where: {
        _status: {
          equals: 'published',
        },
      },
    })

    if (!fetched.docs?.length) {
      fetched = await payload.find({
        collection: 'videos',
        depth: 2,
        limit: limit || 3,
        sort: '-publishedAt',
        draft: false,
        overrideAccess: true,
        where: {
          _status: {
            equals: 'published',
          },
        },
      })
    }

    videos = (fetched.docs || []).filter((v) => v._status === 'published')
  } catch (err) {
    console.error('Error fetching VideosBlock data:', err)
  }

  const [leadVideo, ...secondaryVideos] = videos

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null
    return new Date(dateStr).toLocaleDateString(tLabel('en-US', 'ar-BH'), {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const getVideoThumbnailUrl = (video: VideoType) => {
    if (video.thumbnail && typeof video.thumbnail === 'object') {
      const media = video.thumbnail as Media
      return media.url || null
    }
    return null
  }

  const formatDuration = (rawDuration?: string | null) => {
    if (!rawDuration) return null
    if (rawDuration.startsWith('00:')) {
      return rawDuration.slice(3)
    }
    return rawDuration
  }

  const content = (
    <div className="flex h-full flex-col rounded-3xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <PortalSectionHeader
        title={title}
        subtitle={subtitle}
        icon={<PlayCircle className="h-4 w-4" />}
        linkUrl="/videos"
        linkText={tLabel('Explore all videos', 'استكشف كل المرئيات')}
      />

      {/* Featured Lead Video Card */}
      {leadVideo && (
        <article className="group mb-4 flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-background transition-colors duration-200 hover:border-foreground/30">
          {/* Thumbnail with Play Button */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
            <Link
              href={`/videos/${leadVideo.slug}`}
              className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={leadVideo.title}
            >
              {getVideoThumbnailUrl(leadVideo) ? (
                <Image
                  src={getVideoThumbnailUrl(leadVideo)!}
                  alt={leadVideo.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
                  <VideoIcon className="h-12 w-12 opacity-40" />
                </div>
              )}

              {/* Subtle photo-legibility scrim */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

              {/* Centered Play Button */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white transition-transform duration-200 group-hover:scale-105 group-hover:bg-primary group-hover:text-primary-foreground sm:h-14 sm:w-14">
                  <Play className="ms-0.5 h-5 w-5 fill-current rtl:rotate-180 sm:h-6 sm:w-6" />
                </div>
              </div>

              {/* Floating Badges */}
              <div className="pointer-events-none absolute bottom-2.5 start-2.5 z-10 flex items-center gap-1.5">
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                  {tLabel('Video', 'مرئي')}
                </span>
                {leadVideo.durationFormatted && (
                  <span className="rounded-full bg-black/80 px-2.5 py-0.5 font-mono text-xs font-medium text-white">
                    {formatDuration(leadVideo.durationFormatted)}
                  </span>
                )}
              </div>
            </Link>
          </div>

          {/* Body */}
          <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
            <div>
              {leadVideo.publishedAt && (
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatDate(leadVideo.publishedAt)}</span>
                </div>
              )}
              <h3 className="mb-2 line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
                <Link
                  href={`/videos/${leadVideo.slug}`}
                  className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {sanitizeText(leadVideo.title)}
                </Link>
              </h3>
              {leadVideo.excerpt && (
                <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {sanitizeText(leadVideo.excerpt)}
                </p>
              )}
            </div>

            <div className="border-t border-border pt-3">
              <Link
                href={`/videos/${leadVideo.slug}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Play className="h-3.5 w-3.5 fill-current rtl:rotate-180" />
                <span>{tLabel('Watch video', 'مشاهدة الفيديو')}</span>
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Secondary Videos List */}
      <div className="space-y-3">
        {secondaryVideos.slice(0, 2).map((vid) => {
          const vidDate = formatDate(vid.publishedAt || vid.createdAt)
          const thumbUrl = getVideoThumbnailUrl(vid)

          return (
            <article
              key={vid.id}
              className="group flex items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-border hover:bg-background"
            >
              <Link
                href={`/videos/${vid.slug}`}
                className="group/thumb relative block h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={vid.title}
              >
                {thumbUrl ? (
                  <Image
                    src={thumbUrl}
                    alt={vid.title}
                    fill
                    unoptimized
                    sizes="120px"
                    className="object-cover transition-transform group-hover/thumb:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-muted">
                    <VideoIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                {/* Mini play badge */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-85 transition-opacity group-hover/thumb:opacity-100">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Play className="ms-0.5 h-3 w-3 fill-current rtl:rotate-180" />
                  </div>
                </div>
                {vid.durationFormatted && (
                  <span className="absolute bottom-1 end-1 rounded bg-black/80 px-1 py-0.5 font-mono text-[9px] text-white">
                    {formatDuration(vid.durationFormatted)}
                  </span>
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                {vidDate && (
                  <div className="mb-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{vidDate}</span>
                  </div>
                )}
                <h4 className="line-clamp-2 text-xs font-bold text-foreground transition-colors group-hover:text-primary">
                  <Link
                    href={`/videos/${vid.slug}`}
                    className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {sanitizeText(vid.title)}
                  </Link>
                </h4>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )

  if (disableInnerContainer) {
    return (
      <div id={id ? `block-${id}` : undefined} className="h-full w-full">
        {content}
      </div>
    )
  }

  return (
    <div id={id ? `block-${id}` : undefined} className="container my-8">
      {content}
    </div>
  )
}
