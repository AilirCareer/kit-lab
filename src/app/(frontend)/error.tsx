'use client'

import React, { useEffect } from 'react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { BrandEmblem } from '@/components/ErrorViews/BrandEmblem'
import { ErrorDiagnostic } from '@/components/ErrorViews/ErrorDiagnostic'
import { QuickLinks } from '@/components/ErrorViews/QuickLinks'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('Unhandled frontend application error:', error)
  }, [error])

  return (
    <main
      className="flex min-h-[calc(100vh-20rem)] items-center justify-center py-12 sm:py-16 md:py-24"
      role="alert"
      aria-live="assertive"
    >
      <div className="container mx-auto px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-6 flex justify-center">
            <BrandEmblem variant="server-error" />
          </div>

          <div className="mb-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <span>{tLabel('Something went wrong', 'تنبيه في المعالجة')}</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {tLabel('Unexpected error', 'عذراً، حدث خطأ غير متوقع')}
            </h1>

            <p className="mx-auto max-w-lg text-base text-muted-foreground leading-relaxed">
              {tLabel(
                'An unexpected error occurred while rendering this page. You can try again or navigate to one of the sections below.',
                'نعتذر عن هذا الخلل المؤقت أثناء معالجة الصفحة. يمكنك إعادة المحاولة الآن أو الانتقال إلى أحد الأقسام الرئيسية.',
              )}
            </p>
          </div>

          <div className="mb-12">
            <ErrorDiagnostic error={error} reset={reset} />
          </div>

          <div className="border-t border-border pt-8">
            <QuickLinks title={tLabel('Suggested pages', 'أقسام مقترحة')} />
          </div>

          <p className="mt-10 text-xs text-muted-foreground">
            {`${siteConfig.identity.name} — ${siteConfig.identity.tagline}`}
          </p>
        </div>
      </div>
    </main>
  )
}
