'use client'

import React, { useEffect } from 'react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { usePwaInstall } from '@/core/admin/PwaInstall/usePwaInstall'
import './index.scss'

const ensureHead = (selector: string, create: () => HTMLElement) => {
  const existing = document.head.querySelector(selector)
  if (existing) return existing
  const node = create()
  document.head.appendChild(node)
  return node
}

export const AdminPwa: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { canInstall, iosHint, updateReady, install, dismiss, update } = usePwaInstall(
    'pwa-admin-install-dismissed',
  )

  useEffect(() => {
    const manifest = ensureHead('link[rel="manifest"]', () => {
      const link = document.createElement('link')
      link.rel = 'manifest'
      return link
    })
    manifest.setAttribute('href', '/admin.webmanifest')

    const capable = ensureHead('meta[name="apple-mobile-web-app-capable"]', () => {
      const meta = document.createElement('meta')
      meta.name = 'apple-mobile-web-app-capable'
      return meta
    })
    capable.setAttribute('content', 'yes')

    const title = ensureHead('meta[name="apple-mobile-web-app-title"]', () => {
      const meta = document.createElement('meta')
      meta.name = 'apple-mobile-web-app-title'
      return meta
    })
    title.setAttribute('content', siteConfig.identity.shortName)

    const status = ensureHead('meta[name="apple-mobile-web-app-status-bar-style"]', () => {
      const meta = document.createElement('meta')
      meta.name = 'apple-mobile-web-app-status-bar-style'
      return meta
    })
    status.setAttribute('content', 'black-translucent')

    const theme = ensureHead('meta[name="theme-color"]', () => {
      const meta = document.createElement('meta')
      meta.name = 'theme-color'
      return meta
    })
    theme.setAttribute('content', siteConfig.branding.themeColor)

    ensureHead('link[rel="apple-touch-icon"]', () => {
      const link = document.createElement('link')
      link.rel = 'apple-touch-icon'
      link.href = '/apple-touch-icon.png'
      return link
    })
  }, [])

  const showCard = updateReady || canInstall || iosHint

  return (
    <>
      {children}
      {showCard ? (
        <aside className="admin-pwa" aria-label={tLabel('Install Admin App', 'تثبيت لوحة التحكم')}>
          {updateReady ? (
            <div className="admin-pwa__row">
              <p className="admin-pwa__title">
                {tLabel('An admin update is available', 'يتوفر تحديث للوحة التحكم')}
              </p>
              <button type="button" className="admin-pwa__update" onClick={update}>
                {tLabel('Update', 'تحديث')}
              </button>
            </div>
          ) : (
            <>
              <div className="admin-pwa__row">
                <div>
                  <p className="admin-pwa__title">
                    {tLabel('Install Admin on your device', 'ثبّت لوحة التحكم على هاتفك')}
                  </p>
                  <p className="admin-pwa__text">
                    {iosHint
                      ? tLabel(
                          'On iOS Safari: tap Share then "Add to Home Screen".',
                          'على آيفون: من سفاري اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».',
                        )
                      : tLabel(
                          'Launch directly from your home screen as a standalone app.',
                          'تُفتح من الشاشة الرئيسية كتطبيق مستقل للمشرفين.',
                        )}
                  </p>
                </div>
                <button
                  type="button"
                  className="admin-pwa__close"
                  onClick={dismiss}
                  aria-label={tLabel('Close', 'إغلاق')}
                >
                  ×
                </button>
              </div>
              <div className="admin-pwa__actions">
                {canInstall ? (
                  <button type="button" className="admin-pwa__install" onClick={install}>
                    {tLabel('Install', 'تثبيت اللوحة')}
                  </button>
                ) : null}
                <button type="button" className="admin-pwa__dismiss" onClick={dismiss}>
                  {tLabel('Later', 'لاحقاً')}
                </button>
              </div>
            </>
          )}
        </aside>
      ) : null}
    </>
  )
}

export default AdminPwa
