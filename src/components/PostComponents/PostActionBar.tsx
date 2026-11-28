'use client'

import React, { useState, useEffect } from 'react'
import {
  Bookmark,
  Printer,
  Check,
  Copy,
  MessageCircle,
  Send,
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
  isEnglish = false,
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

  // Sync initial bookmark state and listen to updates
  useEffect(() => {
    if (slug) {
      setIsBookmarked(isArticleBookmarked(slug))
    }

    const handleBookmarksChanged = (e: any) => {
      if (e.detail?.slug === slug) {
        setIsBookmarked(e.detail.isBookmarked)
      }
    }

    window.addEventListener('bookmarks-changed', handleBookmarksChanged)
    return () => window.removeEventListener('bookmarks-changed', handleBookmarksChanged)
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
          ? 'Saved to bookmarks'
          : 'Removed'
        : nextState
          ? 'تم الحفظ في المفضلة'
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
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + currentUrl)}`, '_blank')
  }

  const handleShareTelegram = () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(title)}`, '_blank')
  }

  const handleShareX = () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(currentUrl)}`, '_blank')
  }

  const fontSizeLabels: Record<number, string> = isEnglish
    ? {
        [-1]: 'Small',
        [0]: 'Default',
        [1]: 'Large',
        [2]: 'X-Large',
      }
    : {
        [-1]: 'خط صغير',
        [0]: 'خط عادي',
        [1]: 'خط كبير',
        [2]: 'خط عريض',
      }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-y border-border/80 py-3.5 my-6 text-xs text-muted-foreground"
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      {/* Font Size Controls */}
      <div className="flex items-center gap-2">
        {onFontSizeChange && (
          <div className="flex items-center rounded-xl border border-border bg-card p-1 shadow-xs">
            <button
              onClick={() => onFontSizeChange(-1)}
              disabled={fontSizeLevel <= -1}
              className={cn(
                'rounded-lg px-2.5 py-1 font-bold text-foreground transition-all cursor-pointer',
                fontSizeLevel <= -1
                  ? 'opacity-40 cursor-not-allowed text-muted-foreground'
                  : 'hover:bg-muted active:scale-95',
              )}
              title={isEnglish ? 'Decrease font size (-A)' : 'تصغير حجم الخط (-A)'}
            >
              -A
            </button>
            <div className="px-2 py-0.5 text-[11px] font-bold text-foreground/90 border-x border-border/60 min-w-[4rem] text-center">
              {fontSizeLabels[fontSizeLevel] || (isEnglish ? 'Font' : 'الخط')}
            </div>
            <button
              onClick={() => onFontSizeChange(1)}
              disabled={fontSizeLevel >= 2}
              className={cn(
                'rounded-lg px-2.5 py-1 font-bold text-foreground transition-all cursor-pointer',
                fontSizeLevel >= 2
                  ? 'opacity-40 cursor-not-allowed text-muted-foreground'
                  : 'hover:bg-muted active:scale-95',
              )}
              title={isEnglish ? 'Increase font size (+A)' : 'تكبير حجم الخط (+A)'}
            >
              +A
            </button>
          </div>
        )}
      </div>

      {/* Share, Bookmark, Print */}
      <div className={cn('flex items-center gap-2', isEnglish ? 'ml-auto' : 'mr-auto')}>
        {/* Share Buttons */}
        <div className="relative">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleShareWhatsApp}
              className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-emerald-500 hover:text-emerald-600 cursor-pointer"
              title={isEnglish ? 'Share via WhatsApp' : 'مشاركة عبر واتساب'}
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button
              onClick={handleShareTelegram}
              className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-sky-500 hover:text-sky-600 cursor-pointer"
              title={isEnglish ? 'Share via Telegram' : 'مشاركة عبر تيليجرام'}
            >
              <Send className="h-4 w-4" />
            </button>
            <button
              onClick={handleShareX}
              className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:border-foreground cursor-pointer"
              title={isEnglish ? 'Share on X' : 'مشاركة عبر منصة X'}
            >
              <span className="font-mono text-xs font-black">𝕏</span>
            </button>
            <button
              onClick={handleCopyLink}
              className={cn(
                'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold transition-colors cursor-pointer',
                copied
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                  : 'border-border bg-card hover:bg-muted text-foreground',
              )}
              title={isEnglish ? 'Copy link to article' : 'نسخ رابط المقال'}
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>
                {copied
                  ? isEnglish
                    ? 'Copied!'
                    : 'تم النسخ!'
                  : isEnglish
                    ? 'Copy Link'
                    : 'نسخ الرابط'}
              </span>
            </button>
          </div>
        </div>

        {/* Bookmark */}
        <div className="relative flex items-center">
          <button
            onClick={handleBookmarkToggle}
            className={cn(
              'flex items-center gap-1.5 rounded-xl border p-2 font-semibold transition-all cursor-pointer',
              isBookmarked
                ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400 shadow-xs'
                : 'border-border bg-card hover:bg-muted text-foreground',
            )}
            title={
              isEnglish
                ? isBookmarked
                  ? 'Saved to bookmarks (click to remove)'
                  : 'Bookmark for later reading'
                : isBookmarked
                  ? 'تم الحفظ في المفضلة (اضغط للإزالة)'
                  : 'حفظ في المفضلة للقراءة لاحقاً'
            }
          >
            <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current text-amber-500')} />
          </button>

          {bookmarkFeedback && (
            <span
              className={cn(
                'absolute -top-8 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-[10px] font-bold text-background shadow-md animate-fadeIn z-20',
                isEnglish ? 'left-0' : 'right-0',
              )}
            >
              {bookmarkFeedback}
            </span>
          )}
        </div>

        {/* Print */}
        <button
          onClick={() => window.print()}
          className="rounded-xl border border-border bg-card p-2 text-foreground transition-colors hover:bg-muted cursor-pointer hidden sm:flex"
          title={isEnglish ? 'Print article' : 'طباعة المقال'}
        >
          <Printer className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

