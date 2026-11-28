'use client'

import React from 'react'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { Media } from '@/components/Media'
import type { Media as MediaType } from '@/payload-types'

export type BookCoverProps = {
  cover: MediaType | null
  title: string
  href?: string | null
  showCoverImage?: boolean
  size?: string
  className?: string
  imgClassName?: string
  aspectClassName?: string
  /** Softer / flatter shadow for dense grids */
  variant?: 'default' | 'flat' | 'hero' | 'shelf'
}

export const BookCover: React.FC<BookCoverProps> = ({
  cover,
  title,
  href,
  showCoverImage = true,
  size = '300px',
  className = '',
  imgClassName = '',
  aspectClassName = 'aspect-[2/3]',
  variant = 'default',
}) => {
  const shadowClass =
    variant === 'flat'
      ? 'shadow-md'
      : variant === 'hero'
        ? 'shadow-[0_28px_60px_-12px_rgba(0,0,0,0.55)]'
        : variant === 'shelf'
          ? 'shadow-[8px_14px_28px_rgba(0,0,0,0.55)]'
          : 'shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)]'

  const radiusClass = variant === 'shelf' ? 'rounded-r-sm rounded-l-md' : 'rounded-lg'

  const content = (
    <>
      {/* Spine edge (physical right — Arabic cover convention) */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-20 w-2.5 bg-gradient-to-l from-black/35 via-white/10 to-transparent"
        aria-hidden
      />

      {/* Soft page edge */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-20 w-px bg-white/25"
        aria-hidden
      />

      {showCoverImage && cover ? (
        <Media
          resource={cover}
          size={size}
          fill
          pictureClassName="absolute inset-0 h-full w-full"
          imgClassName={`object-cover transition-transform duration-500 group-hover/cover:scale-[1.04] ${imgClassName}`}
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-stone-800 to-stone-950 p-4 text-center text-stone-300">
          <BookOpen className="h-9 w-9 opacity-50" aria-hidden />
          <span className="line-clamp-3 text-xs font-semibold leading-snug">{title}</span>
        </div>
      )}

      {/* Gloss wash */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-tr from-black/40 via-transparent to-white/10 opacity-60"
        aria-hidden
      />
    </>
  )

  const sharedClassName = `group/cover relative overflow-hidden bg-muted ${aspectClassName} ${radiusClass} ${shadowClass} ${className}`

  if (href) {
    return (
      <Link href={href} className={`${sharedClassName} block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50`} aria-label={title}>
        {content}
      </Link>
    )
  }

  return <div className={sharedClassName}>{content}</div>
}
