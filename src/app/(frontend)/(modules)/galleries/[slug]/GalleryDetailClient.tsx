'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  Home,
  Images,
  MapPin,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

import type { Gallery } from '@/payload-types'
import RichText from '@/components/RichText'
import { isRtlLocale, tLabel } from '@/core/i18n'
import { LinkedMediaSideRail, LinkedMediaStoryRings } from '@/modules/content-bundles/components/LinkedMediaHub'
import type { FrontendLinkedContent } from '@/modules/content-bundles/lib/getLinkedContent'
import { getOccasionLabel } from '@/modules/videos/ui/helpers'
import {
  COVERAGE_TYPE_LABELS,
  extractGalleryPhotos,
  formatGalleryDualDate,
  type GalleryPhotoItem,
} from '../helpers'
import { cn } from '@/core/utilities/ui'

interface GalleryDetailClientProps {
  gallery: Gallery
  linkedContent?: FrontendLinkedContent | null
}

export const GalleryDetailClient: React.FC<GalleryDetailClientProps> = ({
  gallery,
  linkedContent,
}) => {
  const photos: GalleryPhotoItem[] = extractGalleryPhotos(gallery)
  const photoTotal = photos.length || gallery.photoCount || 0
  const dates = formatGalleryDualDate(gallery)
  const occasionLabel = getOccasionLabel(gallery.occasion)
  const coverageLabel = gallery.coverageType
    ? COVERAGE_TYPE_LABELS[gallery.coverageType] || null
    : null

  const isLexicalDescription =
    gallery.description &&
    typeof gallery.description === 'object' &&
    'root' in gallery.description

  const hasLinked = Boolean(linkedContent && linkedContent.totalCount > 0)

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const [copied, setCopied] = useState(false)

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null)
    setZoomed(false)
  }, [])

  const goNext = useCallback(() => {
    setZoomed(false)
    setLightboxIndex((prev) => {
      if (prev === null || photos.length === 0) return prev
      return (prev + 1) % photos.length
    })
  }, [photos.length])

  const goPrev = useCallback(() => {
    setZoomed(false)
    setLightboxIndex((prev) => {
      if (prev === null || photos.length === 0) return prev
      return (prev - 1 + photos.length) % photos.length
    })
  }, [photos.length])

  useEffect(() => {
    if (lightboxIndex === null) return

    const rtl = isRtlLocale()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeLightbox()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        ;(rtl ? goNext : goPrev)()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        ;(rtl ? goPrev : goNext)()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxIndex, closeLightbox, goNext, goPrev])

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    })
  }

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] || null : null

  return (
    <div className="container py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label={tLabel('Breadcrumb', 'مسار التصفح')}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Home className="h-3.5 w-3.5" />
          <span>{tLabel('Home', 'الرئيسية')}</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <Link
          href="/galleries"
          className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {tLabel('Photo Galleries', 'التغطيات المصورة')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 rtl:rotate-180" />
        <span className="max-w-xs truncate font-semibold text-foreground sm:max-w-md">
          {gallery.title}
        </span>
      </nav>

      <div
        className={cn(
          'mx-auto max-w-6xl',
          hasLinked && 'xl:grid xl:grid-cols-[minmax(0,1fr)_310px] xl:items-start xl:gap-8',
        )}
      >
        <div className="min-w-0 space-y-8">
          {/* Album Header */}
          <header className="space-y-4 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {coverageLabel && (
                  <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                    {coverageLabel}
                  </span>
                )}
                {occasionLabel && (
                  <span className="inline-flex items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                    {occasionLabel}
                  </span>
                )}
                {photoTotal > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                    <Camera className="h-3.5 w-3.5 text-primary" />
                    <span>{tLabel(`${photoTotal} photos`, `${photoTotal} صورة`)}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-bold text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-primary" />
                    <span>{tLabel('Link copied', 'تم نسخ الرابط')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{tLabel('Share album', 'مشاركة الألبوم')}</span>
                  </>
                )}
              </button>
            </div>

            <h1 className="text-2xl font-bold leading-snug tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              {gallery.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
              {dates.hijri && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 opacity-70" />
                  <span>{dates.hijri}</span>
                </span>
              )}
              {dates.gregorian && <span>{dates.gregorian}</span>}
              {gallery.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 opacity-70" />
                  <span>{gallery.location}</span>
                </span>
              )}
            </div>

            {gallery.excerpt && (
              <p className="max-w-3xl pt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {gallery.excerpt}
              </p>
            )}

            {isLexicalDescription && gallery.description && (
              <div className="prose max-w-3xl border-t border-border pt-2 text-sm leading-relaxed dark:prose-invert sm:text-base">
                <RichText data={gallery.description as any} enableGutter={false} />
              </div>
            )}
          </header>

          {/* Mobile & Tablet: Interactive Story Rings */}
          {hasLinked && (
            <LinkedMediaStoryRings
              linked={linkedContent}
              currentCollection="galleries"
              className="xl:hidden"
            />
          )}

          {/* Photo Masonry Grid */}
          {photos.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center text-card-foreground">
              <Images className="mx-auto mb-3 h-10 w-10 text-muted-foreground/60" />
              <p className="text-sm font-medium text-muted-foreground">
                {tLabel(
                  'No photos have been uploaded to this album yet.',
                  'لا توجد صور مرفوعة في هذا الألبوم حالياً.',
                )}
              </p>
            </div>
          ) : (
            <section aria-label={tLabel('Photo gallery', 'معرض الصور')}>
              <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
                {photos.map((photo, index) => (
                  <figure
                    key={photo.id}
                    className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card text-card-foreground"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setZoomed(false)
                        setLightboxIndex(index)
                      }}
                      className="relative block w-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={tLabel(
                        `View photo ${index + 1} full size`,
                        `عرض الصورة ${index + 1} بالحجم الكامل`,
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.thumbUrl || photo.url}
                        alt={photo.alt}
                        className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        loading={index < 6 ? 'eager' : 'lazy'}
                      />

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                      <span className="pointer-events-none absolute end-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <Expand className="h-4 w-4" />
                      </span>

                      <span className="pointer-events-none absolute bottom-2.5 start-2.5 rounded-md bg-black/65 px-2 py-0.5 font-mono text-[11px] tabular-nums text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        {index + 1} / {photos.length}
                      </span>
                    </button>

                    {(photo.caption || photo.photographer) && (
                      <figcaption className="border-t border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                        {photo.caption && (
                          <p className="font-medium leading-relaxed text-foreground">
                            {photo.caption}
                          </p>
                        )}
                        {photo.photographer && (
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {tLabel('Photo by:', 'تصوير:')} {photo.photographer}
                          </p>
                        )}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Desktop Sticky Event Attachments Rail */}
        {hasLinked && (
          <aside className="hidden xl:sticky xl:top-24 xl:block">
            <LinkedMediaSideRail linked={linkedContent} currentCollection="galleries" />
          </aside>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex select-none flex-col bg-black/95 text-white"
          role="dialog"
          aria-modal="true"
          aria-label={tLabel('Photo viewer', 'عارض الصور')}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold tabular-nums">
                {lightboxIndex + 1} / {photos.length}
              </span>
              <span className="hidden max-w-md truncate text-xs text-white/75 sm:inline">
                {gallery.title}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((prev) => !prev)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={zoomed ? tLabel('Zoom out', 'تصغير') : tLabel('Zoom in', 'تكبير')}
                title={zoomed ? tLabel('Zoom out', 'تصغير') : tLabel('Zoom in', 'تكبير')}
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              </button>

              <a
                href={activePhoto.url}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title={tLabel('Download original image', 'تحميل الصورة الأصلية')}
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">{tLabel('Download', 'تحميل')}</span>
              </a>

              <button
                type="button"
                onClick={closeLightbox}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tLabel('Close photo viewer', 'إغلاق عارض الصور')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Stage */}
          <div
            className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox()
            }}
          >
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={tLabel('Previous photo', 'الصورة السابقة')}
                  className="absolute start-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:start-6"
                >
                  <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label={tLabel('Next photo', 'الصورة التالية')}
                  className="absolute end-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:end-6"
                >
                  <ChevronRight className="h-6 w-6 rtl:rotate-180" />
                </button>
              </>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto.url}
              alt={activePhoto.alt}
              onClick={() => setZoomed((prev) => !prev)}
              className={cn(
                'select-none rounded-lg transition-transform duration-300',
                zoomed
                  ? 'max-h-none max-w-none scale-125 cursor-zoom-out'
                  : 'max-h-[72vh] max-w-full cursor-zoom-in object-contain',
              )}
            />
          </div>

          {/* Bottom Caption & Filmstrip */}
          <div className="space-y-2.5 border-t border-white/15 bg-black/80 px-4 py-3 sm:px-6">
            {(activePhoto.caption || activePhoto.photographer) && (
              <div className="text-center text-xs text-white/90 sm:text-sm">
                {activePhoto.caption && <p>{activePhoto.caption}</p>}
                {activePhoto.photographer && (
                  <p className="mt-0.5 text-[11px] text-white/60">
                    {tLabel('Photo by:', 'تصوير:')} {activePhoto.photographer}
                  </p>
                )}
              </div>
            )}

            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-1">
                {photos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setZoomed(false)
                      setLightboxIndex(idx)
                    }}
                    aria-label={tLabel(`Go to photo ${idx + 1}`, `الانتقال إلى الصورة ${idx + 1}`)}
                    className={cn(
                      'relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      idx === lightboxIndex
                        ? 'scale-105 border-white opacity-100'
                        : 'border-transparent opacity-50 hover:opacity-85',
                    )}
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
        </div>
      )}
    </div>
  )
}
