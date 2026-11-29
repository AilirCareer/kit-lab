'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Check, Copy, Share2, ExternalLink, BadgeCheck } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import type { TweetDoc } from '@/modules/micro-posts/types'
import { cn } from '@/core/utilities/ui'

const clampClassMap: Record<3 | 4 | 5, string> = {
  3: 'line-clamp-3',
  4: 'line-clamp-4',
  5: 'line-clamp-5',
}

interface TweetCardProps {
  tweet: TweetDoc
  isBookmarked?: boolean
  onToggleBookmark?: (id: number) => void
  isHighlighted?: boolean
  compact?: boolean
  clampLines?: 3 | 4 | 5
  className?: string
}

export const TweetCard: React.FC<TweetCardProps> = ({
  tweet,
  isHighlighted = false,
  compact = false,
  clampLines,
  className,
}) => {
  const [copied, setCopied] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [isTruncated, setIsTruncated] = useState(false)
  const textRef = useRef<HTMLParagraphElement | null>(null)

  useEffect(() => {
    if (!clampLines) {
      setIsTruncated(false)
      return
    }

    const el = textRef.current
    if (!el) return

    const measure = () => {
      if (!expanded) {
        setIsTruncated(el.scrollHeight > el.clientHeight + 1)
      }
    }

    measure()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure)
      observer.observe(el)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [clampLines, expanded, tweet.text])

  const formattedDate = tweet.publishedAt
    ? new Date(tweet.publishedAt).toLocaleDateString(
      siteConfig.locale.defaultLanguage === 'ar' ? 'ar-BH' : 'en-US',
      { year: 'numeric', month: 'long', day: 'numeric' },
    )
    : null

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(tweet.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const textArea = document.createElement('textarea')
      textArea.value = tweet.text
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation()
    const defaultUrl = `https://${siteConfig.identity.domain}`
    const shareData = {
      title: siteConfig.identity.name,
      text: tweet.text,
      url: tweet.sourceUrl || defaultUrl,
    }

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch {
        // Ignored
      }
    }

    const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      `«${tweet.text.slice(0, 220)}${tweet.text.length > 220 ? '...' : ''}»\n\n— ${siteConfig.identity.name}\n${tweet.sourceUrl || defaultUrl}`,
    )}`
    window.open(twitterShareUrl, '_blank', 'noopener,noreferrer')
  }

  const platformBadge =
    tweet.platform === 'telegram'
      ? { label: tLabel('Telegram', 'تيليجرام'), bg: 'border-border bg-muted text-muted-foreground' }
      : tweet.platform === 'official'
        ? { label: siteConfig.identity.shortName, bg: 'border-border bg-accent text-accent-foreground' }
        : { label: 'X', bg: 'border-border bg-muted text-muted-foreground' }

  const fallbackUrl = tweet.sourceUrl || `https://${siteConfig.identity.domain}`

  return (
    <article
      id={`tweet-${tweet.id}`}
      className={cn(
        'group relative flex scroll-mt-24 flex-col rounded-xl border border-border bg-card text-card-foreground transition-colors hover:border-foreground/30',
        compact ? 'p-3' : 'p-3 sm:p-3.5',
        isHighlighted && 'border-primary bg-accent/40 ring-2 ring-ring',
        className,
      )}
    >
      {compact ? (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
            {formattedDate && (
              <time dateTime={tweet.publishedAt || undefined} className="truncate font-medium">
                {formattedDate}
              </time>
            )}
            {formattedDate && <span className="opacity-40">·</span>}
            <span
              className={cn(
                'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                platformBadge.bg,
              )}
            >
              {platformBadge.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 text-muted-foreground">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={tLabel('Copy', 'نسخ')}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                copied
                  ? 'bg-accent text-foreground'
                  : 'hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={tLabel('Share', 'مشاركة')}
              className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>

            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={tLabel('Open source', 'فتح المصدر')}
              className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="mb-2 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Avatar with subtle ring */}
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border sm:h-10 sm:w-10">
              <Image
                src={siteConfig.branding.iconUrl}
                alt={siteConfig.identity.name}
                fill
                unoptimized
                sizes="40px"
                className="object-cover"
                priority={false}
              />
            </div>

            {/* Name & Handle */}
            <div className="flex min-w-0 flex-col">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs font-bold leading-tight tracking-tight text-foreground transition-colors hover:text-primary sm:text-sm">
                  {siteConfig.identity.name}
                </span>
                <BadgeCheck
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-label={tLabel('Verified account', 'حساب موثق')}
                />
              </div>

              <div className="flex items-center gap-1.5 font-sans text-[11px] text-muted-foreground">
                <span className="font-mono text-[11px] opacity-85" dir="ltr">
                  @{siteConfig.identity.shortName.toLowerCase()}
                </span>
                {formattedDate && (
                  <>
                    <span className="opacity-40">·</span>
                    <time dateTime={tweet.publishedAt || undefined} className="truncate">
                      {formattedDate}
                    </time>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className={cn(
                'rounded-full border px-2 py-0.5 text-[10px] font-medium',
                platformBadge.bg,
              )}
            >
              {platformBadge.label}
            </span>
            {tweet.sourceUrl && (
              <a
                href={tweet.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={tLabel('Open source', 'فتح المصدر')}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      <div className="relative my-1 pe-0.5">
        <p
          ref={textRef}
          className={cn(
            'select-text whitespace-pre-wrap font-sans text-[13.5px] font-normal leading-[1.75] tracking-normal text-foreground/95 sm:text-[14.5px]',
            clampLines && !expanded && clampClassMap[clampLines],
          )}
        >
          {tweet.text}
        </p>
        {clampLines && (isTruncated || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="mt-1.5 inline-flex min-h-[40px] items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {expanded ? tLabel('Show less', 'عرض أقل') : tLabel('Show more', 'عرض المزيد')}
          </button>
        )}
      </div>

      {!compact && (
        <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                copied
                  ? 'bg-accent font-semibold text-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? tLabel('Copied', 'تم النسخ') : tLabel('Copy', 'نسخ')}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{tLabel('Share', 'مشاركة')}</span>
            </button>
          </div>

          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{tLabel('Open', 'فتح')}</span>
          </a>
        </div>
      )}
    </article>
  )
}
