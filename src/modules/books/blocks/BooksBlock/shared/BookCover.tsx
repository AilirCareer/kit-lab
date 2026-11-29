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
      ? 'shadow-sm'
      : variant === 'hero'
        ? 'shadow-lg'
        : variant === 'shelf'
          ? 'shadow-md'
          : 'shadow-sm'

  const radiusClass = variant === 'shelf' ? 'rounded-e-sm rounded-s-md' : 'rounded-lg'

  const content = (
    <>
      {showCoverImage && cover ? (
        <Media
          resource={cover}
          size={size}
          fill
          pictureClassName="absolute inset-0 h-full w-full"
          imgClassName={`object-cover transition-transform duration-300 group-hover/cover:scale-[1.03] ${imgClassName}`}
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-muted p-4 text-center text-muted-foreground">
          <BookOpen className="h-8 w-8 opacity-60" aria-hidden />
          <span className="line-clamp-3 text-xs font-semibold leading-snug">{title}</span>
        </div>
      )}
    </>
  )

  const sharedClassName = `group/cover relative overflow-hidden border border-border bg-muted ${aspectClassName} ${radiusClass} ${shadowClass} ${className}`

  if (href) {
    return (
      <Link
        href={href}
        className={`${sharedClassName} block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
        aria-label={title}
      >
        {content}
      </Link>
    )
  }

  return <div className={sharedClassName}>{content}</div>
}
