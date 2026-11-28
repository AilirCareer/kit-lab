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
      ? { label: 'Telegram', bg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' }
      : tweet.platform === 'official'
        ? { label: siteConfig.identity.shortName, bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' }
        : { label: '𝕏', bg: 'bg-neutral-500/10 text-neutral-700 dark:text-neutral-300' }

  const fallbackUrl = tweet.sourceUrl || `https://${siteConfig.identity.domain}`

  return (
    <article
      id={`tweet-${tweet.id}`}
      className={cn(
        'group relative flex flex-col rounded-xl border border-border/70 bg-card transition-all duration-200 hover:border-primary/30 hover:shadow-sm scroll-mt-24',
        compact ? 'p-3' : 'p-3 sm:p-3.5',
        isHighlighted && 'ring-2 ring-primary/50 border-primary/50 bg-primary/[0.03]',
        className,
      )}
      dir={siteConfig.locale.direction}
    >
      {compact ? (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-muted-foreground">
            {formattedDate && (
              <time dateTime={tweet.publishedAt || undefined} className="truncate font-medium">
                {formattedDate}
              </time>
            )}
            {formattedDate && <span className="opacity-40">·</span>}
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[10px] font-medium border border-current/10 shrink-0',
                platformBadge.bg,
              )}
            >
              {platformBadge.label}
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0 text-muted-foreground">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy"
              className={cn(
                'p-1.5 rounded-lg transition-colors',
                copied
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'hover:bg-muted hover:text-foreground',
              )}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share"
              className="p-1.5 rounded-lg hover:bg-muted hover:text-foreground transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>

            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open source"
              className="p-1.5 rounded-lg hover:bg-muted hover:text-primary transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2.5 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Avatar with subtle ring */}
            <div className="relative h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full overflow-hidden ring-2 ring-primary/15 bg-muted">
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
            <div className="min-w-0 flex flex-col">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-tight hover:text-primary transition-colors">
                  {siteConfig.identity.name}
                </span>
                <BadgeCheck
                  className="h-3.5 w-3.5 shrink-0 text-primary fill-primary/15"
                  aria-label={tLabel('Verified account', 'حساب موثق')}
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-sans">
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

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[10px] font-medium border border-current/10',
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
                aria-label="Open source"
                className="p-1 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}

      <div className="relative my-1 pr-0.5">
        <p
          ref={textRef}
          className={cn(
            'font-sans text-[13.5px] sm:text-[14.5px] text-foreground/95 leading-[1.75] font-normal tracking-normal select-text whitespace-pre-wrap',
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
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline rounded"
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      {!compact && (
        <div className="mt-2.5 pt-2 border-t border-border/50 flex items-center justify-between text-muted-foreground text-[11px]">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all duration-150',
                copied
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'hover:bg-muted hover:text-foreground text-muted-foreground',
              )}
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-muted hover:text-foreground text-muted-foreground transition-colors"
            >
              <Share2 className="h-3 w-3" />
              <span>Share</span>
            </button>
          </div>

          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/70 hover:text-primary transition-colors"
          >
            <span>Open</span>
          </a>
        </div>
      )}
    </article>
  )
}
