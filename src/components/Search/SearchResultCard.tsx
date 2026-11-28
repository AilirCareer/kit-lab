'use client'
import React from 'react'
import Link from 'next/link'
import { SearchHighlight } from './SearchHighlight'
import {
  ArrowLeft,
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
  tone: 'amber' | 'crimson'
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
    tone: 'amber',
  },
  videos: {
    Icon: Film,
    arBadge: 'مرئي',
    enBadge: 'Video',
    arAction: 'مشاهدة الفيديو',
    enAction: 'Watch Video',
    arListAction: 'مشاهدة التسجيل',
    enListAction: 'Watch Video',
    tone: 'crimson',
  },
  'video-series': {
    Icon: Layers,
    arBadge: 'سلسلة مرئية',
    enBadge: 'Series',
    arAction: 'عرض السلسلة',
    enAction: 'View Series',
    arListAction: 'عرض السلسلة',
    enListAction: 'Open Series',
    tone: 'crimson',
  },
  audio: {
    Icon: Headphones,
    arBadge: 'صوتي',
    enBadge: 'Audio',
    arAction: 'استماع للتسجيل',
    enAction: 'Listen to Audio',
    arListAction: 'فتح التسجيل الصوتي',
    enListAction: 'Open Audio',
    tone: 'crimson',
  },
  galleries: {
    Icon: Images,
    arBadge: 'تغطية مصورة',
    enBadge: 'Photo Gallery',
    arAction: 'تصفح الألبوم',
    enAction: 'View Gallery',
    arListAction: 'تصفح الصور',
    enListAction: 'Browse Photos',
    tone: 'crimson',
  },
  posts: {
    Icon: FileText,
    arBadge: 'مقال',
    enBadge: 'Article',
    arAction: 'قراءة المقال كاملاً',
    enAction: 'Read Full Article',
    arListAction: 'متابعة القراءة',
    enListAction: 'Continue Reading',
    tone: 'crimson',
  },
  tweets: {
    Icon: MessageSquareQuote,
    arBadge: 'تدوينة',
    enBadge: 'Tweet',
    arAction: 'عرض التدوينة',
    enAction: 'View Post',
    arListAction: 'فتح في أرشيف التدوينات',
    enListAction: 'Open in Posts Archive',
    tone: 'crimson',
  },
  pages: {
    Icon: ScrollText,
    arBadge: 'صفحة',
    enBadge: 'Page',
    arAction: 'قراءة الصفحة',
    enAction: 'View Page',
    arListAction: 'فتح الصفحة',
    enListAction: 'Open Page',
    tone: 'amber',
  },
}

