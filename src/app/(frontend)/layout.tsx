import type { Metadata } from 'next'
import { Amiri, Noto_Sans_Arabic } from 'next/font/google'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import { draftMode } from 'next/headers'
import React from 'react'

import { AdminBar } from '@/components/AdminBar'
import { ScrollToTop } from '@/components/ScrollToTop'
import { siteConfig } from '@/config/site.config'
import { mergeOpenGraph } from '@/core/seo/mergeOpenGraph'
import { getServerSideURL } from '@/core/utilities/getURL'
import { cn } from '@/core/utilities/ui'
import { Footer } from '@/globals/Footer/Component'
import { Header } from '@/globals/Header/Component'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'

import './globals.css'

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-noto-arabic',
  preload: false,
})

const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  preload: false,
})

export const dynamic = 'force-dynamic'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()
  const supportsArabic = siteConfig.locale.supportedLanguages.includes('ar')
  const arabicEditorial = siteConfig.features.modules.arabicEditorial

  return (
    <html
      className={cn(
        GeistSans.variable,
        GeistMono.variable,
        supportsArabic && notoSansArabic.variable,
        arabicEditorial && amiri.variable,
      )}
      dir={siteConfig.locale.direction}
      lang={siteConfig.locale.defaultLanguage}
      suppressHydrationWarning
    >
      <head>
        <InitTheme />
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <link href="/apple-touch-icon.png" rel="apple-touch-icon" sizes="180x180" />
      </head>
      <body>
        <Providers>
          <AdminBar
            adminBarProps={{
              preview: isEnabled,
            }}
          />

          <Header />
          {children}
          <Footer />

          <ScrollToTop />
        </Providers>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  title: {
    default: siteConfig.identity.name,
    template: `%s | ${siteConfig.identity.name}`,
  },
  description: siteConfig.identity.defaultDescription,
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: siteConfig.identity.shortName,
    statusBarStyle: 'black-translucent',
  },
}

export const viewport = {
  themeColor: siteConfig.branding.themeColor,
}
