'use client'

import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import { useTheme } from '@/providers/Theme'
import { useSearch } from '@/components/Search/SearchProvider'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import React, { Suspense, useEffect, useId, useState } from 'react'
import {
  Moon,
  Sun,
  Search,
  Menu,
  X,
  Calendar,
} from 'lucide-react'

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
  type SocialLinkItem,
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
  const router = useRouter()
  const menuId = useId()
  const [currentDate, setCurrentDate] = useState<string>('')

  const logoTitle = data.logoTitle || siteConfig.identity.name
  const logoSubtitle = data.logoSubtitle || siteConfig.identity.tagline
  const showTopBar = (data as unknown as { showTopBar?: boolean | null }).showTopBar !== false
  const showSearch = data.showSearch !== false
  const searchPlaceholder =
    (data as unknown as { searchPlaceholder?: string | null }).searchPlaceholder ||
    tLabel('Search...', 'بحث عن ...')
  const showThemeToggle = data.showThemeToggle !== false
  const showDate = (data as unknown as { showDate?: boolean | null }).showDate !== false
  const stickyNav = (data as unknown as { stickyNav?: boolean | null }).stickyNav !== false

  const configuredSocial = (data.socialLinks || []).filter((item) => item.url)
  const socialLinks = configuredSocial.length > 0 ? configuredSocial : defaultSocialLinks

  const logoMedia = typeof data.logo === 'object' && data.logo ? (data.logo as Media) : null
  const customLogoUrl = logoMedia?.url
    ? getMediaUrl(logoMedia.url, logoMedia.updatedAt, mediaImagePresets.logo)
    : null
  const lightLogoSrc = customLogoUrl || siteConfig.branding.logoLightUrl
  const darkLogoSrc = customLogoUrl || '/logo-white.png?v=20260830'
  const logoAlt = logoMedia?.alt || logoTitle

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const now = new Date()
      const formatter = new Intl.DateTimeFormat('ar-SA', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
      setCurrentDate(formatter.format(now))
    } catch {
      setCurrentDate('اليوم')
    }
  }, [])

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

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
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
    const current = siteTheme || theme || 'dark'
    setSiteTheme(current === 'dark' ? 'light' : 'dark')
  }

  return (
    <header
      className="relative z-40 w-full bg-white text-foreground selection:bg-[#6a0000] selection:text-white dark:bg-[#0c0e12]"
      dir="rtl"
      {...(theme ? { 'data-theme': theme } : {})}
    >
      {/* ========================================================================= */}
      {/* ROW 1: TOP BAR (Social Media, Search Bar & Date - Desktop/Tablet)          */}
      {/* ========================================================================= */}
      {showTopBar && (
        <div className="hidden w-full border-b border-black/[0.06] bg-[#f7f5f3] px-4 py-2 transition-colors dark:border-white/[0.07] dark:bg-[#111318] sm:block md:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            {/* Left Side (in RTL): Search Bar + Theme Toggle + Social Icons */}
            <div className="flex min-w-0 items-center gap-1.5 md:gap-2.5">
              {/* Search Trigger Button - Modern Pill */}
              {showSearch && (
                <button
                  type="button"
                  onClick={openSearch}
                  className="group/search relative hidden items-center gap-2 md:flex h-8 w-36 md:w-44 rounded-full border border-black/[0.08] bg-white/80 px-3 text-xs text-gray-500 shadow-2xs transition-all duration-300 hover:border-[#6a0000]/40 hover:bg-white hover:text-foreground hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a0000]/20 dark:border-white/[0.09] dark:bg-white/[0.05] dark:text-gray-400 dark:hover:border-red-400/30 dark:hover:bg-white/[0.08] dark:hover:text-gray-200"
                  aria-label="فتح نافذة البحث"
                >
                  <Search className="w-3.5 h-3.5 text-gray-400 group-hover/search:text-[#6a0000] dark:group-hover/search:text-red-400 transition-colors shrink-0" />
                  <span className="truncate text-[11px] md:text-xs text-gray-400 dark:text-gray-500 group-hover/search:text-foreground">
                    {searchPlaceholder}
                  </span>
                </button>
              )}

              {/* Theme Toggle Button with Glow Effect */}
              {showThemeToggle && (
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="grid h-8 w-8 place-items-center rounded-full border border-transparent text-gray-500 transition-all duration-200 hover:border-black/[0.06] hover:bg-white hover:text-[#6a0000] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6a0000]/30 dark:text-gray-400 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.06] dark:hover:text-red-400"
                  aria-label={
                    !mounted
                      ? 'تفعيل الوضع الفاتح'
                      : siteTheme === 'light'
                      ? 'تفعيل الوضع الداكن'
                      : 'تفعيل الوضع الفاتح'
                  }
                  title={
                    !mounted
                      ? 'تغيير المظهر'
                      : siteTheme === 'light'
                      ? 'الوضع الداكن'
                      : 'الوضع الفاتح'
                  }
                >
                  {!mounted ? (
                    <div className="w-4 h-4" />
                  ) : siteTheme === 'light' ? (
                    <Sun className="w-4 h-4 transition-transform duration-500 hover:rotate-90 text-amber-500 hover:drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
                  ) : (
                    <Moon className="w-4 h-4 transition-transform duration-500 hover:-rotate-12 text-indigo-400 hover:drop-shadow-[0_0_6px_rgba(129,140,248,0.5)]" />
                  )}
                </button>
              )}

              {/* Social Media Icons with Tailored Micro-Animations */}
              <div className="hidden items-center gap-0.5 border-r border-black/[0.08] pr-1.5 text-gray-500 dark:border-white/[0.08] dark:text-gray-400 md:flex">
                {socialLinks.map((item, idx) => {
                  const Icon = socialIconComponents[item.platform]
                  if (!Icon) return null
                  const label = socialPlatformLabels[item.platform] || item.platform
                  const hoverStyle = socialHoverStyles[item.platform] || 'hover:text-[#6a0000]'
                  return (
                    <a
                      key={item.id || `${item.platform}-${idx}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'grid h-8 w-8 place-items-center rounded-full transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0',
                        hoverStyle,
                      )}
                      aria-label={label}
                      title={label}
                    >
                      <Icon className="w-4 h-4" />
                    </a>
                  )
                })}
              </div>
            </div>

            {/* Right Side (in RTL): Hijri / Gregorian Live Date Pill */}
            {showDate && (
              <div className="hidden select-none items-center gap-2 text-[11px] text-muted-foreground sm:flex md:text-xs">
                <Calendar className="w-3.5 h-3.5 text-[#6a0000] dark:text-red-400 opacity-80" />
                <span className="font-medium tracking-tight">{currentDate}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ROW 2: LOGO BAR (Brand Identity & Mobile Quick Actions)                    */}
      {/* ========================================================================= */}
      <div className="relative w-full overflow-hidden border-b border-black/[0.06] bg-white px-3.5 py-2.5 sm:px-4 sm:py-3.5 dark:border-white/[0.06] dark:bg-[#0d1015] md:px-6 md:py-4">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(106,0,0,0.075),transparent_34%)] dark:bg-[radial-gradient(circle_at_80%_0%,rgba(248,113,113,0.08),transparent_32%)]" />
        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* Main Brand Identity (Right aligned in RTL) */}
          <Link
            href="/"
            className="group flex min-w-0 shrink items-center focus-visible:outline-none"
            aria-label={logoTitle}
          >
            <h1 className="sr-only">{logoTitle}</h1>
            <div className="relative flex items-center py-1 transition-transform duration-300 group-hover:scale-[1.02]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightLogoSrc}
                className="block h-10 w-auto max-w-[200px] object-contain drop-shadow-xs dark:hidden xs:h-11 xs:max-w-[230px] sm:h-14 sm:max-w-[300px] md:h-16 md:max-w-[360px] lg:h-[72px] lg:max-w-[400px]"
                alt={logoAlt}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={darkLogoSrc}
                className="hidden h-10 w-auto max-w-[200px] object-contain drop-shadow-xs dark:block xs:h-11 xs:max-w-[230px] sm:h-14 sm:max-w-[300px] md:h-16 md:max-w-[360px] lg:h-[72px] lg:max-w-[400px]"
                alt={logoAlt}
              />
            </div>
          </Link>

          {/* Mobile / Tablet Action Cluster (Search + Theme + Hamburger Menu) */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:hidden">
            {/* Quick Search Button on Mobile/Tablet */}
            {showSearch && (
              <button
                type="button"
                onClick={openSearch}
                className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-black/8 bg-black/[0.03] text-gray-600 shadow-2xs transition-all hover:border-[#6a0000]/30 hover:bg-[#6a0000]/5 hover:text-[#6a0000] active:scale-95 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:border-red-400/30 dark:hover:bg-red-400/10 dark:hover:text-red-300"
                aria-label="بحث في الموقع"
                title="بحث في الموقع"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {/* Quick Theme Toggle Button on Mobile/Tablet */}
            {showThemeToggle && (
              <button
                type="button"
                onClick={toggleTheme}
                className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-black/8 bg-black/[0.03] text-gray-600 shadow-2xs transition-all hover:border-black/15 hover:bg-black/[0.06] hover:text-[#6a0000] active:scale-95 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:border-white/20 dark:hover:bg-white/10 dark:hover:text-amber-300"
                aria-label={
                  !mounted
                    ? 'تبديل المظهر'
                    : siteTheme === 'light'
                    ? 'تفعيل الوضع الداكن'
                    : 'تفعيل الوضع الفاتح'
                }
                title={
                  !mounted
                    ? 'تبديل المظهر'
                    : siteTheme === 'light'
                    ? 'الوضع الداكن'
                    : 'الوضع الفاتح'
                }
              >
                {!mounted ? (
                  <div className="w-4 h-4" />
                ) : siteTheme === 'light' ? (
                  <Sun className="w-4 h-4 transition-transform duration-500 hover:rotate-90 text-amber-500 drop-shadow-[0_0_6px_rgba(245,158,11,0.4)]" />
                ) : (
                  <Moon className="w-4 h-4 transition-transform duration-500 hover:-rotate-12 text-indigo-400 drop-shadow-[0_0_6px_rgba(129,140,248,0.4)]" />
                )}
              </button>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-xl border border-[#6a0000]/15 bg-[#6a0000]/[0.08] text-[#6a0000] shadow-2xs transition-all hover:bg-[#6a0000]/15 active:scale-95 dark:border-red-400/20 dark:bg-red-400/[0.12] dark:text-red-300"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5 animate-in spin-in-90 duration-200" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 3: MENU BAR (Deep Royal Maroon Navigation Bar)                          */}
      {/* ========================================================================= */}
      <div
        className={cn(
          'z-30 hidden w-full border-b border-black/20 bg-[#6a0000] shadow-[0_10px_30px_rgba(106,0,0,0.18)] transition-all duration-300 dark:bg-[#420000] lg:block',
          stickyNav ? 'sticky top-0' : '',
        )}
      >
        <div className="mx-auto flex min-h-[54px] max-w-7xl items-center justify-between px-4 md:px-6">
          {/* Navigation Items (Right aligned in RTL) */}
          <Suspense fallback={<div className="h-10" />}>
            <HeaderNav items={navItems} variant="desktop" />
          </Suspense>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE DRAWER / MENU                                                      */}
      {/* ========================================================================= */}
      {menuOpen && (
        <div
          id={menuId}
          className="fixed inset-0 z-[70] lg:hidden"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
            aria-label="إغلاق القائمة"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 flex w-[min(88vw,390px)] flex-col overflow-y-auto border-l border-black/10 bg-white p-5 shadow-2xl animate-in slide-in-from-right duration-300 dark:border-white/10 dark:bg-[#101319]">
            {/* Drawer Header */}
            <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-4">
              <div className="flex min-w-0 items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightLogoSrc}
                  alt={logoAlt}
                  className="block h-9 w-auto max-w-[180px] shrink-0 object-contain dark:hidden"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={darkLogoSrc}
                  alt={logoAlt}
                  className="hidden h-9 w-auto max-w-[180px] shrink-0 object-contain dark:block"
                />
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground transition-colors hover:bg-muted/80"
                aria-label="إغلاق القائمة"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-3.5">
              {/* Mobile Search Trigger Button */}
              {showSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    openSearch()
                  }}
                  className="w-full flex items-center justify-between rounded-2xl border border-black/10 bg-muted/60 px-4 py-3 text-base text-muted-foreground shadow-2xs transition-all hover:border-[#6a0000]/30 hover:bg-muted active:scale-[0.99] dark:border-white/10"
                  aria-label="فتح نافذة البحث"
                >
                  <div className="flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[#6a0000] dark:text-red-400 shrink-0" />
                    <span className="text-xs font-medium">{searchPlaceholder}</span>
                  </div>
                  <kbd className="inline-flex items-center rounded-md border border-black/10 bg-black/[0.04] px-2 py-0.5 font-mono text-[10px] text-muted-foreground dark:border-white/10 dark:bg-white/[0.06]">
                    بحث
                  </kbd>
                </button>
              )}

              {/* Mobile Navigation List */}
              <Suspense fallback={null}>
                <HeaderNav items={navItems} variant="mobile" onNavigate={() => setMenuOpen(false)} />
              </Suspense>
            </div>

            {/* Mobile Footer Social Links */}
            {socialLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-border/60 pt-4 text-muted-foreground">
                {socialLinks.map((item, idx) => {
                  const Icon = socialIconComponents[item.platform]
                  if (!Icon) return null
                  const label = socialPlatformLabels[item.platform] || item.platform
                  const hoverStyle = socialHoverStyles[item.platform] || 'hover:text-[#6a0000]'
                  return (
                    <a
                      key={`mobile-${item.id || item.platform}-${idx}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        'p-2.5 bg-muted/80 text-foreground hover:scale-110 transition-all rounded-xl shadow-2xs',
                        hoverStyle,
                      )}
                      aria-label={label}
                      title={label}
                    >
                      <Icon className="w-4 h-4" />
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