const formatDate = (dateStr: string | null | undefined, isEnglish = false) => {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return null
    if (isEnglish) {
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    }
    return d.toLocaleDateString('ar-SA', {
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
  const isAmber = meta.tone === 'amber'

  const isEnglish = isEnglishPost(result) || isEnglishText(result.title)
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
  const ArrowIcon = isEnglish ? ArrowRight : ArrowLeft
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

  // -------------------------------------------------------------
  // 1. OVERLAY VARIANT (Command Palette Modal Item)
  // -------------------------------------------------------------
  if (variant === 'overlay') {
    return (
      <button
        type="button"
        onClick={onClick}
        dir={isEnglish ? 'ltr' : 'rtl'}
        className={cn(
          'group/card w-full flex items-start gap-3.5 p-3 sm:p-3.5 transition-all duration-200 rounded-2xl border',
          isEnglish ? 'text-left' : 'text-right',
          isActive
            ? 'bg-[#6a0000]/[0.07] border-[#6a0000]/25 shadow-sm dark:bg-red-400/[0.12] dark:border-red-400/30 ring-1 ring-[#6a0000]/20 dark:ring-red-400/25'
            : 'border-transparent hover:bg-muted/70 hover:border-border/60',
        )}
        role="option"
        aria-selected={isActive}
        tabIndex={-1}
      >
        {hasImage ? (
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-muted/80 shrink-0 mt-0.5 border border-border/50 shadow-2xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover/card:scale-105"
              loading="lazy"
            />
          </div>
        ) : (
          <div
            className={cn(
              'w-14 h-14 sm:w-16 sm:h-16 rounded-xl shrink-0 mt-0.5 grid place-items-center border shadow-2xs transition-colors',
              isAmber
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
                : 'bg-[#6a0000]/[0.07] border-[#6a0000]/15 text-[#6a0000] dark:bg-red-400/10 dark:border-red-400/20 dark:text-red-400',
            )}
          >
            <TypeIcon className="w-6 h-6" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 whitespace-normal text-start leading-snug',
                isAmber
                  ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300'
                  : 'bg-[#6a0000]/10 text-[#6a0000] dark:bg-red-400/15 dark:text-red-300',
              )}
            >
              {!isPost && <TypeIcon className="w-2.5 h-2.5 shrink-0" />}
              <span>{typeBadgeLabel}</span>
            </span>

            {matchLabel && (
              <span
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums bg-muted/90 text-muted-foreground border border-border/40 shrink-0"
                title={matchLabel}
              >
                <span>{matchLabel}</span>
              </span>
            )}

            {date && (
              <span className={cn('inline-flex items-center gap-1 text-[11px] text-muted-foreground', isEnglish ? 'ml-auto' : 'mr-auto')}>
                <Calendar className="w-3 h-3 opacity-70" />
                <span>{date}</span>
              </span>
            )}
          </div>

          <h4 className="text-sm sm:text-base font-bold text-foreground line-clamp-1 group-hover/card:text-[#6a0000] dark:group-hover/card:text-red-400 transition-colors">
            <SearchHighlight text={result.title} query={query} />
          </h4>

          {snippetText && (
            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mt-1">
              <SearchHighlight text={snippetText} query={query} maxLength={140} />
            </p>
          )}
        </div>

        <div className="hidden sm:flex items-center self-center shrink-0 text-muted-foreground/50 group-hover/card:text-[#6a0000] dark:group-hover/card:text-red-400 transition-colors">
          <ArrowIcon className={cn('w-4 h-4 transition-transform', isEnglish ? 'group-hover/card:translate-x-1' : 'group-hover/card:-translate-x-1')} />
        </div>
      </button>
    )
  }

  // -------------------------------------------------------------
  // 2. GRID VARIANT (Search Results Page: Card Grid)
  // -------------------------------------------------------------
  if (variant === 'grid') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className={cn(
          'group/grid relative flex flex-col h-full overflow-hidden rounded-2xl border border-black/10 bg-card shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#6a0000]/30 hover:shadow-xl hover:shadow-[#6a0000]/5 dark:border-white/10 dark:hover:border-red-400/30',
          isEnglish ? 'text-left' : 'text-right',
        )}
      >
        <div className="relative aspect-video w-full overflow-hidden bg-muted/60">
          {hasImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover/grid:scale-105"
              loading="lazy"
            />
          ) : (
            <div
              className={cn(
                'h-full w-full grid place-items-center',
                isAmber
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'bg-[#6a0000]/[0.06] text-[#6a0000] dark:bg-red-400/10 dark:text-red-400',
              )}
            >
              <TypeIcon className="w-12 h-12 opacity-60" />
            </div>
          )}

          <div
            className={cn(
              'absolute top-3 z-10 max-w-[calc(100%-1.5rem)]',
              isEnglish ? 'left-3' : 'right-3',
            )}
          >
            <span
              className={cn(
                'inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-md backdrop-blur-md whitespace-normal text-start leading-snug',
                isAmber
                  ? 'bg-amber-900/80 text-amber-100 dark:bg-amber-950/85 dark:text-amber-200'
                  : 'bg-[#6a0000]/85 text-white dark:bg-red-950/85 dark:text-red-200',
              )}
            >
              {!isPost && <TypeIcon className="w-3 h-3 shrink-0" />}
              <span>{typeBadgeLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center gap-2 mb-2.5 text-xs text-muted-foreground font-medium flex-wrap">
            {categories.length > 0 && !isBook && (
              <span className="inline-flex items-center gap-1 text-[#6a0000] dark:text-red-400 font-bold">
                <span>{categories[0].title}</span>
              </span>
            )}
            {categories.length > 0 && !isBook && date && <span>•</span>}
            {date && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 opacity-70" />
                <span>{date}</span>
              </span>
            )}
            {matchLabel && (
              <>
                {(date || (categories.length > 0 && !isBook)) && <span>•</span>}
                <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums bg-muted text-muted-foreground border border-border/40">
                  <span>{matchLabel}</span>
                </span>
              </>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-bold text-foreground line-clamp-2 mb-2 group-hover/grid:text-[#6a0000] dark:group-hover/grid:text-red-400 transition-colors">
            <Link href={href} className="focus:outline-none focus:underline">
              <SearchHighlight text={result.title} query={query} />
            </Link>
          </h3>

          {snippetText && (
            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3 leading-relaxed mb-4 flex-1">
              <SearchHighlight text={snippetText} query={query} maxLength={160} />
            </p>
          )}

          <div className="pt-3 mt-auto border-t border-border/40 flex items-center justify-between text-xs font-bold text-[#6a0000] dark:text-red-400">
            <Link href={href} className="inline-flex items-center gap-1 hover:underline">
              <span>{isEnglish ? meta.enAction : meta.arAction}</span>
              <ArrowIcon className={cn('w-3.5 h-3.5 transition-transform', isEnglish ? 'group-hover/grid:translate-x-1' : 'group-hover/grid:-translate-x-1')} />
            </Link>
            <span className="text-[11px] text-muted-foreground/60 font-normal">
              {isEnglish ? 'Details' : 'عرض التفاصيل'}
            </span>
          </div>
        </div>
      </article>
    )
  }

  // -------------------------------------------------------------
  // 3. LIST VARIANT (Detailed Wide Horizontal Row View)
  // -------------------------------------------------------------
  if (variant === 'list') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className={cn(
          'group/list relative flex flex-col sm:flex-row items-stretch gap-5 p-4 sm:p-5 rounded-2xl border border-black/10 bg-card shadow-xs transition-all duration-300 hover:border-[#6a0000]/30 hover:shadow-lg hover:shadow-[#6a0000]/5 dark:border-white/10 dark:hover:border-red-400/30',
          isEnglish ? 'text-left' : 'text-right',
        )}
      >
        <div className="relative aspect-video sm:aspect-4/3 w-full sm:w-56 shrink-0 overflow-hidden rounded-xl bg-muted/60">
          {hasImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={result.image!.url!}
              alt={result.image?.alt || result.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover/list:scale-105"
              loading="lazy"
            />
          ) : (
            <div
              className={cn(
                'h-full w-full grid place-items-center',
                isAmber
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'bg-[#6a0000]/[0.06] text-[#6a0000] dark:bg-red-400/10 dark:text-red-400',
              )}
            >
              <TypeIcon className="w-10 h-10 opacity-60" />
            </div>
          )}

          <div
            className={cn(
              'absolute top-2.5 z-10 max-w-[calc(100%-1.25rem)]',
              isEnglish ? 'left-2.5' : 'right-2.5',
            )}
          >
            <span
              className={cn(
                'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-md whitespace-normal text-start leading-snug',
                isAmber
                  ? 'bg-amber-900/80 text-amber-100'
                  : 'bg-[#6a0000]/85 text-white',
              )}
            >
              {!isPost && <TypeIcon className="w-2.5 h-2.5 shrink-0" />}
              <span>{typeBadgeLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground font-medium flex-wrap">
              {categories.length > 0 && !isBook && (
                <span className="inline-flex items-center gap-1 text-[#6a0000] dark:text-red-400 font-bold">
                  <span>{categories[0].title}</span>
                </span>
              )}
              {categories.length > 0 && !isBook && date && <span>•</span>}
              {date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 opacity-70" />
                  <span>{date}</span>
                </span>
              )}
              {matchLabel && (
                <>
                  {(date || (categories.length > 0 && !isBook)) && <span>•</span>}
                  <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums bg-muted text-muted-foreground border border-border/40">
                    <span>{matchLabel}</span>
                  </span>
                </>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-bold text-foreground mb-2 group-hover/list:text-[#6a0000] dark:group-hover/list:text-red-400 transition-colors">
              <Link href={href} className="focus:outline-none focus:underline">
                <SearchHighlight text={result.title} query={query} />
              </Link>
            </h3>

            {snippetText && (
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                <SearchHighlight text={snippetText} query={query} maxLength={220} />
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/40">
            <Link
              href={href}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6a0000] dark:text-red-400 hover:underline"
            >
              <span>{isEnglish ? meta.enListAction : meta.arListAction}</span>
              <ArrowIcon className={cn('w-3.5 h-3.5 transition-transform', isEnglish ? 'group-hover/list:translate-x-1' : 'group-hover/list:-translate-x-1')} />
            </Link>

            <span className="text-[11px] text-muted-foreground">
              {baseTypeLabel}
            </span>
          </div>
        </div>
      </article>
    )
  }

  // -------------------------------------------------------------
  // 4. COMPACT VARIANT (Minimalist Clean Row for Fast Scanning)
  // -------------------------------------------------------------
  if (variant === 'compact') {
    return (
      <article
        dir={isEnglish ? 'ltr' : 'rtl'}
        className={cn(
          'group/compact flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 rounded-xl border border-black/[0.06] bg-card hover:border-[#6a0000]/30 hover:bg-muted/40 transition-all duration-200 dark:border-white/[0.06]',
          isEnglish ? 'text-left' : 'text-right',
        )}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={cn(
              'w-8 h-8 rounded-lg shrink-0 grid place-items-center text-xs',
              isAmber
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'bg-[#6a0000]/[0.08] text-[#6a0000] dark:bg-red-400/15 dark:text-red-400',
            )}
          >
            <TypeIcon className="w-4 h-4" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link
                href={href}
                className="text-sm font-bold text-foreground truncate group-hover/compact:text-[#6a0000] dark:group-hover/compact:text-red-400 transition-colors"
              >
                <SearchHighlight text={result.title} query={query} />
              </Link>
            </div>
            {snippetText && (
              <p className="text-[11px] text-muted-foreground truncate hidden sm:block mt-0.5">
                <SearchHighlight text={snippetText} query={query} maxLength={90} />
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-xs text-muted-foreground">
          {matchLabel && (
            <span className="hidden sm:inline-flex rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground border border-border/40">
              {matchLabel}
            </span>
          )}

          {categories.length > 0 && !isBook && (
            <span className="hidden md:inline-flex rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {categories[0].title}
            </span>
          )}

          {date && (
            <span className="text-[11px] tabular-nums whitespace-nowrap">
              {date}
            </span>
          )}

          <Link
            href={href}
            className="p-1 text-muted-foreground hover:text-[#6a0000] dark:hover:text-red-400 transition-colors"
            aria-label={isEnglish ? 'Open' : 'فتح'}
          >
            <ArrowIcon className={cn('w-4 h-4 transition-transform', isEnglish ? 'group-hover/compact:translate-x-0.5' : 'group-hover/compact:-translate-x-0.5')} />
          </Link>
        </div>
      </article>
    )
  }

  return null
}
