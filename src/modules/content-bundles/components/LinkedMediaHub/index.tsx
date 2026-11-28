'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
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
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
      className={cn(
        'flex items-center justify-between gap-3 rounded-xl border border-[#6a0000]/20 bg-[#6a0000]/[0.05] px-3.5 py-2.5 text-xs dark:border-red-400/25 dark:bg-red-400/[0.08]',
        className,
      )}
    >
      <div className="flex items-center gap-2 min-w-0 text-[#6a0000] dark:text-red-300">
        <Layers className="h-4 w-4 shrink-0" />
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
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#6a0000] px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#820000]"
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

  const ArrowIcon = isEnglish ? ArrowRight : ArrowLeft
  const occasionLabel = getOccasionLabel(linked.bundle?.occasion)

  return (
    <section
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
      aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
      className={cn(
        'rounded-2xl border border-border/80 bg-card text-card-foreground overflow-hidden',
        className,
      )}
    >
      {/* Header */}
      <div className="border-b border-border/60 bg-muted/35 px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6a0000]/10 text-[#6a0000] dark:bg-red-400/15 dark:text-red-400">
              <Layers className="h-3.5 w-3.5" />
            </span>
            <h3 className="truncate text-sm font-bold text-foreground">
              {isEnglish ? 'Attachments' : 'مرفقات'}
            </h3>
          </div>
          <span className="shrink-0 rounded-full bg-[#6a0000]/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#6a0000] dark:bg-red-400/15 dark:text-red-300">
            {linked.totalCount}
          </span>
        </div>

        {linked.bundle?.title && (
          <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {linked.bundle.title}
          </p>
        )}
        {occasionLabel && (
          <span className="mt-2 inline-block rounded-full border border-border/70 bg-background px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            {occasionLabel}
          </span>
        )}
      </div>

      {/* Rail Body */}
      <div className="divide-y divide-border/60">
        {/* Audio */}
        {linked.audio.length > 0 && (
          <div className="p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Headphones className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                      ? 'border-[#6a0000]/40 bg-[#6a0000]/[0.06] dark:border-red-400/40 dark:bg-red-400/10'
                      : 'border-border/70 bg-background/70 hover:border-border',
                  )}
                >
                  {audioUrl ? (
                    <button
                      type="button"
                      onClick={() => play({ src: audioUrl, title: item.title, href })}
                      aria-label={isPlaying ? 'إيقاف الصوت' : 'تشغيل الصوت'}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6a0000] text-white transition-transform hover:scale-105 hover:bg-[#820000]"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="ms-0.5 h-3.5 w-3.5 fill-current" />
                      )}
                    </button>
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Headphones className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <Link
                      href={href}
                      className="block line-clamp-2 text-xs font-bold leading-snug text-foreground hover:text-[#6a0000] dark:hover:text-red-400"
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
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground hover:border-[#6a0000]/40 hover:text-[#6a0000] dark:hover:text-red-400"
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
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Film className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                  className="group block overflow-hidden rounded-xl border border-border/70 bg-background/70 transition-colors hover:border-[#6a0000]/40"
                >
                  <div className="relative aspect-video w-full bg-muted overflow-hidden">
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
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#6a0000] text-white shadow-sm">
                        <Play className="ms-0.5 h-4 w-4 fill-current" />
                      </span>
                    </div>
                    {dur && (
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-white">
                        {dur}
                      </span>
                    )}
                  </div>
                  <p className="p-2.5 line-clamp-2 text-xs font-bold leading-snug text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400">
                    {video.title}
                  </p>
                </Link>
              )
            })}
          </div>
        )}

        {/* Photo Galleries */}
        {linked.galleries.length > 0 && (
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <Images className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                  className="group block rounded-xl border border-border/70 bg-background/70 p-2.5 transition-colors hover:border-[#6a0000]/40"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="line-clamp-1 text-xs font-bold text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400">
                      {gallery.title}
                    </span>
                    {count > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold tabular-nums text-foreground">
                        <Camera className="h-2.5 w-2.5 text-[#6a0000] dark:text-red-400" />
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
                            <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-bold tabular-nums text-white">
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
          <div className="p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <FileText className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
              <span>{isEnglish ? 'Related Articles' : 'مقالات ونصوص مرتبطة'}</span>
            </div>

            {linked.posts.map((post) => (
              <Link
                key={post.id}
                href={getPostHref(post)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 px-3 py-2 transition-colors hover:border-[#6a0000]/40"
              >
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-semibold leading-snug text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400">
                    {post.title}
                  </p>
                </div>
                <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400" />
              </Link>
            ))}
          </div>
        )}

        {/* Books */}
        {linked.books.length > 0 && (
          <div className="p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
              <span>{isEnglish ? 'Related Books' : 'كتب وإصدارات'}</span>
            </div>

            {linked.books.map((book) => {
              const thumb = getBookThumb(book.coverImage)
              return (
                <Link
                  key={book.id}
                  href={`/books/${encodeURIComponent(book.slug || String(book.id))}`}
                  className="group flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/70 p-2 transition-colors hover:border-[#6a0000]/40"
                >
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-border/60 bg-muted">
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
                    <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400">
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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) setLightbox(null)
        else setSheetTab(null)
      } else if (lightbox && e.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null,
        )
      } else if (lightbox && e.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.photos.length) % prev.photos.length }
            : null,
        )
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [sheetTab, lightbox])

  if (!linked || linked.totalCount === 0) return null

  const ArrowIcon = isEnglish ? ArrowRight : ArrowLeft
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
      dir={isEnglish ? 'ltr' : 'rtl'}
      lang={isEnglish ? 'en' : 'ar'}
      aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
      className={cn('space-y-2.5', className)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Layers className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
          <span>{isEnglish ? 'Attachments:' : 'مرفقات:'}</span>
        </div>
        <button
          type="button"
          onClick={() => setSheetTab('all')}
          className="text-[11px] font-bold text-[#6a0000] hover:underline dark:text-red-400"
        >
          {isEnglish ? `View all (${linked.totalCount})` : `عرض الكل (${linked.totalCount})`}
        </button>
      </div>

      {/* Horizontal Story Rings */}
      <div className="flex items-start gap-3.5 overflow-x-auto pb-1 no-scrollbar">
        {linked.audio.length > 0 && (
          <button
            type="button"
            onClick={handleAudioRingTap}
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div
              className={cn(
                'relative h-16 w-16 rounded-full border-2 p-0.5 transition-transform group-active:scale-95',
                isFirstAudioPlaying
                  ? 'border-[#6a0000] ring-2 ring-[#6a0000]/30 dark:border-red-400 dark:ring-red-400/30'
                  : 'border-[#6a0000] dark:border-red-400',
              )}
            >
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-[#6a0000] dark:text-red-400">
                {firstAudioCover ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstAudioCover}
                    alt={firstAudio?.title || ''}
                    className="h-full w-full object-cover opacity-85"
                  />
                ) : null}
                <span className="absolute inset-0 grid place-items-center bg-[#6a0000]/75 text-white">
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
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-[#6a0000] px-1.5 py-px text-[9px] font-bold text-white">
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
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-[#6a0000] p-0.5 transition-transform group-active:scale-95 dark:border-red-400">
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-[#6a0000] dark:text-red-400">
                {firstVideoThumb ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={firstVideoThumb}
                    alt={firstVideo?.title || ''}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Film className="h-6 w-6" />
                )}
                <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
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
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-[#6a0000] p-0.5 transition-transform group-active:scale-95 dark:border-red-400">
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-[#6a0000] dark:text-red-400">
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
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-[#6a0000] p-0.5 transition-transform group-active:scale-95 dark:border-red-400">
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-muted text-[#6a0000] dark:text-red-400">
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
            className="group flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative h-16 w-16 rounded-full border-2 border-[#6a0000] p-0.5 transition-transform group-active:scale-95 dark:border-red-400">
              <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-[#6a0000]/10 text-[#6a0000] dark:bg-red-400/15 dark:text-red-300">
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
            className="fixed inset-0 z-[95] flex items-end justify-center bg-black/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={isEnglish ? 'Attachments' : 'مرفقات'}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeSheet()
            }}
          >
            <div
              dir={isEnglish ? 'ltr' : 'rtl'}
              lang={isEnglish ? 'en' : 'ar'}
              className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-t-3xl border-t border-border bg-card p-4 pb-8 text-card-foreground shadow-2xl animate-in slide-in-from-bottom duration-200 sm:p-6"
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
                  aria-label="إغلاق"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Filter Tabs inside Sheet */}
              {categoriesPresent.length > 1 && (
                <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSheetTab('all')}
                    className={cn(
                      'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors',
                      sheetTab === 'all'
                        ? 'bg-[#6a0000] text-white'
                        : 'border border-border bg-background text-muted-foreground',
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
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors',
                        sheetTab === cat
                          ? 'bg-[#6a0000] text-white'
                          : 'border border-border bg-background text-muted-foreground',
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
                      <Headphones className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                              ? 'border-[#6a0000]/40 bg-[#6a0000]/[0.06]'
                              : 'border-border/80 bg-background',
                          )}
                        >
                          {audioUrl ? (
                            <button
                              type="button"
                              onClick={() => play({ src: audioUrl, title: item.title, href })}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6a0000] text-white"
                              aria-label={isPlaying ? 'إيقاف' : 'تشغيل'}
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
                              className="block truncate text-sm font-bold text-foreground"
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
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground"
                              aria-label="تحميل"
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
                      <Film className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                          className="flex items-center gap-3 rounded-xl border border-border/80 bg-background p-2.5"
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
                            <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
                              <Play className="h-4 w-4 fill-current" />
                            </span>
                            {dur && (
                              <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1 text-[10px] tabular-nums text-white">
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
                      <Images className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                          className="rounded-xl border border-border/80 bg-background p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={href}
                              onClick={closeSheet}
                              className="line-clamp-1 text-sm font-bold text-foreground"
                            >
                              {gallery.title}
                            </Link>
                            <Link
                              href={href}
                              onClick={closeSheet}
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#6a0000] dark:text-red-400"
                            >
                              <span>{count > 0 ? `${count} صورة` : 'الألبوم'}</span>
                              <ArrowIcon className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          {previewPhotos.length > 0 && (
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {previewPhotos.slice(0, 6).map((p, idx) => (
                                <button
                                  key={idx}
                                  type="button"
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
                                  className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted"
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
                      <FileText className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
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
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background px-3.5 py-2.5"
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
                          <ArrowIcon className="h-4 w-4 shrink-0 text-[#6a0000] dark:text-red-400" />
                        </Link>
                      )
                    })}
                  </div>
                )}

                {(sheetTab === 'all' || sheetTab === 'books') && linked.books.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                      <BookOpen className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
                      <span>{isEnglish ? 'Publications' : 'الكتب والإصدارات'}</span>
                    </div>
                    {linked.books.map((book) => {
                      const thumb = getBookThumb(book.coverImage)
                      return (
                        <Link
                          key={book.id}
                          href={`/books/${encodeURIComponent(book.slug || String(book.id))}`}
                          onClick={closeSheet}
                          className="flex items-center gap-3 rounded-xl border border-border/80 bg-background p-2.5"
                        >
                          <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-border/60 bg-muted">
                            {thumb ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={thumb} alt={book.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="grid h-full w-full place-items-center text-muted-foreground">
                                <BookOpen className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <p className="min-w-0 flex-1 line-clamp-2 text-sm font-bold text-foreground">
                            {book.title}
                          </p>
                          <ArrowIcon className="h-4 w-4 shrink-0 text-[#6a0000] dark:text-red-400" />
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
            aria-label="عارض الصورة"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <span className="font-mono text-xs tabular-nums">
                {lightbox.index + 1} / {lightbox.photos.length}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={lightbox.photos[lightbox.index]!.url}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 px-2.5 text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تحميل</span>
                </a>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10"
                  aria-label="إغلاق"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 border border-white/15"
                    aria-label="الصورة السابقة"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.photos.length } : null,
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 border border-white/15"
                    aria-label="الصورة التالية"
                  >
                    <ChevronLeft className="h-5 w-5" />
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
              <p className="border-t border-white/10 px-4 py-3 text-center text-xs text-white/85">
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
