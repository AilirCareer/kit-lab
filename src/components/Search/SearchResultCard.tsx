'use client'
import React from 'react'
import Link from 'next/link'
import { SearchHighlight } from './SearchHighlight'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FileText,
  Film,
  Headphones,
  Images,
  Layers,
  MessageSquareQuote,
  ScrollText,
} from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { cn } from '@/core/utilities/ui'
import { isEnglishPost, isEnglishText } from '@/core/utilities/language'
import { formatMatchCountLabel, isIgnoredCategory } from '@/core/search/searchUtils'

export interface SearchResultItem {
  id: string | number
  title: string
  slug: string
  description?: string
  collectionType: string
  publishedAt: string | null
  contentSnippet?: string
  plainTextContent?: string
  categories?: Array<{ title: string; categoryID?: string; relationTo?: string }>
  image?: { url: string | null; alt?: string | null } | null
  href?: string
  matchCount?: number
  _relevanceScore?: number
}

export type SearchCardVariant = 'overlay' | 'grid' | 'list' | 'compact'

interface SearchResultCardProps {
  result: SearchResultItem
  query: string
  isActive?: boolean
  onClick?: () => void
  variant?: SearchCardVariant
}

type CollectionVisualMeta = {
  Icon: React.FC<{ className?: string }>
  arBadge: string
  enBadge: string
  arAction: string
  enAction: string
  arListAction: string
  enListAction: string
}

const COLLECTION_META: Record<string, CollectionVisualMeta> = {
  books: {
    Icon: BookOpen,
    arBadge: 'كتاب',
    enBadge: 'Book',
    arAction: 'تصفح الكتاب',
    enAction: 'Browse Book',
    arListAction: 'فتح صفحة الكتاب',
    enListAction: 'Open Book Page',
  },
  videos: {
    Icon: Film,
    arBadge: 'مرئي',
    enBadge: 'Video',
    arAction: 'مشاهدة الفيديو',
    enAction: 'Watch Video',
    arListAction: 'مشاهدة التسجيل',
    enListAction: 'Watch Video',
  },
  'video-series': {
    Icon: Layers,
    arBadge: 'سلسلة مرئية',
    enBadge: 'Series',
    arAction: 'عرض السلسلة',
    enAction: 'View Series',
    arListAction: 'عرض السلسلة',
    enListAction: 'Open Series',
  },
  audio: {
    Icon: Headphones,
    arBadge: 'صوتي',
    enBadge: 'Audio',
    arAction: 'استماع للتسجيل',
    enAction: 'Listen to Audio',
    arListAction: 'فتح التسجيل الصوتي',
    enListAction: 'Open Audio',
  },
  galleries: {
    Icon: Images,
    arBadge: 'تغطية مصورة',
    enBadge: 'Photo Gallery',
    arAction: 'تصفح الألبوم',
    enAction: 'View Gallery',
    arListAction: 'تصفح الصور',
    enListAction: 'Browse Photos',
  },
  posts: {
    Icon: FileText,
    arBadge: 'مقال',
    enBadge: 'Article',
    arAction: 'قراءة المقال',
    enAction: 'Read Article',
    arListAction: 'متابعة القراءة',
    enListAction: 'Continue Reading',
  },
  tweets: {
    Icon: MessageSquareQuote,
    arBadge: 'تدوينة',
    enBadge: 'Note',
    arAction: 'عرض التدوينة',
    enAction: 'View Post',
    arListAction: 'فتح في الأرشيف',
    enListAction: 'Open in Archive',
  },
  pages: {
    Icon: ScrollText,
    arBadge: 'صفحة',
    enBadge: 'Page',
    arAction: 'قراءة الصفحة',
    enAction: 'View Page',
    arListAction: 'فتح الصفحة',
    enListAction: 'Open Page',
  },
}

const formatDate = (dateStr: string | null | undefined, isEnglish = true) => {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return null
    return d.toLocaleDateString(isEnglish ? 'en-US' : 'ar', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return null
  }
}

