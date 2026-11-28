import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Clock, Play, PlayCircle, Video as VideoIcon } from 'lucide-react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Video as VideoType, Media } from '@/payload-types'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { sanitizeText } from '@/core/search/sanitizeText'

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
    title = 'فيديو',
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
    return new Date(dateStr).toLocaleDateString('ar-BH', {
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
    // If it starts with 00:, remove the leading 00:
    if (rawDuration.startsWith('00:')) {
      return rawDuration.slice(3)
    }
    return rawDuration
  }

  const content = (
    <div className="flex flex-col rounded-3xl bg-card/70 backdrop-blur-sm border border-border/70 p-5 sm:p-6 shadow-sm h-full" dir="rtl">
      <PortalSectionHeader
        title={title}
        subtitle={subtitle}
        icon={<PlayCircle className="h-4 w-4" />}
        linkUrl="/videos"
        linkText="استكشف كل المرئيات"
      />

      {/* Featured Lead Video Card */}
      {leadVideo && (
        <article className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-card border border-border/60 shadow-sm transition-all duration-300 hover:shadow-md hover:border-[#6a0000]/35 mb-4">
          {/* Thumbnail with 16:9 Aspect Ratio & Play Button */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
            <Link
              href={`/videos/${leadVideo.slug}`}
              className="block h-full w-full relative"
              aria-label={leadVideo.title}
            >
              {getVideoThumbnailUrl(leadVideo) ? (
                <Image
                  src={getVideoThumbnailUrl(leadVideo)!}
                  alt={leadVideo.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#2a1313] to-[#451010] flex items-center justify-center">
                  <VideoIcon className="h-12 w-12 text-white/30" />
                </div>
              )}

              {/* Gradient Vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/30" />

              {/* Centered Glowing Play Button */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-[#6a0000] text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30 transition-transform duration-300 group-hover:scale-110">
                  <Play className="h-5 w-5 sm:h-6 sm:w-6 fill-current translate-x-0.5" />
                </div>
              </div>

              {/* Floating Badges */}
              <div className="pointer-events-none absolute bottom-2.5 start-2.5 z-10 flex items-center gap-1.5">
                <span className="rounded-full bg-[#6a0000] px-2.5 py-0.5 text-xs font-bold text-white shadow-md">
                  مرئي
                </span>
                {leadVideo.durationFormatted && (
                  <span className="rounded-full bg-black/75 backdrop-blur-md px-2.5 py-0.5 text-xs font-mono font-medium text-white/90">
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
                  <Clock className="h-3.5 w-3.5 text-muted-foreground/80" />
                  <span>{formatDate(leadVideo.publishedAt)}</span>
                </div>
              )}
              <h3 className="mb-2 text-sm sm:text-base font-bold leading-snug text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-2">
                <Link href={`/videos/${leadVideo.slug}`}>{sanitizeText(leadVideo.title)}</Link>
              </h3>
              {leadVideo.excerpt && (
                <p className="mb-3 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {sanitizeText(leadVideo.excerpt)}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-border/40">
              <Link
                href={`/videos/${leadVideo.slug}`}
                className="group/btn inline-flex items-center gap-1.5 rounded-lg bg-[#6a0000] px-3.5 py-1.5 text-xs font-bold text-white transition-all hover:bg-[#520000] active:scale-95"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>مشاهدة الفيديو</span>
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
              className="group flex items-center gap-3 rounded-xl p-2 transition-all hover:bg-card hover:shadow-xs border border-transparent hover:border-border/40"
            >
              <Link
                href={`/videos/${vid.slug}`}
                className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-muted block group/thumb"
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
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <VideoIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                {/* Mini play badge */}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-80 group-hover/thumb:opacity-100 transition-opacity">
                  <div className="h-6 w-6 rounded-full bg-[#6a0000]/90 text-white flex items-center justify-center shadow-md">
                    <Play className="h-3 w-3 fill-current translate-x-0.2" />
                  </div>
                </div>
                {vid.durationFormatted && (
                  <span className="absolute bottom-1 end-1 bg-black/80 px-1 py-0.2 rounded text-[9px] font-mono text-white">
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
                <h4 className="text-xs font-bold text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-2">
                  <Link href={`/videos/${vid.slug}`}>{sanitizeText(vid.title)}</Link>
                </h4>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )

  if (disableInnerContainer) {
    return <div id={id ? `block-${id}` : undefined} className="w-full h-full">{content}</div>
  }

  return (
    <div id={id ? `block-${id}` : undefined} className="container my-8">
      {content}
    </div>
  )
}
