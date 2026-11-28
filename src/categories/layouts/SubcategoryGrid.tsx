import Link from 'next/link'
import React from 'react'
import { Layers, ArrowLeft, ArrowRight, BookOpen, MessageSquare, Palette, Scroll, Image as ImageIcon, Twitter } from 'lucide-react'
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
  if (slug === 'tweets' || slug === 'tweet') return Twitter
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
          <span
            className={cn(
              'text-xs font-bold text-muted-foreground',
              isEnglish ? 'mr-2' : 'ml-2',
            )}
          >
            {isEnglish ? 'Subcategories:' : 'التصنيفات الفرعية:'}
          </span>
          {categories.map((child) => {
            const href = resolveCategoryHref(child)
            const Icon = getCategoryIcon(child.slug)
            return (
              <Link
                key={child.id}
                href={href}
                className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground transition-all hover:border-[#6a0000]/40 hover:bg-[#6a0000]/10 hover:text-[#6a0000] dark:hover:text-red-400"
              >
                <Icon className="h-3.5 w-3.5 opacity-70" />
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
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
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
                  'group relative flex flex-col justify-between border border-border/80 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-[#6a0000]/40 hover:shadow-lg hover:shadow-[#6a0000]/5 dark:hover:border-red-500/40',
                  isHub ? 'rounded-2xl p-6 min-h-36' : 'rounded-2xl p-4.5 min-h-24',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6a0000]/10 text-[#6a0000] dark:bg-red-400/10 dark:text-red-400 group-hover:scale-110 group-hover:bg-[#6a0000] group-hover:text-white dark:group-hover:bg-red-500 transition-all duration-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <span
                        className={cn(
                          'font-bold text-foreground group-hover:text-[#6a0000] dark:group-hover:text-red-400 transition-colors block',
                          isHub ? 'text-lg' : 'text-base',
                        )}
                      >
                        {child.title}
                      </span>
                    </div>
                  </div>
                  <div className="h-8 w-8 shrink-0 flex items-center justify-center rounded-full bg-muted/60 text-muted-foreground group-hover:bg-[#6a0000]/10 group-hover:text-[#6a0000] dark:group-hover:text-red-400 transition-colors">
                    {isEnglish ? (
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    ) : (
                      <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                    )}
                  </div>
                </div>

                {isHub && child.description ? (
                  <p className="mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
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

