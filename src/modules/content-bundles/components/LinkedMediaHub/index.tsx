'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Film,
  Headphones,
  Images,
  Layers,
  Pause,
  Play,
  X,
} from 'lucide-react'
import type { FrontendLinkedContent, LinkableCollection } from '@/modules/content-bundles/lib/getLinkedContent'
import { useAudio } from '@/modules/audio/provider'
import { isRtlLocale, tLabel } from '@/core/i18n'
import { getPostHref } from '@/core/utilities/postPath'
import {
  formatDurationDisplay,
  getOccasionLabel,
  getVideoHref,
  getVideoThumbnailUrl,
  resolveMediaR2Url,
} from '@/modules/videos/ui/helpers'
import {
  formatAudioDualDate,
  getAudioCoverUrl,
  getAudioFileUrl,
  getAudioHref,
} from '@/app/(frontend)/(modules)/audio/helpers'
import {
  extractGalleryPhotos,
  formatGalleryDualDate,
  getGalleryCoverUrl,
  getGalleryHref,
} from '@/app/(frontend)/(modules)/galleries/helpers'
import { cn } from '@/core/utilities/ui'

interface LinkedMediaProps {
  linked?: FrontendLinkedContent | null
  currentCollection?: LinkableCollection
  isEnglish?: boolean
  className?: string
}

type SheetTab = 'all' | 'audio' | 'videos' | 'galleries' | 'posts' | 'books'

function formatGregorianShort(dateStr?: string | null, isEnglish = false): string | null {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return null
    return d.toLocaleDateString(isEnglish ? 'en-US' : 'ar-BH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return null
  }
}

function getBookThumb(cover: unknown): string | null {
  if (!cover || typeof cover !== 'object') return null
  const c = cover as { url?: string | null; filename?: string | null }
  if (c.url && (c.url.startsWith('http://') || c.url.startsWith('https://'))) {
    return resolveMediaR2Url(c.url)
  }
  if (c.filename) return resolveMediaR2Url(c.filename)
  if (c.url) return resolveMediaR2Url(c.url)
  return null
}

/**
 * Compact 1-line callout ribbon inside the Desktop reading column reminding readers
 * that linked media resides cleanly in the sticky sidebar, with an instant Audio trigger.
 */
