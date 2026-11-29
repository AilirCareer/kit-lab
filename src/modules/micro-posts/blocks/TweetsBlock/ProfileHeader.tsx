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
        'relative overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-colors',
        compact ? 'mb-3' : 'mb-3.5',
      )}
    >
      <div
        className={cn(
          'relative w-full overflow-hidden border-b border-border bg-muted',
          compact ? 'h-14 sm:h-16' : 'h-16 sm:h-20',
        )}
      />

      <div className="relative px-3 pb-3 pt-0 sm:px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="z-10 -mt-6 flex min-w-0 items-start gap-2.5 sm:-mt-7">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground ring-4 ring-card sm:h-14 sm:w-14">
              {siteConfig.identity.shortName.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 pt-6 sm:pt-7">
              <div className="flex flex-wrap items-center gap-1">
                <h3 className="text-sm font-bold leading-tight tracking-tight text-foreground sm:text-base">
                  {siteConfig.identity.name}
                </h3>
                <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
              </div>

              <div className="mt-0.5 flex items-center gap-1.5 font-sans text-xs text-muted-foreground">
                <span className="font-mono text-xs opacity-90" dir="ltr">
                  {handle}
                </span>
                <span className="opacity-40">·</span>
                <span className="text-[11px] font-medium text-primary">
                  {tLabel('Official Feed', 'الحساب الرسمي')}
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0 pt-2">
            <a
              href={`https://${siteConfig.identity.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{tLabel('Follow', 'متابعة')}</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>

        {!compact && (
          <p className="mt-2.5 border-t border-border pt-2 text-xs leading-relaxed text-muted-foreground">
            {siteConfig.identity.defaultDescription}
          </p>
        )}
      </div>
    </div>
  )
}
