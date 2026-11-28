import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'

export const metadata: Metadata = {
  title: '404 — Page Not Found',
  description: siteConfig.identity.defaultDescription,
  robots: {
    index: false,
    follow: true,
  },
}

export default function NotFound() {
  return (
    <main
      className="min-h-[calc(100vh-20rem)] flex items-center justify-center py-16 px-4"
      dir={siteConfig.locale.direction}
    >
      <div className="mx-auto max-w-xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-bold">
          <span>HTTP</span>
          <span className="font-mono">404</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
          {tLabel('Page not found', 'الصفحة غير موجودة')}
        </h1>

        <p className="text-muted-foreground">
          {tLabel(
            'The page you requested could not be found or has been moved.',
            'عذراً، الصفحة المطلوبة غير موجودة أو تم نقلها.',
          )}
        </p>

        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {tLabel('Back to Home', 'الصفحة الرئيسية')}
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
          >
            {tLabel('Search', 'بحث')}
          </Link>
        </div>
      </div>
    </main>
  )
}
