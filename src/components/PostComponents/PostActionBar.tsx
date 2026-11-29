'use client'

import React, { useState, useEffect } from 'react'
import {
  Bookmark,
  Printer,
  Check,
  Copy,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react'
import { cn } from '@/core/utilities/ui'
import { isArticleBookmarked, toggleArticleBookmark } from '@/core/utilities/bookmarks'

type Props = {
  title: string
  slug?: string
  url?: string
  isEnglish?: boolean
  fontSizeLevel?: number
  onFontSizeChange?: (delta: number) => void
}

export const PostActionBar: React.FC<Props> = ({
  title,
  slug = '',
  url,
  isEnglish = true,
  fontSizeLevel = 0,
  onFontSizeChange,
}) => {
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [bookmarkFeedback, setBookmarkFeedback] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : url || ''

  useEffect(() => {
    if (slug) {
      setIsBookmarked(isArticleBookmarked(slug))
    }

    const handleBookmarksChanged = (e: CustomEvent<{ slug?: string; isBookmarked?: boolean }>) => {
      if (e.detail?.slug === slug && typeof e.detail.isBookmarked === 'boolean') {
        setIsBookmarked(e.detail.isBookmarked)
      }
    }

    window.addEventListener('bookmarks-changed', handleBookmarksChanged as EventListener)
    return () =>
      window.removeEventListener('bookmarks-changed', handleBookmarksChanged as EventListener)
  }, [slug])

  const handleBookmarkToggle = () => {
    if (!slug) return
    const nextState = toggleArticleBookmark({
      slug,
      title,
      url: currentUrl,
    })
    setIsBookmarked(nextState)
    setBookmarkFeedback(
      isEnglish
        ? nextState
          ? 'Saved'
          : 'Removed'
        : nextState
          ? 'تم الحفظ'
          : 'تمت الإزالة',
    )
    setTimeout(() => setBookmarkFeedback(null), 2500)
  }

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const handleShareWhatsApp = () => {
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + currentUrl)}`,
      '_blank',
    )
  }

  const handleShareTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(title)}`,
      '_blank',
    )
  }

  const handleShareX = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(currentUrl)}`,
      '_blank',
    )
  }

  const fontSizeLabels: Record<number, string> = isEnglish
    ? {
        [-1]: 'Small',
        [0]: 'Default',
        [1]: 'Large',
        [2]: 'X-Large',
      }
    : {
        [-1]: 'صغير',
        [0]: 'عادي',
        [1]: 'كبير',
        [2]: 'عريض',
      }

  return (
    <div
      className="my-6 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3 text-xs text-muted-foreground"
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      <div className="flex items-center gap-2">
        {onFontSizeChange && (
          <div className="flex items-center rounded-md border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => onFontSizeChange(-1)}
              disabled={fontSizeLevel <= -1}
              className={cn(
                'min-h-[36px] cursor-pointer rounded px-2.5 py-1 font-semibold text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                fontSizeLevel <= -1
                  ? 'cursor-not-allowed text-muted-foreground opacity-40'
                  : 'hover:bg-accent',
              )}
              aria-label={isEnglish ? 'Decrease font size' : 'تصغير حجم الخط'}
              title={isEnglish ? 'Decrease font size' : 'تصغير حجم الخط'}
            >
              -A
            </button>
            <div className="min-w-[4rem] border-x border-border px-2 py-0.5 text-center text-[11px] font-medium text-foreground">
              {fontSizeLabels[fontSizeLevel] || (isEnglish ? 'Font' : 'الخط')}
            </div>
            <button
              type="button"
              onClick={() => onFontSizeChange(1)}
              disabled={fontSizeLevel >= 2}
              className={cn(
                'min-h-[36px] cursor-pointer rounded px-2.5 py-1 font-semibold text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                fontSizeLevel >= 2
                  ? 'cursor-not-allowed text-muted-foreground opacity-40'
                  : 'hover:bg-accent',
              )}
              aria-label={isEnglish ? 'Increase font size' : 'تكبير حجم الخط'}
              title={isEnglish ? 'Increase font size' : 'تكبير حجم الخط'}
            >
              +A
            </button>
          </div>
        )}
      </div>

      <div className="ms-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={isEnglish ? 'Share via WhatsApp' : 'مشاركة عبر واتساب'}
          title={isEnglish ? 'Share via WhatsApp' : 'مشاركة عبر واتساب'}
        >
          <MessageCircle className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleShareTelegram}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={isEnglish ? 'Share via Telegram' : 'مشاركة عبر تيليجرام'}
          title={isEnglish ? 'Share via Telegram' : 'مشاركة عبر تيليجرام'}
        >
          <Send className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleShareX}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={isEnglish ? 'Share on X' : 'مشاركة عبر X'}
          title={isEnglish ? 'Share on X' : 'مشاركة عبر X'}
        >
          <Share2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleCopyLink}
          className={cn(
            'flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            copied
              ? 'border-success bg-success/10 text-foreground'
              : 'border-border bg-card text-foreground hover:bg-accent',
          )}
          aria-label={isEnglish ? 'Copy link' : 'نسخ الرابط'}
        >
          {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
          <span>
            {copied
              ? isEnglish
                ? 'Copied'
                : 'تم النسخ'
              : isEnglish
                ? 'Copy link'
                : 'نسخ الرابط'}
          </span>
        </button>

        <div className="relative flex items-center">
          <button
            type="button"
            onClick={handleBookmarkToggle}
            className={cn(
              'grid h-10 w-10 cursor-pointer place-items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isBookmarked
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-foreground hover:bg-accent',
            )}
            aria-label={
              isEnglish
                ? isBookmarked
                  ? 'Remove bookmark'
                  : 'Bookmark article'
                : isBookmarked
                  ? 'إزالة من المفضلة'
                  : 'حفظ في المفضلة'
            }
          >
            <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
          </button>

          {bookmarkFeedback && (
            <span className="absolute -top-8 start-0 z-20 whitespace-nowrap rounded bg-foreground px-2 py-1 text-[10px] font-medium text-background shadow-sm">
              {bookmarkFeedback}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="hidden h-10 w-10 cursor-pointer place-items-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid"
          aria-label={isEnglish ? 'Print article' : 'طباعة المقال'}
          title={isEnglish ? 'Print article' : 'طباعة المقال'}
        >
          <Printer className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
