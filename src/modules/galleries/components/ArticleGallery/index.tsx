'use client'

import React, { useState } from 'react'

import type { Media as MediaType } from '@/payload-types'
import { Media } from '@/components/Media'
import { ImageLightbox, type LightboxImage } from '@/modules/galleries/components/ImageLightbox'
import { tLabel } from '@/core/i18n'
import { isLightboxImageResource } from '@/core/utilities/isLightboxImage'
import { cn } from '@/core/utilities/ui'

type Props = {
  items: MediaType[]
  className?: string
}

function tileClass(className?: string) {
  return cn(
    'group relative block w-full overflow-hidden rounded-2xl border border-border bg-muted p-0 text-start appearance-none transition-colors',
    'hover:border-foreground/30',
    'cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    className,
  )
}

const GalleryTile: React.FC<{
  image: LightboxImage
  onOpen: () => void
  className?: string
  imgClassName?: string
  fill?: boolean
  size?: string
}> = ({ image, onOpen, className, imgClassName = 'object-cover transition-transform duration-500 group-hover:scale-105', fill = true, size = '33vw' }) => (
  <button
    type="button"
    onClick={onOpen}
    aria-label={
      image.alt
        ? tLabel(`View ${image.alt}`, `عرض ${image.alt}`)
        : tLabel('View image', 'عرض الصورة')
    }
    className={tileClass(className)}
  >
    <Media
      resource={image.resource}
      fill={fill}
      size={size}
      imgClassName={imgClassName}
      className={fill ? 'absolute inset-0 h-full w-full' : undefined}
    />
  </button>
)

export const ArticleGallery: React.FC<Props> = ({ items, className }) => {
  const images: LightboxImage[] = items.filter(isLightboxImageResource).map((resource, index) => ({
    id: `${resource.id}-${index}`,
    resource,
    alt: resource.alt,
  }))
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  if (images.length < 2) return null

  const count = images.length

  return (
    <div className={cn('not-prose col-start-1 col-span-3 my-8', className)}>
      {count === 2 && (
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {images.map((image, index) => (
            <GalleryTile
              key={image.id}
              image={image}
              onOpen={() => setOpenIndex(index)}
              className="aspect-[4/3]"
              size="50vw"
            />
          ))}
        </div>
      )}

      {count === 3 && (
        <div className="grid grid-cols-2 grid-rows-2 gap-2 sm:gap-3">
          <GalleryTile
            image={images[0]!}
            onOpen={() => setOpenIndex(0)}
            className="row-span-2 min-h-[16rem] sm:min-h-[22rem]"
            size="66vw"
          />
          <GalleryTile image={images[1]!} onOpen={() => setOpenIndex(1)} className="h-full min-h-[7.5rem] sm:min-h-[10.5rem]" size="33vw" />
          <GalleryTile image={images[2]!} onOpen={() => setOpenIndex(2)} className="h-full min-h-[7.5rem] sm:min-h-[10.5rem]" size="33vw" />
        </div>
      )}

      {count >= 4 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          {images.map((image, index) => (
            <GalleryTile
              key={image.id}
              image={image}
              onOpen={() => setOpenIndex(index)}
              className="aspect-[4/3]"
              size="33vw"
            />
          ))}
        </div>
      )}

      {openIndex !== null && (
        <ImageLightbox
          images={images}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          label={tLabel('Photo gallery', 'معرض الصور')}
        />
      )}
    </div>
  )
}
