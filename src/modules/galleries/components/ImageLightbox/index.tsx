'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

import type { Media as MediaType } from '@/payload-types'
import { Media } from '@/components/Media'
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
  label = 'عرض الصورة',
}) => {
  const [activeIndex, setActiveIndex] = useState(index)
  const stripRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  const count = images.length
  const active = images[activeIndex] || images[0]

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
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') goNext()
      if (event.key === 'ArrowRight') goPrev()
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
      className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label={active.alt || label}
      onClick={onClose}
    >
      <div className="relative flex shrink-0 items-center justify-between px-4 py-3 sm:px-6">
        {count > 1 ? (
          <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur-md">
            {activeIndex + 1} / {count}
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
          aria-label="إغلاق"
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
          imgClassName="h-auto max-h-[90vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
          size="100vw"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute start-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/20 sm:start-4"
              aria-label="السابق"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute end-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white/20 sm:end-4"
              aria-label="التالي"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {(count > 1 || active.alt) && (
        <div
          className="shrink-0 border-t border-white/10 bg-black/40 px-4 py-4 backdrop-blur-md sm:px-6"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-4">
            {active.alt ? (
              <p className="text-start text-sm leading-relaxed text-white/80">{active.alt}</p>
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
                      aria-label={image.alt || 'صورة'}
                      aria-current={isActive}
                      className={cn(
                        'relative h-16 w-16 shrink-0 overflow-hidden rounded-lg transition-all sm:h-20 sm:w-20',
                        isActive
                          ? 'ring-2 ring-[#c70000] ring-offset-2 ring-offset-black'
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
        aria-label={resource.alt || label || 'عرض الصورة بالحجم الأصلي'}
        className={cn(
          'group cursor-zoom-in border-0 bg-transparent p-0 text-start outline-none focus-visible:ring-2 focus-visible:ring-[#6a0000]',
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
