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
    console.error('Failed to load header global in Footer; using default social links.', error)
  }

  const configuredSocial = (headerData?.socialLinks || []).filter(
    (item): item is NonNullable<HeaderType['socialLinks']>[number] & { url: string } =>
      Boolean(item && item.url),
  )
  const socialLinks = configuredSocial.length > 0 ? configuredSocial : defaultSocialLinks
  const currentYear = new Date().getFullYear()

  return (
    <footer
      className="mt-auto relative overflow-hidden border-t border-white/10 bg-[#0c0e12] text-white selection:bg-primary selection:text-primary-foreground"
      dir={siteConfig.locale.direction}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(59,130,246,0.14),transparent)]" />

      <div className="relative container mx-auto px-4 py-12 sm:py-14">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/"
            className="group inline-block mb-6 transition-transform duration-300 hover:scale-[1.02] focus-visible:outline-none"
            aria-label={siteConfig.identity.name}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={siteConfig.branding.logoDarkUrl}
              alt={siteConfig.identity.name}
              className="h-10 w-auto max-w-[260px] object-contain drop-shadow-md sm:h-12 sm:max-w-[300px]"
            />
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
            {socialLinks.map((social, idx) => {
              const Icon = socialIconComponents[social.platform]
              if (!Icon) return null
              const label = socialPlatformLabels[social.platform] || social.platform
              const hoverStyle =
                socialFooterHoverStyles[social.platform] ||
                'hover:bg-primary hover:text-primary-foreground hover:border-primary/50'

              return (
                <a
                  key={`${social.platform}-${idx}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/70 shadow-2xs backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${hoverStyle}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </a>
              )
            })}
          </div>

          <div className="w-full max-w-xs border-t border-white/10 mb-6" />

          <p className="text-xs text-white/40 font-medium tracking-wide">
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
