'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

import type { Media as MediaType } from '@/payload-types'
import { Media } from '@/components/Media'
import { isRtlLocale, tLabel } from '@/core/i18n'
import { isLightboxImageResource } from '@/core/utilities/isLightboxImage'
import { cn } from '@/core/utilities/ui'

export { isLightboxImageResource }

export type LightboxImage = {
  id: number | string
  resource: MediaType
  alt?: string | null
}

type ImageLightboxProps = {
  images: LightboxImage[]
  index: number
  onClose: () => void
  label?: string
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  index,
  onClose,
  label,
}) => {
  const [activeIndex, setActiveIndex] = useState(index)
  const stripRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  const count = images.length
  const active = images[activeIndex] || images[0]
  const resolvedLabel = label || tLabel('View image', 'عرض الصورة')

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setActiveIndex(index)
  }, [index])

  const goPrev = useCallback(() => {
    if (count < 2) return
    setActiveIndex((current) => (current - 1 + count) % count)
  }, [count])

  const goNext = useCallback(() => {
    if (count < 2) return
    setActiveIndex((current) => (current + 1) % count)
  }, [count])

  useEffect(() => {
    const rtl = isRtlLocale()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') (rtl ? goNext : goPrev)()
      if (event.key === 'ArrowRight') (rtl ? goPrev : goNext)()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, goNext, goPrev])

  useEffect(() => {
    if (!active) return
    const thumb = stripRef.current?.querySelector(`[data-thumb="${active.id}"]`)
    thumb?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [active])

  if (!mounted || !active) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={active.alt || resolvedLabel}
      onClick={onClose}
    >
      <div className="relative flex shrink-0 items-center justify-between px-4 py-3 sm:px-6">
        {count > 1 ? (
          <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-white/90">
            {activeIndex + 1} / {count}
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={tLabel('Close', 'إغلاق')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-3 sm:px-16"
        onClick={(event) => event.stopPropagation()}
      >
        <Media
          resource={active.resource}
          imgClassName="h-auto max-h-[90vh] w-auto max-w-full rounded-lg object-contain"
          size="100vw"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute start-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:start-4"
              aria-label={tLabel('Previous', 'السابق')}
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute end-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:end-4"
              aria-label={tLabel('Next', 'التالي')}
            >
              <ChevronRight className="h-6 w-6 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>

      {(count > 1 || active.alt) && (
        <div
          className="shrink-0 border-t border-white/15 bg-black/80 px-4 py-4 sm:px-6"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-4">
            {active.alt ? (
              <p className="text-start text-sm leading-relaxed text-white/85">{active.alt}</p>
            ) : null}

            {count > 1 && (
              <div
                ref={stripRef}
                className="flex gap-2 overflow-x-auto pb-1"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {images.map((image, imageIndex) => {
                  const isActive = imageIndex === activeIndex
                  return (
                    <button
                      key={`${image.id}-${imageIndex}`}
                      type="button"
                      data-thumb={image.id}
                      onClick={() => setActiveIndex(imageIndex)}
                      aria-label={image.alt || tLabel('Photo', 'صورة')}
                      aria-current={isActive}
                      className={cn(
                        'relative h-16 w-16 shrink-0 overflow-hidden rounded-lg transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-20 sm:w-20',
                        isActive
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-black'
                          : 'opacity-50 hover:opacity-100',
                      )}
                    >
                      <Media
                        resource={image.resource}
                        fill
                        size="80px"
                        imgClassName="object-cover"
                        className="absolute inset-0 h-full w-full"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

type MediaLightboxButtonProps = {
  resource: MediaType
  className?: string
  imgClassName?: string
  fill?: boolean
  priority?: boolean
  children?: React.ReactNode
  label?: string
}

export const MediaLightboxButton: React.FC<MediaLightboxButtonProps> = ({
  resource,
  className,
  imgClassName,
  fill,
  priority,
  children,
  label,
}) => {
  const [open, setOpen] = useState(false)

  if (!isLightboxImageResource(resource)) {
    return (
      children ?? (
        <Media
          resource={resource}
          fill={fill}
          priority={priority}
          imgClassName={imgClassName}
          className={className}
        />
      )
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={
          resource.alt || label || tLabel('View full-size image', 'عرض الصورة بالحجم الأصلي')
        }
        className={cn(
          'group cursor-zoom-in border-0 bg-transparent p-0 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          fill && 'absolute inset-0 h-full w-full',
          className,
        )}
      >
        {children ?? (
          <Media
            resource={resource}
            fill={fill}
            priority={priority}
            imgClassName={imgClassName}
          />
        )}
      </button>
      {open && (
        <ImageLightbox
          images={[{ id: resource.id, resource, alt: resource.alt }]}
          index={0}
          onClose={() => setOpen(false)}
          label={label}
        />
      )}
    </>
  )
}
