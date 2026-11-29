import React from 'react'
import { BookOpen, FileText, Folder } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

export interface CategoryFallbackCoverProps {
  category?: string | { title?: string | null; slug?: string | null } | null
  title?: string | null
  relationTo?: 'posts' | 'books' | string | null
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

function hashString(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'S'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase()
}

export const CategoryFallbackCover: React.FC<CategoryFallbackCoverProps> = ({
  category,
  title,
  relationTo,
  className = '',
  size = 'md',
}) => {
  const categoryLabel =
    typeof category === 'object' && category
      ? category.title || category.slug || ''
      : typeof category === 'string'
        ? category
        : ''

  const slugKey =
    typeof category === 'object' && category
      ? category.slug || category.title || ''
      : typeof category === 'string'
        ? category
        : title || relationTo || 'default'

  const hue = hashString(slugKey) % 360
  const displayLabel =
    categoryLabel ||
    (relationTo === 'books'
      ? tLabel('Book', 'كتاب')
      : tLabel(siteConfig.identity.shortName, siteConfig.identity.shortName))
  const initials = getInitials(displayLabel)
  const Icon = relationTo === 'books' ? BookOpen : categoryLabel ? Folder : FileText

  return (
    <div
      className={cn(
        'relative flex h-full w-full select-none flex-col justify-between overflow-hidden bg-muted p-4 text-foreground sm:p-5',
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, color-mix(in oklch, var(--foreground) 10%, transparent) 1px, transparent 0)`,
        backgroundSize: '18px 18px',
      }}
    >
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/90 px-2.5 py-0.5 text-[11px] font-medium text-foreground"
          style={{
            borderInlineStartWidth: '3px',
            borderInlineStartColor: `oklch(55% 0.08 ${hue})`,
          }}
        >
          <Icon className="h-3 w-3 text-muted-foreground" />
          <span className="truncate max-w-[140px]">{displayLabel}</span>
        </span>
      </div>

      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-2 text-center">
        <div
          className={cn(
            'flex items-center justify-center rounded-xl border border-border bg-background font-mono font-semibold tracking-tight text-foreground shadow-xs',
            size === 'sm' ? 'h-10 w-10 text-xs' : size === 'lg' ? 'h-16 w-16 text-lg' : 'h-12 w-12 text-sm',
          )}
        >
          {initials}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-border/60 pt-2">
        <span className="max-w-[85%] truncate text-[11px] text-muted-foreground">
          {title || siteConfig.identity.name}
        </span>
      </div>
    </div>
  )
}
