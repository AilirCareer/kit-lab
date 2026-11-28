'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { RotateCcw, Home, ArrowRight, Copy, Check, Terminal, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/core/utilities/ui'

interface ErrorDiagnosticProps {
  error?: (Error & { digest?: string }) | null
  reset?: () => void
  showHomeButton?: boolean
  showBackButton?: boolean
  className?: string
}

/**
 * ErrorDiagnostic provides dignified error recovery actions and an accessible
 * technical diagnostic accordion for administrators and support teams.
 *
 * Impeccable guidelines:
 * - Actionable recovery first: Retry and Return Home
 * - Technical details tucked cleanly inside a collapsible accordion so general visitors aren't overwhelmed
 * - One-click clipboard copy of the correlation digest ID
 * - Full RTL support with logical properties
 */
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
      `معرّف الخطأ (Digest): ${error?.digest || 'غير متوفر'}`,
      `وقت الحدوث: ${new Date().toLocaleString('ar-BH')}`,
      `الرسالة: ${error?.message || 'خطأ عام في النظام'}`,
      `المسار: ${typeof window !== 'undefined' ? window.location.href : ''}`,
    ].join('\n')

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(errorDetails)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }
    } catch {
      // Fallback if clipboard fails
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
    <div className={cn('w-full max-w-xl mx-auto space-y-6', className)} dir="rtl">
      {/* Primary Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {reset && (
          <Button
            onClick={reset}
            size="lg"
            className="h-11 px-6 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 shadow-sm transition-all duration-200 hover:-translate-y-0.5"
          >
            <RotateCcw className="h-4 w-4 ms-2" />
            إعادة المحاولة
          </Button>
        )}

        {showHomeButton && (
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-11 px-6 rounded-xl border-border bg-card/80 hover:bg-accent text-foreground font-semibold transition-all duration-200"
          >
            <Link href="/">
              <Home className="h-4 w-4 ms-2 text-primary" />
              الصفحة الرئيسية
            </Link>
          </Button>
        )}

        {showBackButton && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={handleBack}
            className="h-11 px-4 rounded-xl text-muted-foreground hover:text-foreground font-medium transition-colors"
          >
            <ArrowRight className="h-4 w-4 ms-1.5" />
            الصفحة السابقة
          </Button>
        )}
      </div>

      {/* Technical Diagnostics Accordion */}
      {(error?.digest || isDev) && (
        <div className="mt-8 pt-6 border-t border-border/70">
          <details className="group rounded-xl border border-border/70 bg-card/40 p-3.5 text-start transition-all">
            <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md p-1">
              <span className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5 text-primary" />
                تفاصيل تشخيصية للمشرفين الفنيين
              </span>
              <span className="text-[11px] text-muted-foreground/80 group-open:rotate-180 transition-transform duration-200">
                ▼
              </span>
            </summary>

            <div className="mt-3.5 pt-3 border-t border-border/50 text-xs space-y-2.5 font-mono text-muted-foreground">
              {error?.digest && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-background/80 border border-border/60">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-sans text-[11px] text-foreground font-bold shrink-0">
                      رمز المعرّف (Digest):
                    </span>
                    <code className="text-primary font-bold text-xs select-all">
                      {error.digest}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-muted hover:bg-muted/80 text-[11px] font-sans text-foreground transition-colors shrink-0"
                    title="نسخ رمز المعرّف"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {isDev && error?.message && (
                <div className="p-2.5 rounded-lg bg-background/80 border border-border/60 text-destructive dark:text-red-400 font-mono text-[11px] whitespace-pre-wrap break-all">
                  {error.message}
                </div>
              )}

              <p className="font-sans text-[11px] text-muted-foreground/75 leading-relaxed pt-1">
                تساعد هذه الرموز المرجعية فريق الدعم والمشرفين على تتبع سبب الخلل ومطابقته في سجلات الخادم.
              </p>
            </div>
          </details>
        </div>
      )}
    </div>
  )
}