export const SearchResultCard: React.FC<SearchResultCardProps> = ({
  result,
  query,
  isActive = false,
  onClick,
  variant = 'overlay',
}) => {
  const collectionType = result.collectionType || 'posts'
  const isBook = collectionType === 'books'
  const isPost = collectionType === 'posts'
  const meta = COLLECTION_META[collectionType] || COLLECTION_META.posts!
  const TypeIcon = meta.Icon

  const isEnglish =
    siteConfig.locale.defaultLanguage === 'en'
      ? isEnglishPost(result) || isEnglishText(result.title) || true
      : isEnglishPost(result) || isEnglishText(result.title)
  const date = formatDate(result.publishedAt, isEnglish)
  const hasImage = Boolean(result.image?.url)
  const snippetText = result.contentSnippet || result.description || ''
  const baseHref =
    result.href ||
    (collectionType === 'video-series'
      ? `/videos/series/${result.slug}`
      : collectionType === 'tweets'
        ? '/tweets'
        : collectionType === 'pages'
          ? result.slug === 'home'
            ? '/'
            : `/${result.slug}`
          : `/${collectionType}/${result.slug}`)

  const trimmedQuery = query.trim()
  const href = trimmedQuery
    ? `${baseHref}${baseHref.includes('?') ? '&' : '?'}highlight=${encodeURIComponent(trimmedQuery)}`
    : baseHref
  const categories = (result.categories || []).filter((c) => !isIgnoredCategory(c))
  const primaryCategory = categories[0]?.title || ''
  const hasCategory = Boolean(primaryCategory)

  const baseTypeLabel = isEnglish ? meta.enBadge : meta.arBadge
  const typeBadgeLabel = isBook
    ? hasCategory
      ? `${baseTypeLabel} • ${primaryCategory}`
      : baseTypeLabel
    : isPost && hasCategory
      ? primaryCategory
      : baseTypeLabel

  const matchCount = result.matchCount
  const matchLabel =
    matchCount != null && matchCount > 0 && trimmedQuery
      ? formatMatchCountLabel(matchCount, isEnglish)
      : ''

  if (variant === 'overlay') {
    return (
      <button
        type="button"
        onClick={onClick}
        dir={isEnglish ? 'ltr' : 'rtl'}
        className={cn(
          'group/card flex w-full items-start gap-3.5 rounded-lg border p-3 text-start transition-colors',
          isActive
            ? 'border-border bg-accent text-foreground'
            : 'border-transparent hover:border-border hover:bg-muted/60',
        )}
        role="option"
        aria-selected={isActive}
        tabIndex={-1}
      >
        {hasImage ? (
          <div className="relative mt-0.5 h-14 w-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="mt-0.5 grid h-14 w-14 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
            <TypeIcon className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground">
              {!isPost && <TypeIcon className="h-3 w-3 shrink-0 text-muted-foreground" />}
              <span>{typeBadgeLabel}</span>
            </span>

            {matchLabel && (
              <span className="inline-flex shrink-0 items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                {matchLabel}
              </span>
            )}

            {date && (
              <span className="ms-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>{date}</span>
              </span>
            )}
          </div>

          <h4 className="line-clamp-1 text-sm font-semibold text-foreground">
            <SearchHighlight text={result.title} query={query} />
          </h4>

          {snippetText && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              <SearchHighlight text={snippetText} query={query} maxLength={140} />
            </p>
          )}
        </div>

        <div className="hidden shrink-0 self-center text-muted-foreground transition-colors group-hover/card:text-foreground sm:flex">
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </div>
      </button>
    )
  }

  if (variant === 'grid') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className="group/grid relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card text-start transition-colors hover:border-foreground/25"
      >
        <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-muted">
          {hasImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover/grid:scale-[1.02]"
              loading="lazy"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-muted text-muted-foreground">
              <TypeIcon className="h-10 w-10 opacity-60" />
            </div>
          )}

          <div className="absolute start-3 top-3 z-10 max-w-[calc(100%-1.5rem)]">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground">
              {!isPost && <TypeIcon className="h-3 w-3 shrink-0 text-muted-foreground" />}
              <span>{typeBadgeLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {categories.length > 0 && !isBook && (
              <span className="font-medium text-foreground">{categories[0].title}</span>
            )}
            {categories.length > 0 && !isBook && date && <span>•</span>}
            {date && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>{date}</span>
              </span>
            )}
            {matchLabel && (
              <>
                {(date || (categories.length > 0 && !isBook)) && <span>•</span>}
                <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                  {matchLabel}
                </span>
              </>
            )}
          </div>

          <h3 className="mb-2 line-clamp-2 text-base font-semibold text-foreground sm:text-lg">
            <Link href={href} className="hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
              <SearchHighlight text={result.title} query={query} />
            </Link>
          </h3>

          {snippetText && (
            <p className="mb-4 flex-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              <SearchHighlight text={snippetText} query={query} maxLength={160} />
            </p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs font-medium text-foreground">
            <Link href={href} className="inline-flex items-center gap-1 hover:underline">
              <span>{isEnglish ? meta.enAction : meta.arAction}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </article>
    )
  }

  if (variant === 'list') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className="group/list relative flex flex-col items-stretch gap-5 rounded-xl border border-border bg-card p-4 text-start transition-colors hover:border-foreground/25 sm:flex-row sm:p-5"
      >
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:aspect-4/3 sm:w-52">
          {hasImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-muted text-muted-foreground">
              <TypeIcon className="h-9 w-9 opacity-60" />
            </div>
          )}

          <div className="absolute start-2.5 top-2.5 z-10 max-w-[calc(100%-1.25rem)]">
            <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground">
              {!isPost && <TypeIcon className="h-2.5 w-2.5 shrink-0 text-muted-foreground" />}
              <span>{typeBadgeLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {categories.length > 0 && !isBook && (
                <span className="font-medium text-foreground">{categories[0].title}</span>
              )}
              {categories.length > 0 && !isBook && date && <span>•</span>}
              {date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{date}</span>
                </span>
              )}
              {matchLabel && (
                <>
                  {(date || (categories.length > 0 && !isBook)) && <span>•</span>}
                  <span className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                    {matchLabel}
                  </span>
                </>
              )}
            </div>

            <h3 className="mb-2 text-base font-semibold text-foreground sm:text-lg">
              <Link href={href} className="hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
                <SearchHighlight text={result.title} query={query} />
              </Link>
            </h3>

            {snippetText && (
              <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                <SearchHighlight text={snippetText} query={query} maxLength={220} />
              </p>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <Link
              href={href}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:underline"
            >
              <span>{isEnglish ? meta.enListAction : meta.arListAction}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Link>

            <span className="text-xs text-muted-foreground">{baseTypeLabel}</span>
          </div>
        </div>
      </article>
    )
  }

  if (variant === 'compact') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className="group/compact flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-start transition-colors hover:border-foreground/25"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
            <TypeIcon className="h-4 w-4" />
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={href}
              className="block truncate text-sm font-semibold text-foreground hover:underline underline-offset-4"
            >
              <SearchHighlight text={result.title} query={query} />
            </Link>
            {snippetText && (
              <p className="mt-0.5 hidden truncate text-xs text-muted-foreground sm:block">
                <SearchHighlight text={snippetText} query={query} maxLength={90} />
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
          {matchLabel && (
            <span className="hidden rounded border border-border bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums sm:inline-flex">
              {matchLabel}
            </span>
          )}

          {categories.length > 0 && !isBook && (
            <span className="hidden rounded bg-muted px-2 py-0.5 text-[11px] font-medium md:inline-flex">
              {categories[0].title}
            </span>
          )}

          {date && <span className="whitespace-nowrap text-xs tabular-nums">{date}</span>}

          <Link
            href={href}
            className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={isEnglish ? 'Open' : 'فتح'}
          >
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
      </article>
    )
  }

  return null
}
