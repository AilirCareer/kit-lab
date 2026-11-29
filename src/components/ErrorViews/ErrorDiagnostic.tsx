'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { RotateCcw, Home, ArrowLeft, Copy, Check, Terminal, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface ErrorDiagnosticProps {
  error?: (Error & { digest?: string }) | null
  reset?: () => void
  showHomeButton?: boolean
  showBackButton?: boolean
  className?: string
}

export const ErrorDiagnostic: React.FC<ErrorDiagnosticProps> = ({
  error,
  reset,
  showHomeButton = true,
  showBackButton = true,
  className,
}) => {
  const [copied, setCopied] = useState(false)
  const isDev = process.env.NODE_ENV !== 'production'

  const handleCopy = async () => {
    const errorDetails = [
      `Digest: ${error?.digest || 'N/A'}`,
      `Time: ${new Date().toLocaleString(siteConfig.locale.defaultLanguage)}`,
      `Message: ${error?.message || 'Unknown error'}`,
      `URL: ${typeof window !== 'undefined' ? window.location.href : ''}`,
    ].join('\n')

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(errorDetails)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back()
    } else {
      window.location.href = '/'
    }
  }

  return (
    <div className={cn('mx-auto w-full max-w-xl space-y-6', className)}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {reset && (
          <Button onClick={reset} size="lg" className="min-h-[44px] gap-2 px-5">
            <RotateCcw className="h-4 w-4" />
            {tLabel('Try again', 'إعادة المحاولة')}
          </Button>
        )}

        {showHomeButton && (
          <Button asChild variant="outline" size="lg" className="min-h-[44px] gap-2 px-5">
            <Link href="/">
              <Home className="h-4 w-4" />
              {tLabel('Home', 'الصفحة الرئيسية')}
            </Link>
          </Button>
        )}

        {showBackButton && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={handleBack}
            className="min-h-[44px] gap-1.5 px-4 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {tLabel('Go back', 'الصفحة السابقة')}
          </Button>
        )}
      </div>

      {(error?.digest || isDev) && (
        <div className="mt-8 border-t border-border pt-6">
          <details className="group rounded-lg border border-border bg-card p-3.5 text-start">
            <summary className="flex cursor-pointer select-none items-center justify-between rounded-md p-1 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5" />
                {tLabel('Diagnostic details', 'تفاصيل تشخيصية')}
              </span>
              <ChevronDown className="h-4 w-4 transition-transform duration-150 group-open:rotate-180" />
            </summary>

            <div className="mt-3 space-y-2.5 border-t border-border pt-3 font-mono text-xs text-muted-foreground">
              {error?.digest && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="shrink-0 font-sans text-[11px] font-semibold text-foreground">
                      Digest:
                    </span>
                    <code className="select-all text-xs font-semibold text-foreground">
                      {error.digest}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex min-h-[32px] shrink-0 items-center gap-1 rounded bg-muted px-2 py-1 font-sans text-[11px] text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={tLabel('Copy error digest', 'نسخ رمز المعرّف')}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-success" />
                        <span>{tLabel('Copied', 'تم النسخ')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{tLabel('Copy', 'نسخ')}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {isDev && error?.message && (
                <div className="whitespace-pre-wrap break-all rounded-md border border-border bg-background p-2.5 font-mono text-[11px] text-destructive">
                  {error.message}
                </div>
              )}
            </div>
          </details>
        </div>
      )}
    </div>
  )
}