export const LinkedMediaCalloutRibbon: React.FC<LinkedMediaProps> = ({
  linked,
  isEnglish = false,
  className,
}) => {
  const { track, playing, play } = useAudio()

  if (!linked || linked.totalCount === 0) return null

  const firstAudio = linked.audio[0]
  const firstAudioUrl = firstAudio ? getAudioFileUrl(firstAudio) : null
  const firstAudioHref = firstAudio ? getAudioHref(firstAudio) : undefined
  const isFirstAudioPlaying = Boolean(firstAudioUrl && track?.src === firstAudioUrl && playing)
  const audioDur = firstAudio
    ? formatDurationDisplay(firstAudio.duration, firstAudio.durationFormatted)
    : ''

  const availableLabels = [
    linked.audio.length > 0 && (isEnglish ? 'Audio' : 'صوت'),
    linked.videos.length > 0 && (isEnglish ? 'Video' : 'فيديو'),
    linked.galleries.length > 0 && (isEnglish ? 'Photos' : 'صور'),
    linked.posts.length > 0 && (isEnglish ? 'Articles' : 'مقالات'),
    linked.books.length > 0 && (isEnglish ? 'Book' : 'كتاب'),
  ].filter(Boolean) as string[]

  return (
    <div
      dir={isEnglish ? 'ltr' : undefined}
      lang={isEnglish ? 'en' : undefined}
      className={cn(
        'flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-foreground',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2 text-foreground">
        <Layers className="h-4 w-4 shrink-0 text-primary" />
        <p className="truncate font-semibold">
          {isEnglish
            ? `Attachments (${linked.totalCount}) in sidebar: ${availableLabels.join(' · ')}`
            : `مرفقات (${linked.totalCount}) متوفرة بالعمود الجانبي: ${availableLabels.join(' • ')}`}
        </p>
      </div>

      {firstAudio && firstAudioUrl && (
        <button
          type="button"
          onClick={() =>
            play({
              src: firstAudioUrl,
              title: firstAudio.title,
              href: firstAudioHref,
            })
          }
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isFirstAudioPlaying ? (
            <>
              <Pause className="h-3 w-3" />
              <span>{isEnglish ? 'Pause Audio' : 'إيقاف الصوت'}</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" />
              <span>
                {isEnglish
                  ? `Listen${audioDur ? ` (${audioDur})` : ''}`
                  : `استماع فوري${audioDur ? ` (${audioDur})` : ''}`}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  )
}

/**
 * Desktop Sticky Side-Rail box showcasing connected Audio, Video, Galleries, Articles & Books.
 */
export const LinkedMediaSideRail: React.FC<LinkedMediaProps> = ({
  linked,
  isEnglish = false,
  className,
}) => {
  const { track, playing, play } = useAudio()

  if (!linked || linked.totalCount === 0) return null

  const occasionLabel = getOccasionLabel(linked.bundle?.occasion)

  return (
    <section
      dir={isEnglish ? 'ltr' : undefined}
      lang={isEnglish ? 'en' : undefined}
      aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-card text-card-foreground',
        className,
      )}
    >
      {/* Header */}
      <div className="border-b border-border bg-muted/40 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
              <Layers className="h-3.5 w-3.5" />
            </span>
            <h3 className="truncate text-sm font-bold text-foreground">
              {isEnglish ? 'Attachments' : 'مرفقات'}
            </h3>
          </div>
          <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-bold tabular-nums text-foreground">
            {linked.totalCount}
          </span>
        </div>

        {linked.bundle?.title && (
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {linked.bundle.title}
          </p>
        )}
        {occasionLabel && (
          <span className="mt-2 inline-block rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            {occasionLabel}
          </span>
        )}
      </div>

      {/* Rail Body */}
      <div className="divide-y divide-border">
        {/* Audio */}
        {linked.audio.length > 0 && (
          <div className="space-y-2 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Headphones className="h-3.5 w-3.5 text-primary" />
              <span>{isEnglish ? 'Audio' : 'التسجيل الصوتي'}</span>
            </div>

            {linked.audio.map((item) => {
              const audioUrl = getAudioFileUrl(item)
              const href = getAudioHref(item)
              const dur = formatDurationDisplay(item.duration, item.durationFormatted)
              const active = Boolean(audioUrl && track?.src === audioUrl)
              const isPlaying = active && playing

              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors',
                    active
                      ? 'border-primary/40 bg-accent/60'
                      : 'border-border bg-background hover:border-foreground/30',
                  )}
                >
                  {audioUrl ? (
                    <button
                      type="button"
                      onClick={() => play({ src: audioUrl, title: item.title, href })}
                      aria-label={
                        isPlaying
                          ? isEnglish
                            ? 'Pause audio'
                            : 'إيقاف الصوت'
                          : isEnglish
                            ? 'Play audio'
                            : 'تشغيل الصوت'
                      }
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="ms-0.5 h-3.5 w-3.5 fill-current" />
                      )}
                    </button>
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Headphones className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <Link
                      href={href}
                      className="block line-clamp-2 rounded-sm text-xs font-bold leading-snug text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.title}
                    </Link>
                    {dur && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] tabular-nums text-muted-foreground">
                        <Clock className="h-2.5 w-2.5" />
                        <span>{dur}</span>
                      </span>
                    )}
                  </div>

                  {audioUrl && (
                    <a
                      href={audioUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={isEnglish ? 'Download MP3' : 'تحميل الصوت'}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title={isEnglish ? 'Download MP3' : 'تحميل الصوت'}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Videos */}
        {linked.videos.length > 0 && (
          <div className="space-y-2.5 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Film className="h-3.5 w-3.5 text-primary" />
              <span>{isEnglish ? 'Video' : 'التسجيل المرئي'}</span>
            </div>

            {linked.videos.map((video) => {
              const href = getVideoHref(video)
              const thumb = getVideoThumbnailUrl(video)
              const dur = formatDurationDisplay(video.duration, video.durationFormatted)
              return (
                <Link
                  key={video.id}
                  href={href}
                  className="group block overflow-hidden rounded-xl border border-border bg-background transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumb}
                        alt={video.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
                        <Play className="ms-0.5 h-4 w-4 fill-current" />
                      </span>
                    </div>
                    {dur && (
                      <span className="absolute bottom-1.5 end-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
                        {dur}
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-2 p-2.5 text-xs font-bold leading-snug text-foreground group-hover:text-primary">
                    {video.title}
                  </p>
                </Link>
              )
            })}
          </div>
        )}

        {/* Photo Galleries */}
        {linked.galleries.length > 0 && (
          <div className="space-y-2.5 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Images className="h-3.5 w-3.5 text-primary" />
              <span>{isEnglish ? 'Photo Coverage' : 'التغطيات المصورة'}</span>
            </div>

            {linked.galleries.map((gallery) => {
              const href = getGalleryHref(gallery)
              const photos = extractGalleryPhotos(gallery)
              const coverUrl = getGalleryCoverUrl(gallery)
              const count = gallery.photoCount || photos.length
              const previewImages =
                photos.length > 0
                  ? photos.slice(0, 4).map((p) => ({ url: p.thumbUrl || p.url, alt: p.alt }))
                  : coverUrl
                    ? [{ url: coverUrl, alt: gallery.title }]
                    : []

              return (
                <Link
                  key={gallery.id}
                  href={href}
                  className="group block rounded-xl border border-border bg-background p-2.5 transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="line-clamp-1 text-xs font-bold text-foreground group-hover:text-primary">
                      {gallery.title}
                    </span>
                    {count > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold tabular-nums text-foreground">
                        <Camera className="h-2.5 w-2.5 text-primary" />
                        <span>{count}</span>
                      </span>
                    )}
                  </div>

                  {previewImages.length > 0 && (
                    <div
                      className={cn(
                        'grid gap-1.5',
                        previewImages.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
                      )}
                    >
                      {previewImages.map((img, i) => (
                        <div
                          key={i}
                          className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.alt}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            loading="lazy"
                          />
                          {i === previewImages.length - 1 && count > previewImages.length && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold tabular-nums text-white">
                              +{count - previewImages.length}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        )}

        {/* Sibling Posts */}
        {linked.posts.length > 0 && (
          <div className="space-y-2 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <FileText className="h-3.5 w-3.5 text-primary" />
              <span>{isEnglish ? 'Related Articles' : 'مقالات ونصوص مرتبطة'}</span>
            </div>

            {linked.posts.map((post) => (
              <Link
                key={post.id}
                href={getPostHref(post)}
                className="group flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 transition-colors hover:border-foreground/30 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-semibold leading-snug text-foreground group-hover:text-primary">
                    {post.title}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary rtl:rotate-180" />
              </Link>
            ))}
          </div>
        )}

        {/* Books */}
        {linked.books.length > 0 && (
          <div className="space-y-2 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-primary" />
              <span>{isEnglish ? 'Related Books' : 'كتب وإصدارات'}</span>
            </div>

            {linked.books.map((book) => {
              const thumb = getBookThumb(book.coverImage)
              return (
                <Link
                  key={book.id}
                  href={`/books/${encodeURIComponent(book.slug || String(book.id))}`}
                  className="group flex min-h-[44px] items-center gap-2.5 rounded-xl border border-border bg-background p-2 transition-colors hover:border-foreground/30 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-border bg-muted">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={thumb} alt={book.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <BookOpen className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground group-hover:text-primary">
                      {book.title}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

/**
 * Mobile & Tablet Interactive Story Rings + Slide-up Bottom Sheet + Inline Lightbox.
 */
export const LinkedMediaStoryRings: React.FC<LinkedMediaProps> = ({
  linked,
  isEnglish = false,
  className,
}) => {
  const { track, playing, play } = useAudio()
  const [sheetTab, setSheetTab] = useState<SheetTab | null>(null)
  const [mounted, setMounted] = useState(false)
  const [lightbox, setLightbox] = useState<{
    photos: Array<{ url: string; alt: string; caption: string | null }>
    index: number
  } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const closeSheet = useCallback(() => setSheetTab(null), [])
  const closeLightbox = useCallback(() => setLightbox(null), [])

  useEffect(() => {
    if (!sheetTab && !lightbox) return
    const rtl = isEnglish ? false : isRtlLocale()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) setLightbox(null)
        else setSheetTab(null)
      } else if (lightbox && e.key === 'ArrowLeft') {
        setLightbox((prev) => {
          if (!prev) return null
          const delta = rtl ? 1 : -1
          return {
            ...prev,
            index: (prev.index + delta + prev.photos.length) % prev.photos.length,
          }
        })
      } else if (lightbox && e.key === 'ArrowRight') {
        setLightbox((prev) => {
          if (!prev) return null
          const delta = rtl ? -1 : 1
          return {
            ...prev,
            index: (prev.index + delta + prev.photos.length) % prev.photos.length,
          }
        })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [sheetTab, lightbox, isEnglish])

  if (!linked || linked.totalCount === 0) return null

  const firstAudio = linked.audio[0]
  const firstAudioUrl = firstAudio ? getAudioFileUrl(firstAudio) : null
  const firstAudioHref = firstAudio ? getAudioHref(firstAudio) : undefined
  const isFirstAudioActive = Boolean(firstAudioUrl && track?.src === firstAudioUrl)
  const isFirstAudioPlaying = isFirstAudioActive && playing
  const firstAudioCover = firstAudio ? getAudioCoverUrl(firstAudio) : null
  const firstAudioDur = firstAudio
    ? formatDurationDisplay(firstAudio.duration, firstAudio.durationFormatted)
    : ''

  const firstVideo = linked.videos[0]
  const firstVideoThumb = firstVideo ? getVideoThumbnailUrl(firstVideo) : null

  const firstGallery = linked.galleries[0]
  const firstGalleryCover = firstGallery ? getGalleryCoverUrl(firstGallery) : null
  const totalGalleryPhotos = linked.galleries.reduce(
    (sum, g) => sum + (g.photoCount || extractGalleryPhotos(g).length),
    0,
  )

  const firstBook = linked.books[0]
  const firstBookCover = firstBook ? getBookThumb(firstBook.coverImage) : null

  const categoriesPresent = [
    linked.audio.length > 0 ? 'audio' : null,
    linked.videos.length > 0 ? 'videos' : null,
    linked.galleries.length > 0 ? 'galleries' : null,
    linked.posts.length > 0 ? 'posts' : null,
    linked.books.length > 0 ? 'books' : null,
  ].filter(Boolean) as Array<Exclude<SheetTab, 'all'>>

  const handleAudioRingTap = () => {
    if (linked.audio.length === 1 && firstAudio && firstAudioUrl) {
      play({
        src: firstAudioUrl,
        title: firstAudio.title,
        href: firstAudioHref,
      })
    } else {
      setSheetTab('audio')
    }
  }

  return (
    <section
      dir={isEnglish ? 'ltr' : undefined}
      lang={isEnglish ? 'en' : undefined}
      aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
      className={cn('space-y-2.5', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Layers className="h-3.5 w-3.5 text-primary" />
          <span>{isEnglish ? 'Attachments:' : 'مرفقات:'}</span>
        </div>
        <button
          type="button"
          onClick={() => setSheetTab('all')}
          className="inline-flex min-h-[40px] items-center rounded-md px-2 text-[11px] font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isEnglish ? `View all (${linked.totalCount})` : `عرض الكل (${linked.totalCount})`}
        </button>
      </div>

      {/* Horizontal Story Rings */}
      <div className="no-scrollbar flex items-start gap-3.5 overflow-x-auto pb-1">
        {linked.audio.length > 0 && (
          <button
            type="button"
            onClick={handleAudioRingTap}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div
              className={cn(
                'relative h-16 w-16 rounded-full border-2 p-0.5 transition-transform group-active:scale-95',
                isFirstAudioPlaying
                  ? 'border-primary ring-2 ring-ring/30'
                  : 'border-primary/70',
              )}
            >
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-foreground">
                {firstAudioCover ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstAudioCover}
                    alt={firstAudio?.title || ''}
                    className="h-full w-full object-cover opacity-85"
                  />
                ) : null}
                <span
                  className={cn(
                    'absolute inset-0 grid place-items-center',
                    firstAudioCover ? 'bg-black/50 text-white' : 'bg-primary text-primary-foreground',
                  )}
                >
                  {isFirstAudioPlaying ? (
                    <Pause className="h-5 w-5" />
                  ) : linked.audio.length === 1 && firstAudioUrl ? (
                    <Play className="ms-0.5 h-5 w-5 fill-current" />
                  ) : (
                    <Headphones className="h-5 w-5" />
                  )}
                </span>
              </div>
              {isFirstAudioPlaying && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 py-px text-[9px] font-bold text-primary-foreground">
                  LIVE
                </span>
              )}
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight text-foreground">
              {isFirstAudioPlaying
                ? isEnglish
                  ? 'Playing'
                  : 'إيقاف الصوت'
                : isEnglish
                  ? 'Audio'
                  : firstAudioDur
                    ? `استماع ${firstAudioDur}`
                    : 'استماع صوتي'}
            </span>
          </button>
        )}

        {linked.videos.length > 0 && (
          <button
            type="button"
            onClick={() => setSheetTab('videos')}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-primary/70 p-0.5 transition-transform group-active:scale-95">
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-foreground">
                {firstVideoThumb ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstVideoThumb}
                    alt={firstVideo?.title || ''}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Film className="h-6 w-6 text-muted-foreground" />
                )}
                <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                  <Play className="ms-0.5 h-5 w-5 fill-current" />
                </span>
              </div>
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight text-foreground">
              {isEnglish
                ? 'Video'
                : linked.videos.length > 1
                  ? `${linked.videos.length} مرئيات`
                  : 'الفيديو'}
            </span>
          </button>
        )}

        {linked.galleries.length > 0 && (
          <button
            type="button"
            onClick={() => setSheetTab('galleries')}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-primary/70 p-0.5 transition-transform group-active:scale-95">
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground">
                {firstGalleryCover ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstGalleryCover}
                    alt={firstGallery?.title || ''}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Images className="h-6 w-6" />
                )}
              </div>
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight tabular-nums text-foreground">
              {totalGalleryPhotos > 0
                ? isEnglish
                  ? `${totalGalleryPhotos} Photos`
                  : `${totalGalleryPhotos} صور`
                : isEnglish
                  ? 'Photos'
                  : 'معرض الصور'}
            </span>
          </button>
        )}

        {linked.books.length > 0 && (
          <button
            type="button"
            onClick={() => setSheetTab('books')}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-primary/70 p-0.5 transition-transform group-active:scale-95">
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground">
                {firstBookCover ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstBookCover}
                    alt={firstBook?.title || ''}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <BookOpen className="h-6 w-6" />
                )}
              </div>
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight text-foreground">
              {isEnglish ? 'Book PDF' : 'كتاب PDF'}
            </span>
          </button>
        )}

        {linked.posts.length > 0 && (
          <button
            type="button"
            onClick={() => setSheetTab('posts')}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-primary/70 p-0.5 transition-transform group-active:scale-95">
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-primary">
                <FileText className="h-6 w-6" />
              </div>
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-bold leading-tight tabular-nums text-foreground">
              {isEnglish
                ? `${linked.posts.length} Articles`
                : linked.posts.length === 1
                  ? 'مقال مرتبط'
                  : linked.posts.length === 2
                    ? 'مقالان'
                    : `${linked.posts.length} مقالات`}
            </span>
          </button>
        )}
      </div>

      {/* Slide-up Bottom Sheet Portal */}
      {mounted &&
        sheetTab &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60"
            role="dialog"
            aria-modal="true"
            aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeSheet()
            }}
          >
            <div
              dir={isEnglish ? 'ltr' : undefined}
              lang={isEnglish ? 'en' : undefined}
              className="max-h-[82vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border-t border-border bg-card p-4 pb-8 text-card-foreground shadow-2xl animate-in slide-in-from-bottom duration-200 sm:p-6"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />

              {/* Sheet Header */}
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-foreground">
                    {isEnglish ? 'Attachments' : 'مرفقات'}
                  </h3>
                  {linked.bundle?.title && (
                    <p className="truncate text-xs text-muted-foreground">{linked.bundle.title}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label={isEnglish ? 'Close' : 'إغلاق'}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Filter Tabs inside Sheet */}
              {categoriesPresent.length > 1 && (
                <div className="no-scrollbar mb-4 flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSheetTab('all')}
                    className={cn(
                      'min-h-[40px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      sheetTab === 'all'
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    )}
                  >
                    {isEnglish ? 'All' : 'الكل'} ({linked.totalCount})
                  </button>
                  {categoriesPresent.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSheetTab(cat)}
                      className={cn(
                        'min-h-[40px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        sheetTab === cat
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      )}
                    >
                      {cat === 'audio'
                        ? isEnglish
                          ? 'Audio'
                          : 'الصوتيات'
                        : cat === 'videos'
                          ? isEnglish
                            ? 'Videos'
                            : 'المرئيات'
                          : cat === 'galleries'
                            ? isEnglish
                              ? 'Photos'
                              : 'الصور'
                            : cat === 'books'
                              ? isEnglish
                                ? 'Books'
                                : 'الكتب'
                              : isEnglish
                                ? 'Articles'
                                : 'المقالات'}
                    </button>
                  ))}
                </div>
              )}

              {/* Sheet Body */}
              <div className="space-y-5">
                {(sheetTab === 'all' || sheetTab === 'audio') && linked.audio.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <Headphones className="h-3.5 w-3.5 text-primary" />
                      <span>{isEnglish ? 'Audio Recordings' : 'التسجيلات الصوتية'}</span>
                    </div>
                    {linked.audio.map((item) => {
                      const audioUrl = getAudioFileUrl(item)
                      const href = getAudioHref(item)
                      const dur = formatDurationDisplay(item.duration, item.durationFormatted)
                      const dates = formatAudioDualDate(item)
                      const active = Boolean(audioUrl && track?.src === audioUrl)
                      const isPlaying = active && playing

                      return (
                        <div
                          key={item.id}
                          className={cn(
                            'flex items-center gap-3 rounded-xl border p-3',
                            active
                              ? 'border-primary/40 bg-accent/60'
                              : 'border-border bg-background',
                          )}
                        >
                          {audioUrl ? (
                            <button
                              type="button"
                              onClick={() => play({ src: audioUrl, title: item.title, href })}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={
                                isPlaying
                                  ? isEnglish
                                    ? 'Pause'
                                    : 'إيقاف'
                                  : isEnglish
                                    ? 'Play'
                                    : 'تشغيل'
                              }
                            >
                              {isPlaying ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Play className="ms-0.5 h-4 w-4 fill-current" />
                              )}
                            </button>
                          ) : null}

                          <div className="min-w-0 flex-1">
                            <Link
                              href={href}
                              onClick={closeSheet}
                              className="block truncate rounded-sm text-sm font-bold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {item.title}
                            </Link>
                            <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                              {dur && <span className="tabular-nums">{dur}</span>}
                              {dates.hijri && <span>{dates.hijri}</span>}
                            </div>
                          </div>

                          {audioUrl && (
                            <a
                              href={audioUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={isEnglish ? 'Download' : 'تحميل'}
                            >
                              <Download className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {(sheetTab === 'all' || sheetTab === 'videos') && linked.videos.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <Film className="h-3.5 w-3.5 text-primary" />
                      <span>{isEnglish ? 'Videos' : 'التسجيلات المرئية'}</span>
                    </div>
                    {linked.videos.map((video) => {
                      const href = getVideoHref(video)
                      const thumb = getVideoThumbnailUrl(video)
                      const dur = formatDurationDisplay(video.duration, video.durationFormatted)
                      return (
                        <Link
                          key={video.id}
                          href={href}
                          onClick={closeSheet}
                          className="flex items-center gap-3 rounded-xl border border-border bg-background p-2.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
                            {thumb ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={thumb} alt={video.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="grid h-full w-full place-items-center text-muted-foreground">
                                <Film className="h-5 w-5" />
                              </div>
                            )}
                            <span className="absolute inset-0 grid place-items-center bg-black/30 text-white">
                              <Play className="h-4 w-4 fill-current" />
                            </span>
                            {dur && (
                              <span className="absolute bottom-1 end-1 rounded bg-black/75 px-1 text-[10px] tabular-nums text-white">
                                {dur}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-xs font-bold text-foreground sm:text-sm">
                              {video.title}
                            </p>
                            {video.hijriDate?.formatted && (
                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {video.hijriDate.formatted}
                              </p>
                            )}
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}

                {(sheetTab === 'all' || sheetTab === 'galleries') && linked.galleries.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <Images className="h-3.5 w-3.5 text-primary" />
                      <span>{isEnglish ? 'Photo Galleries' : 'التغطيات المصورة'}</span>
                    </div>
                    {linked.galleries.map((gallery) => {
                      const href = getGalleryHref(gallery)
                      const photos = extractGalleryPhotos(gallery)
                      const coverUrl = getGalleryCoverUrl(gallery)
                      const count = gallery.photoCount || photos.length
                      const previewPhotos =
                        photos.length > 0
                          ? photos
                          : coverUrl
                            ? [{ url: coverUrl, thumbUrl: coverUrl, alt: gallery.title, caption: null }]
                            : []

                      return (
                        <div
                          key={gallery.id}
                          className="space-y-2.5 rounded-xl border border-border bg-background p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={href}
                              onClick={closeSheet}
                              className="line-clamp-1 rounded-sm text-sm font-bold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {gallery.title}
                            </Link>
                            <Link
                              href={href}
                              onClick={closeSheet}
                              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-md px-2 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span>
                                {count > 0
                                  ? isEnglish
                                    ? `${count} photos`
                                    : `${count} صورة`
                                  : isEnglish
                                    ? 'Album'
                                    : 'الألبوم'}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                            </Link>
                          </div>

                          {previewPhotos.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {previewPhotos.slice(0, 6).map((p, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  aria-label={p.alt || tLabel('View photo', 'عرض الصورة')}
                                  onClick={() =>
                                    setLightbox({
                                      photos: previewPhotos.map((x) => ({
                                        url: x.url,
                                        alt: x.alt,
                                        caption: x.caption || null,
                                      })),
                                      index: idx,
                                    })
                                  }
                                  className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={p.thumbUrl || p.url}
                                    alt={p.alt}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {(sheetTab === 'all' || sheetTab === 'posts') && linked.posts.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      <span>{isEnglish ? 'Related Articles' : 'النصوص والمقالات المرتبطة'}</span>
                    </div>
                    {linked.posts.map((post) => {
                      const dateLabel = formatGregorianShort(
                        post.publishedAt || post.createdAt,
                        isEnglish,
                      )
                      return (
                        <Link
                          key={post.id}
                          href={getPostHref(post)}
                          onClick={closeSheet}
                          className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-xs font-bold text-foreground sm:text-sm">
                              {post.title}
                            </p>
                            {dateLabel && (
                              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Calendar className="h-3 w-3 opacity-70" />
                                <span>{dateLabel}</span>
                              </p>
                            )}
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-primary rtl:rotate-180" />
                        </Link>
                      )
                    })}
                  </div>
                )}

                {(sheetTab === 'all' || sheetTab === 'books') && linked.books.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <BookOpen className="h-3.5 w-3.5 text-primary" />
                      <span>{isEnglish ? 'Publications' : 'الكتب والإصدارات'}</span>
                    </div>
                    {linked.books.map((book) => {
                      const thumb = getBookThumb(book.coverImage)
                      return (
                        <Link
                          key={book.id}
                          href={`/books/${encodeURIComponent(book.slug || String(book.id))}`}
                          onClick={closeSheet}
                          className="flex min-h-[44px] items-center gap-3 rounded-xl border border-border bg-background p-2.5 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
                            {thumb ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={thumb} alt={book.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="grid h-full w-full place-items-center text-muted-foreground">
                                <BookOpen className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <p className="line-clamp-2 min-w-0 flex-1 text-sm font-bold text-foreground">
                            {book.title}
                          </p>
                          <ArrowRight className="h-4 w-4 shrink-0 text-primary rtl:rotate-180" />
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Fullscreen Lightbox for Mobile Photo Preview */}
      {mounted &&
        lightbox &&
        lightbox.photos[lightbox.index] &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex flex-col bg-black/95 text-white"
            role="dialog"
            aria-modal="true"
            aria-label={isEnglish ? 'Photo viewer' : 'عارض الصورة'}
          >
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
              <span className="font-mono text-xs tabular-nums">
                {lightbox.index + 1} / {lightbox.photos.length}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={lightbox.photos[lightbox.index]!.url}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-white/20 px-3 text-xs font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isEnglish ? 'Download' : 'تحميل'}</span>
                </a>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={isEnglish ? 'Close' : 'إغلاق'}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              className="relative flex flex-1 items-center justify-center p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) closeLightbox()
              }}
            >
              {lightbox.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.photos.length) % prev.photos.length,
                            }
                          : null,
                      )
                    }
                    className="absolute start-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={isEnglish ? 'Previous photo' : 'الصورة السابقة'}
                  >
                    <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null,
                      )
                    }
                    className="absolute end-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={isEnglish ? 'Next photo' : 'الصورة التالية'}
                  >
                    <ChevronRight className="h-5 w-5 rtl:rotate-180" />
                  </button>
                </>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.photos[lightbox.index]!.url}
                alt={lightbox.photos[lightbox.index]!.alt}
                className="max-h-[78vh] max-w-full rounded-lg object-contain"
              />
            </div>

            {lightbox.photos[lightbox.index]!.caption && (
              <p className="border-t border-white/15 px-4 py-3 text-center text-xs text-white/85">
                {lightbox.photos[lightbox.index]!.caption}
              </p>
            )}
          </div>,
          document.body,
        )}
    </section>
  )
}

/**
 * Default Hybrid Wrapper: Story Rings on mobile/tablet (< xl) and Side-Rail on desktop (xl+).
 */
export const LinkedMediaHub: React.FC<LinkedMediaProps> = (props) => {
  if (!props.linked || props.linked.totalCount === 0) return null
  return (
    <>
      <LinkedMediaStoryRings {...props} className={cn('xl:hidden', props.className)} />
      <LinkedMediaSideRail {...props} className={cn('hidden xl:block', props.className)} />
    </>
  )
}
