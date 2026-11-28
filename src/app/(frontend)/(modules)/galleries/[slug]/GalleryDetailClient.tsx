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

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeLightbox()
      } else if (e.key === 'ArrowLeft') {
        // In RTL reading flow, ArrowLeft advances forward visually
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goPrev()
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
    <div className="container py-8 sm:py-12" dir="rtl" lang="ar">
      {/* Breadcrumb */}
      <nav
        aria-label="مسار التصفح"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground"
      >
        <Link href="/" className="inline-flex items-center gap-1 hover:text-foreground">
          <Home className="h-3.5 w-3.5" />
          <span>الرئيسية</span>
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
        <Link href="/galleries" className="hover:text-foreground">
          التغطيات المصورة
        </Link>
        <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
        <span className="truncate max-w-xs sm:max-w-md font-semibold text-foreground">
          {gallery.title}
        </span>
      </nav>

      <div
        className={cn(
          'mx-auto max-w-6xl',
          hasLinked && 'xl:grid xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-8 xl:items-start',
        )}
      >
        <div className="min-w-0 space-y-8">
          {/* Album Header */}
        <header className="rounded-2xl border border-border/80 bg-card p-5 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {coverageLabel && (
                <span className="inline-flex items-center rounded-full bg-[#6a0000] px-3 py-1 text-xs font-bold text-white">
                  {coverageLabel}
                </span>
              )}
              {occasionLabel && (
                <span className="inline-flex items-center rounded-full border border-[#6a0000]/25 bg-[#6a0000]/10 px-3 py-1 text-xs font-semibold text-[#6a0000] dark:border-red-400/30 dark:bg-red-400/15 dark:text-red-300">
                  {occasionLabel}
                </span>
              )}
              {photoTotal > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background px-3 py-1 text-xs font-semibold tabular-nums text-foreground">
                  <Camera className="h-3.5 w-3.5 text-[#6a0000] dark:text-red-400" />
                  <span>{photoTotal} صورة</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-background px-3.5 text-xs font-bold text-foreground transition-colors hover:border-[#6a0000]/40 hover:text-[#6a0000] dark:hover:text-red-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>تم نسخ الرابط</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>مشاركة الألبوم</span>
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
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base pt-1">
              {gallery.excerpt}
            </p>
          )}

          {isLexicalDescription && gallery.description && (
            <div className="prose dark:prose-invert max-w-3xl text-sm leading-relaxed sm:text-base pt-2 border-t border-border/50">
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
          <div className="rounded-2xl border border-border/80 bg-card px-6 py-16 text-center">
            <Images className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
            <p className="text-sm font-medium text-muted-foreground">
              لا توجد صور مرفوعة في هذا الألبوم حالياً.
            </p>
          </div>
        ) : (
          <section aria-label="معرض الصور">
            <div className="columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
              {photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-border/80 bg-card"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false)
                      setLightboxIndex(index)
                    }}
                    className="relative block w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6a0000]"
                    aria-label={`عرض الصورة ${index + 1} بالحجم الكامل`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.thumbUrl || photo.url}
                      alt={photo.alt}
                      className="block w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      loading={index < 6 ? 'eager' : 'lazy'}
                    />

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

                    <span className="pointer-events-none absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      <Expand className="h-4 w-4" />
                    </span>

                    <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-md bg-black/65 px-2 py-0.5 font-mono text-[11px] tabular-nums text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      {index + 1} / {photos.length}
                    </span>
                  </button>

                  {(photo.caption || photo.photographer) && (
                    <figcaption className="border-t border-border/60 px-3.5 py-2.5 text-xs text-muted-foreground">
                      {photo.caption && (
                        <p className="font-medium text-foreground leading-relaxed">{photo.caption}</p>
                      )}
                      {photo.photographer && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          تصوير: {photo.photographer}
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
          <aside className="hidden xl:block sticky top-24">
            <LinkedMediaSideRail linked={linkedContent} currentCollection="galleries" />
          </aside>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black/95 text-white select-none"
          role="dialog"
          aria-modal="true"
          aria-label="عارض الصور"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold tabular-nums">
                {lightboxIndex + 1} / {photos.length}
              </span>
              <span className="hidden sm:inline truncate text-xs text-white/75 max-w-md">
                {gallery.title}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15"
                aria-label={zoomed ? 'تصغير' : 'تكبير'}
                title={zoomed ? 'تصغير' : 'تكبير'}
              >
                {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              </button>

              <a
                href={activePhoto.url}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/15"
                title="تحميل الصورة الأصلية"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">تحميل</span>
              </a>

              <button
                type="button"
                onClick={closeLightbox}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition-colors hover:bg-[#6a0000]"
                aria-label="إغلاق عارض الصور"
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
                  aria-label="الصورة السابقة"
                  className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-[#6a0000] sm:right-6"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>

                <button
                  type="button"
                  onClick={goNext}
                  aria-label="الصورة التالية"
                  className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-[#6a0000] sm:left-6"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
              </>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto.url}
              alt={activePhoto.alt}
              onClick={() => setZoomed((prev) => !prev)}
              className={cn(
                'rounded-lg transition-transform duration-300 cursor-zoom-in select-none',
                zoomed
                  ? 'max-h-none max-w-none scale-125 cursor-zoom-out'
                  : 'max-h-[72vh] max-w-full object-contain',
              )}
            />
          </div>

          {/* Bottom Caption & Filmstrip */}
          <div className="border-t border-white/10 bg-black/80 px-4 py-3 sm:px-6 space-y-2.5">
            {(activePhoto.caption || activePhoto.photographer) && (
              <div className="text-center text-xs sm:text-sm text-white/90">
                {activePhoto.caption && <p>{activePhoto.caption}</p>}
                {activePhoto.photographer && (
                  <p className="mt-0.5 text-[11px] text-white/60">
                    تصوير: {activePhoto.photographer}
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
                    aria-label={`الانتقال إلى الصورة ${idx + 1}`}
                    className={cn(
                      'relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all',
                      idx === lightboxIndex
                        ? 'border-white scale-105 opacity-100'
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
