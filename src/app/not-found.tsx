import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteConfig } from '@/config/site.config'

export const metadata: Metadata = {
  title: `404 | ${siteConfig.identity.shortName}`,
  description: siteConfig.identity.defaultDescription,
  robots: {
    index: false,
    follow: true,
  },
}

export default function RootNotFound() {
  const isRtl = siteConfig.locale.direction === 'rtl'

  return (
    <html lang={siteConfig.locale.defaultLanguage} dir={siteConfig.locale.direction}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content={siteConfig.branding.themeColor} />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
          padding: '24px',
        }}
      >
        <main>
          <h1>404</h1>
          <p>{isRtl ? 'الصفحة المطلوبة غير موجودة.' : 'The requested page could not be found.'}</p>
          <Link href="/">{isRtl ? 'العودة للرئيسية' : 'Return home'}</Link>
        </main>
      </body>
    </html>
  )
}
