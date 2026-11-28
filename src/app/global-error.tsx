'use client'

import React, { useEffect } from 'react'
import { siteConfig } from '@/config/site.config'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('Fatal root application layout error:', error)
  }, [error])

  const isRtl = siteConfig.locale.direction === 'rtl'

  return (
    <html lang={siteConfig.locale.defaultLanguage} dir={siteConfig.locale.direction}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content={siteConfig.branding.themeColor} />
        <title>{`Error | ${siteConfig.identity.shortName}`}</title>
        <style
          dangerouslySetInnerHTML={{
            __html: `
              :root {
                --primary: ${siteConfig.branding.primaryColor};
                --bg: #f8fafc;
                --text: #0f172a;
                --text-muted: #64748b;
              }
              body {
                margin: 0; min-height: 100vh; display: flex; flex-direction: column;
                align-items: center; justify-content: center; padding: 24px;
                background: var(--bg); color: var(--text);
                font-family: system-ui, -apple-system, sans-serif; text-align: center;
              }
              .btn {
                display: inline-block; padding: 10px 20px; border-radius: 8px;
                background: var(--primary); color: #fff; text-decoration: none; border: 0;
                font-weight: 600; cursor: pointer; margin: 4px;
              }
            `,
          }}
        />
      </head>
      <body>
        <main>
          <h1>{isRtl ? 'حدث خطأ غير متوقع في النظام' : 'Something went wrong'}</h1>
          <p>
            {isRtl
              ? 'نعتذر عن هذا الخلل المؤقت. يرجى المحاولة مرة أخرى.'
              : 'An unexpected error occurred. Please try reloading the page.'}
          </p>
          <div>
            <button type="button" onClick={() => reset()} className="btn">
              {isRtl ? 'إعادة المحاولة' : 'Try again'}
            </button>
            {/* Hard navigation intentionally resets app state outside the crashed root layout */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="btn">
              {isRtl ? 'الصفحة الرئيسية' : 'Home'}
            </a>
          </div>
          {error?.digest && (
            <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>Ref: {error.digest}</p>
          )}
        </main>
      </body>
    </html>
  )
}
