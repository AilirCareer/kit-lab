import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { BrandEmblem } from '@/components/ErrorViews/BrandEmblem'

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
    <main className="flex min-h-[calc(100vh-20rem)] items-center justify-center px-4 py-16">
      <div className="mx-auto max-w-lg space-y-6 text-center">
        <BrandEmblem variant="not-found" />

        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          <span>HTTP</span>
          <span className="font-mono text-foreground">404</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {tLabel('Page not found', 'الصفحة غير موجودة')}
        </h1>

        <p className="text-muted-foreground">
          {tLabel(
            'The page you requested could not be found or has been moved.',
            'عذراً، الصفحة المطلوبة غير موجودة أو تم نقلها.',
          )}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {tLabel('Back to Home', 'الصفحة الرئيسية')}
          </Link>
          <Link
            href="/search"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {tLabel('Search', 'بحث')}
          </Link>
        </div>
      </div>
    </main>
  )
}
