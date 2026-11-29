import Link from 'next/link'
import React from 'react'
import { Layers, ArrowRight, BookOpen, MessageSquare, Palette, Scroll, Image as ImageIcon } from 'lucide-react'
import type { Category } from '@/payload-types'
import { getCategoryPath } from '../../core/utilities/getCategoryPath'
import { audioArchiveHref, isAudioCategory } from '@/modules/audio/lib/isAudioCategory'
import { isTweetsCategory, tweetsArchiveHref } from '@/modules/micro-posts/lib/isTweetsCategory'
import { isEnglishCategory } from '@/core/utilities/language'
import { cn } from '@/core/utilities/ui'

type Props = {
  categories: Category[]
  className?: string
  isEnglish?: boolean
  variant?: 'default' | 'hub' | 'pills'
}

function getCategoryIcon(slug?: string | null) {
  if (!slug) return Layers
  if (slug === 'pdros' || slug === 'dros') return BookOpen
  if (slug === 'pmo' || slug === 'mo') return MessageSquare
  if (slug === 'des') return Palette
  if (slug === 'pfp' || slug === 'fp') return Scroll
  if (slug === 'pic') return ImageIcon
  return Layers
}

function resolveCategoryHref(category: Category): string {
  if (isAudioCategory(category)) return audioArchiveHref()
  if (isTweetsCategory(category)) return tweetsArchiveHref()
  return getCategoryPath(category)
}

export const SubcategoryGrid: React.FC<Props> = ({
  categories,
  className,
  isEnglish: isEnglishFromProps,
  variant = 'default',
}) => {
  if (!categories.length) return null

  const isEnglish = isEnglishFromProps ?? categories.some((c) => isEnglishCategory(c))

  if (variant === 'pills') {
    return (
      <div className={cn('container', className)} dir={isEnglish ? 'ltr' : 'rtl'}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-2 text-xs font-semibold text-muted-foreground">
            {isEnglish ? 'Subcategories:' : 'التصنيفات الفرعية:'}
          </span>
          {categories.map((child) => {
            const href = resolveCategoryHref(child)
            const Icon = getCategoryIcon(child.slug)
            return (
              <Link
                key={child.id}
                href={href}
                className="flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{child.title}</span>
              </Link>
            )
          })}
        </div>
      </div>
    )
  }

  const isHub = variant === 'hub'

  return (
    <div className={cn('container', className)} dir={isEnglish ? 'ltr' : 'rtl'}>
      <ul
        className={cn(
          'grid gap-4',
          isHub
            ? 'grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
        )}
      >
        {categories.map((child) => {
          const href = resolveCategoryHref(child)
          const Icon = getCategoryIcon(child.slug)

          return (
            <li key={child.id}>
              <Link
                href={href}
                className={cn(
                  'group relative flex flex-col justify-between rounded-xl border border-border bg-card transition-colors hover:border-foreground/25 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isHub ? 'min-h-36 p-6' : 'min-h-24 p-4',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className={cn('block font-semibold text-foreground', isHub ? 'text-lg' : 'text-base')}>
                      {child.title}
                    </span>
                  </div>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:text-foreground">
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                  </div>
                </div>

                {isHub && child.description ? (
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {child.description}
                  </p>
                ) : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
