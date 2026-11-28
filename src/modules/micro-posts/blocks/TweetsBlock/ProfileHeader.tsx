'use client'

import React from 'react'
import { BadgeCheck, ExternalLink } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface ProfileHeaderProps {
  totalTweets?: number
  compact?: boolean
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ compact = false }) => {
  const handle = `@${siteConfig.identity.shortName.toLowerCase()}`

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-all',
        compact ? 'mb-3' : 'mb-3.5',
      )}
      dir={siteConfig.locale.direction}
    >
      <div
        className={cn(
          'relative w-full bg-gradient-to-r from-primary/90 to-primary/60 overflow-hidden',
          compact ? 'h-14 sm:h-16' : 'h-16 sm:h-20',
        )}
      />

      <div className="relative px-3 sm:px-4 pb-3 pt-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 -mt-6 sm:-mt-7 z-10 min-w-0">
            <div className="relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full ring-3 ring-card bg-primary text-primary-foreground font-bold shadow-md">
              {siteConfig.identity.shortName.charAt(0).toUpperCase()}
            </div>

            <div className="pt-6 sm:pt-7 min-w-0">
              <div className="flex items-center gap-1 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-foreground tracking-tight leading-tight">
                  {siteConfig.identity.name}
                </h3>
                <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-sans mt-0.5">
                <span className="font-mono text-xs opacity-90" dir="ltr">
                  {handle}
                </span>
                <span className="opacity-40">·</span>
                <span className="text-[11px] text-primary font-medium">
                  {tLabel('Official Feed', 'الحساب الرسمي')}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 shrink-0">
            <a
              href={`https://${siteConfig.identity.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground shadow-sm transition-all hover:opacity-90"
            >
              <span>{tLabel('Follow', 'متابعة')}</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>

        {!compact && (
          <p className="text-xs text-muted-foreground leading-relaxed mt-2.5 pt-2 border-t border-border/50">
            {siteConfig.identity.defaultDescription}
          </p>
        )}
      </div>
    </div>
  )
}
