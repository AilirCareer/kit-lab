import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export type HeaderProps = {
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  titleAlign?: 'start' | 'center' | null
  titleSize?: 'sm' | 'md' | 'lg' | null
  headerLinkLabel?: string | null
  headerLinkUrl?: string | null
}

export const BlockHeader: React.FC<HeaderProps> = (props) => {
  const {
    showHeader = true,
    eyebrow,
    title,
    subtitle,
    titleAlign = 'start',
    titleSize = 'lg',
    headerLinkLabel,
    headerLinkUrl,
  } = props

  if (showHeader === false) return null

  const isCentered = titleAlign === 'center'

  const titleSizeClasses =
    titleSize === 'sm'
      ? 'text-2xl font-bold tracking-tight sm:text-3xl'
      : titleSize === 'md'
      ? 'text-3xl font-extrabold tracking-tight sm:text-4xl'
      : 'text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl'

  return (
    <div
      className={`mb-10 sm:mb-14 ${
        isCentered ? 'text-center max-w-3xl mx-auto' : 'flex flex-col md:flex-row md:items-end justify-between gap-6'
      }`}
      dir="rtl"
    >
      <div className={isCentered ? 'space-y-3' : 'space-y-3 max-w-2xl'}>
        {eyebrow && (
          <div
            className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-semibold tracking-wide bg-primary/10 text-primary border border-primary/20 backdrop-blur-sm ${
              isCentered ? 'justify-center mx-auto' : ''
            }`}
          >
            <span>{eyebrow}</span>
          </div>
        )}

        {title && (
          <h2 className={`${titleSizeClasses} text-foreground leading-[1.2]`}>
            {title}
          </h2>
        )}

        {subtitle && (
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed font-normal">
            {subtitle}
          </p>
        )}
      </div>

      {headerLinkLabel &&
        headerLinkUrl &&
        headerLinkUrl !== '/posts' &&
        !headerLinkLabel.includes('كل المقالات') && (
          <div className={`shrink-0 ${isCentered ? 'pt-4' : ''}`}>
            <Link
              href={headerLinkUrl}
              className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary/80 transition-colors group py-2 px-4 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/10"
            >
              <span>{headerLinkLabel}</span>
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </Link>
          </div>
        )}
    </div>
  )
}
