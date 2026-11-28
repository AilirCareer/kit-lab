'use client'

import React, { useEffect } from 'react'
import { siteConfig } from '@/config/site.config'
import { BrandEmblem } from '@/components/ErrorViews/BrandEmblem'
import { ErrorDiagnostic } from '@/components/ErrorViews/ErrorDiagnostic'
import { QuickLinks } from '@/components/ErrorViews/QuickLinks'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Frontend Error Boundary (error.tsx)
 * Catches runtime exceptions in frontend pages while preserving the Header and Footer.
 *
 * Impeccable guidelines:
 * - Dignified, respectful tone fitting a scholarly Islamic institution
 * - Actionable recovery: Reset/Retry, Home, and Back navigation
 * - Discreet technical diagnostics for administrators with one-click copy
 * - Alternative navigation pathways
 */
export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log unexpected frontend errors to console or monitoring service
    console.error('Unhandled frontend application error:', error)
  }, [error])

  return (
    <main
      className="relative min-h-[calc(100vh-28rem)] flex items-center justify-center py-12 sm:py-16 md:py-24 overflow-hidden selection:bg-[#6a0000] selection:text-white"
      dir="rtl"
      role="alert"
      aria-live="assertive"
    >
      {/* Subtle brand ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-40 dark:opacity-20"
      >
        <div className="h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle_at_center,rgba(106,0,0,0.18)_0%,rgba(197,155,39,0.06)_40%,transparent_70%)] blur-2xl" />
      </div>

      <div className="container relative z-10 mx-auto px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          {/* Authentic Architectural Insignia */}
          <div className="mb-6 flex justify-center">
            <BrandEmblem variant="server-error" />
          </div>

          {/* Stately Error Heading & Reassurance */}
          <div className="space-y-3 mb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-amber-600/20 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs sm:text-sm font-bold tracking-wide">
              <span>تنبيه في المعالجة</span>
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600 dark:bg-amber-400" />
              <span>خلل مؤقت</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight leading-tight">
              عذراً، حدث خطأ غير متوقع
            </h1>

            <p className="max-w-xl mx-auto text-base sm:text-lg text-muted-foreground leading-relaxed font-sans">
              نعتذر عن هذا الخلل المؤقت أثناء معالجة الصفحة. لقد تم تسجيل هذا الحدث
              للمتابعة التقنية. يمكنك إعادة المحاولة الآن أو الانتقال إلى أحد الأقسام الرئيسية.
            </p>
          </div>

          {/* Action CTAs & Diagnostic Drawer */}
          <div className="mb-12">
            <ErrorDiagnostic error={error} reset={reset} />
          </div>

          {/* Suggested Alternative Destinations */}
          <div className="pt-8 border-t border-border/80">
            <QuickLinks title="أو تابع تصفح الموقع عبر هذه الأبواب" />
          </div>

          {/* Institutional Note */}
          <p className="mt-12 text-xs text-muted-foreground/60">
            {`${siteConfig.identity.name} — ${siteConfig.identity.tagline}`}
          </p>
        </div>
      </div>
    </main>
  )
}
