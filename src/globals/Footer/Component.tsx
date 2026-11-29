import Link from 'next/link'
import React from 'react'

import {
  defaultSocialLinks,
  socialFooterHoverStyles,
  socialIconComponents,
  socialPlatformLabels,
} from '@/components/SocialIcons'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { getCachedGlobal } from '@/core/utilities/getGlobals'
import type { Header as HeaderType } from '@/payload-types'

export async function Footer() {
  let headerData: HeaderType | null = null
  try {
    headerData = await getCachedGlobal('header', 1)()
  } catch (error) {
    console.error('Failed to load header global in Footer:', error)
  }

  const configuredSocial = (headerData?.socialLinks || []).filter(
    (item): item is NonNullable<HeaderType['socialLinks']>[number] & { url: string } =>
      Boolean(item && item.url),
  )
  const socialLinks = configuredSocial.length > 0 ? configuredSocial : defaultSocialLinks
  const currentYear = new Date().getFullYear()

  return (
    <footer className="mt-auto border-t border-border bg-card text-card-foreground">
      <div className="container mx-auto px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-start">
            <Link
              href="/"
              className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={siteConfig.identity.name}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.branding.logoLightUrl}
                alt={siteConfig.identity.name}
                className="block h-8 w-auto max-w-[180px] object-contain dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteConfig.branding.logoDarkUrl}
                alt={siteConfig.identity.name}
                className="hidden h-8 w-auto max-w-[180px] object-contain dark:block"
              />
            </Link>
            {siteConfig.identity.tagline && (
              <p className="text-sm text-muted-foreground">{siteConfig.identity.tagline}</p>
            )}
          </div>

          {socialLinks.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {socialLinks.map((social, idx) => {
                const Icon = socialIconComponents[social.platform]
                if (!Icon) return null
                const label = socialPlatformLabels[social.platform] || social.platform
                const hoverStyle =
                  socialFooterHoverStyles[social.platform] ||
                  'hover:bg-accent hover:text-foreground'

                return (
                  <a
                    key={`${social.platform}-${idx}`}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className={`flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${hoverStyle}`}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
          )}
        </div>

        <div className="mt-8 border-t border-border pt-6 text-center sm:text-start">
          <p className="text-xs text-muted-foreground">
            {tLabel(
              `© ${currentYear} ${siteConfig.identity.name}. All rights reserved.`,
              `© ${currentYear} ${siteConfig.identity.name}. جميع الحقوق محفوظة.`,
            )}
          </p>
        </div>
      </div>
    </footer>
  )
}
