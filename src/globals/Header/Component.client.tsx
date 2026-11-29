'use client'

import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import { useTheme } from '@/providers/Theme'
import { useSearch } from '@/components/Search/SearchProvider'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { Suspense, useEffect, useId, useRef, useState } from 'react'
import { Moon, Sun, Search, Menu, X, Calendar } from 'lucide-react'

import type { Header, Media } from '@/payload-types'
import type { NavItem } from './navTree'
import { HeaderNav } from './Nav'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import { cn } from '@/core/utilities/ui'

import {
  socialIconComponents,
  socialHoverStyles,
  socialPlatformLabels,
  defaultSocialLinks,
} from '@/components/SocialIcons'

interface HeaderClientProps {
  data: Header
  navItems: NavItem[]
}

export const HeaderClient: React.FC<HeaderClientProps> = ({ data, navItems }) => {
  const [theme, setTheme] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const { headerTheme, setHeaderTheme } = useHeaderTheme()
  const { theme: siteTheme, setTheme: setSiteTheme } = useTheme()
  const { open: openSearch } = useSearch()
  const pathname = usePathname()
  const menuId = useId()
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [currentDate, setCurrentDate] = useState<string>('')

  const logoTitle = data.logoTitle || siteConfig.identity.name
  const showTopBar = Boolean((data as unknown as { showTopBar?: boolean | null }).showTopBar)
  const showSearch = data.showSearch !== false
  const searchPlaceholder =
    (data as unknown as { searchPlaceholder?: string | null }).searchPlaceholder ||
    tLabel('Search...', 'بحث...')
  const showThemeToggle = data.showThemeToggle !== false
  const showDate = Boolean((data as unknown as { showDate?: boolean | null }).showDate)
  const stickyNav = (data as unknown as { stickyNav?: boolean | null }).stickyNav !== false

  const configuredSocial = (data.socialLinks || []).filter((item) => item.url)
  const socialLinks = configuredSocial.length > 0 ? configuredSocial : defaultSocialLinks

  const logoMedia = typeof data.logo === 'object' && data.logo ? (data.logo as Media) : null
  const customLogoUrl = logoMedia?.url
    ? getMediaUrl(logoMedia.url, logoMedia.updatedAt, mediaImagePresets.logo)
    : null
  const lightLogoSrc = customLogoUrl || siteConfig.branding.logoLightUrl
  const darkLogoSrc = customLogoUrl || siteConfig.branding.logoDarkUrl
  const logoAlt = logoMedia?.alt || logoTitle

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (!showTopBar || !showDate) return
    try {
      const now = new Date()
      const localeCode = siteConfig.locale.defaultLanguage === 'ar' ? 'ar' : 'en-US'
      const formatter = new Intl.DateTimeFormat(localeCode, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
      setCurrentDate(formatter.format(now))
    } catch {
      setCurrentDate('')
    }
  }, [showTopBar, showDate])

  useEffect(() => {
    setHeaderTheme(null)
    setMenuOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (headerTheme && headerTheme !== theme) setTheme(headerTheme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headerTheme])

  useEffect(() => {
    if (!menuOpen) return

    closeButtonRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        return
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  const toggleTheme = () => {
    const current = siteTheme || theme || 'light'
    setSiteTheme(current === 'dark' ? 'light' : 'dark')
  }

  return (
    <header
      className={cn(
        'z-40 w-full border-b border-header-border bg-header-bg text-header-text',
        stickyNav ? 'sticky top-0' : 'relative',
      )}
      {...(theme ? { 'data-theme': theme } : {})}
    >
      {showTopBar && (socialLinks.length > 0 || (showDate && currentDate)) && (
        <div className="hidden border-b border-border bg-muted/40 px-4 py-1.5 text-xs text-muted-foreground sm:block md:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {showDate && currentDate && (
                <div className="flex select-none items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{currentDate}</span>
                </div>
              )}
            </div>
            {socialLinks.length > 0 && (
              <div className="flex items-center gap-1">
                {socialLinks.map((item, idx) => {
                  const Icon = socialIconComponents[item.platform]
                  if (!Icon) return null
                  const label = socialPlatformLabels[item.platform] || item.platform
                  const hoverStyle = socialHoverStyles[item.platform] || 'hover:text-foreground'
                  return (
                    <a
                      key={item.id || `${item.platform}-${idx}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'grid h-7 w-7 place-items-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        hoverStyle,
                      )}
                      aria-label={label}
                      title={label}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </a>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-6 lg:gap-8">
          <Link
            href="/"
            className="flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={logoTitle}
          >
            <span className="sr-only">{logoTitle}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightLogoSrc}
              alt={logoAlt}
              className="block h-8 w-auto max-w-[160px] object-contain dark:hidden sm:h-9 sm:max-w-[180px]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={darkLogoSrc}
              alt={logoAlt}
              className="hidden h-8 w-auto max-w-[160px] object-contain dark:block sm:h-9 sm:max-w-[180px]"
            />
          </Link>

          <div className="hidden h-16 items-center lg:flex">
            <Suspense fallback={<div className="h-9" />}>
              <HeaderNav items={navItems} variant="desktop" />
            </Suspense>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {showSearch && (
            <>
              <button
                type="button"
                onClick={openSearch}
                className="hidden min-h-[44px] items-center gap-2 rounded-md border border-border bg-header-input-bg px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex md:w-52 lg:w-60"
                aria-label={tLabel('Open search', 'فتح نافذة البحث')}
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="flex-1 truncate text-start text-xs">{searchPlaceholder}</span>
                <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline-block">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={openSearch}
                className="grid h-11 w-11 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
                aria-label={tLabel('Search', 'بحث')}
              >
                <Search className="h-5 w-5" />
              </button>
            </>
          )}

          {showThemeToggle && (
            <button
              type="button"
              onClick={toggleTheme}
              className="grid h-11 w-11 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={
                !mounted
                  ? tLabel('Toggle theme', 'تبديل المظهر')
                  : siteTheme === 'light'
                    ? tLabel('Switch to dark theme', 'تفعيل الوضع الداكن')
                    : tLabel('Switch to light theme', 'تفعيل الوضع الفاتح')
              }
              title={
                !mounted
                  ? tLabel('Toggle theme', 'تبديل المظهر')
                  : siteTheme === 'light'
                    ? tLabel('Dark mode', 'الوضع الداكن')
                    : tLabel('Light mode', 'الوضع الفاتح')
              }
            >
              {!mounted ? (
                <span className="h-5 w-5" />
              ) : siteTheme === 'light' ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
          )}

          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-md text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={
              menuOpen
                ? tLabel('Close navigation menu', 'إغلاق القائمة')
                : tLabel('Open navigation menu', 'فتح القائمة')
            }
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id={menuId}
          role="dialog"
          aria-modal="true"
          aria-label={tLabel('Navigation menu', 'قائمة التنقل')}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label={tLabel('Close navigation menu', 'إغلاق القائمة')}
            onClick={() => setMenuOpen(false)}
          />
          <div
            ref={drawerRef}
            className="absolute inset-y-0 end-0 flex w-[min(86vw,360px)] flex-col overflow-y-auto border-s border-border bg-background p-5 shadow-md"
          >
            <div className="mb-4 flex items-center justify-between border-b border-border pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightLogoSrc}
                alt={logoAlt}
                className="block h-8 w-auto max-w-[160px] object-contain dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={darkLogoSrc}
                alt={logoAlt}
                className="hidden h-8 w-auto max-w-[160px] object-contain dark:block"
              />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={tLabel('Close navigation menu', 'إغلاق القائمة')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {showSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    openSearch()
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-md border border-border bg-muted/50 px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={tLabel('Open search', 'فتح نافذة البحث')}
                >
                  <span className="flex items-center gap-2">
                    <Search className="h-4 w-4 shrink-0" />
                    <span>{searchPlaceholder}</span>
                  </span>
                  <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">
                    ⌘K
                  </kbd>
                </button>
              )}

              <Suspense fallback={null}>
                <HeaderNav items={navItems} variant="mobile" onNavigate={() => setMenuOpen(false)} />
              </Suspense>
            </div>

            {socialLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4 text-muted-foreground">
                {socialLinks.map((item, idx) => {
                  const Icon = socialIconComponents[item.platform]
                  if (!Icon) return null
                  const label = socialPlatformLabels[item.platform] || item.platform
                  const hoverStyle = socialHoverStyles[item.platform] || 'hover:text-foreground'
                  return (
                    <a
                      key={`mobile-${item.id || item.platform}-${idx}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'grid h-11 w-11 place-items-center rounded-md border border-border bg-muted/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        hoverStyle,
                      )}
                      aria-label={label}
                      title={label}
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
