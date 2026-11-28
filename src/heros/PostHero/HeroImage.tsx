'use client'

import React from 'react'

import type { Media as MediaType } from '@/payload-types'
import { Media } from '@/components/Media'
import { MediaLightboxButton } from '@/modules/galleries/components/ImageLightbox'

type Props = {
  resource: MediaType
  caption?: string | null
  isEnglish?: boolean
}

export const HeroImage: React.FC<Props> = ({ resource, caption, isEnglish }) => {
  return (
    <div className="max-w-5xl mx-auto">
      <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden rounded-3xl border border-border/80 bg-muted shadow-lg">
        <MediaLightboxButton
          resource={resource}
          fill
          priority
          label={isEnglish ? 'View original image' : 'عرض الصورة بالحجم الأصلي'}
        >
          <Media
            fill
            priority
            imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
            resource={resource}
          />
        </MediaLightboxButton>
      </div>
      {caption ? (
        <p className="mt-2 text-center text-xs text-muted-foreground italic">
          {isEnglish ? `Image: ${caption}` : `الصورة: ${caption}`}
        </p>
      ) : null}
    </div>
  )
}
