'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  Command,
  Compass,
  ExternalLink,
  FilePlus2,
  FileText,
  Film,
  FolderKanban,
  FolderPlus,
  FolderTree,
  Globe,
  Headphones,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Library,
  ListVideo,
  MessageSquare,
  PanelRightOpen,
  Plus,
  Radio,
  Repeat2,
  Search,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react'

import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import './index.scss'

const ADMIN_ROOT = '/admin'

type QuickItem = {
  id: string
  label: string
  sub: string
  href: string
  icon: React.ReactNode
  group: 'create' | 'content' | 'settings'
  accent?: string
}

const QUICK_ITEMS: QuickItem[] = [
  // Quick Create
  {
    id: 'create-post',
    label: 'مقال أو خبر جديد',
    sub: 'تحرير ونشر مادة إعلامية أو كلمة جديدة',
    href: `${ADMIN_ROOT}/collections/posts/create`,
    icon: <FilePlus2 size={20} />,
    group: 'create',
    accent: 'crimson',
  },
  {
    id: 'create-video',
    label: 'فيديو جديد',
    sub: 'رفع أو بث كلمة مرئية جديدة',
    href: `${ADMIN_ROOT}/collections/videos/create`,
    icon: <Film size={20} />,
    group: 'create',
    accent: 'crimson',
  },
  {
    id: 'create-audio',
    label: 'تسجيل صوتي جديد',
    sub: 'إضافة مادة إلى المكتبة الصوتية',
    href: `${ADMIN_ROOT}/collections/audio/create`,
    icon: <Headphones size={20} />,
    group: 'create',
    accent: 'blue',
  },
  {
    id: 'create-gallery',
    label: 'تغطية مصورة جديدة',
    sub: 'إنشاء ألبوم وتغطية بالصور',
    href: `${ADMIN_ROOT}/collections/galleries/create`,
    icon: <Images size={20} />,
    group: 'create',
    accent: 'amber',
  },
  {
    id: 'create-bundle',
    label: 'ملف / فعالية مرتبطة',
    sub: 'تجميع مواد فعالية تحت مظلة واحدة',
    href: `${ADMIN_ROOT}/collections/content-bundles/create`,
    icon: <FolderKanban size={20} />,
    group: 'create',
    accent: 'violet',
  },
  {
    id: 'create-tweet',
    label: 'تدوينة / تغريدة جديدة',
    sub: 'إضافة ونشر تدوينة سريعة',
    href: `${ADMIN_ROOT}/collections/tweets/create`,
    icon: <MessageSquare size={20} />,
    group: 'create',
    accent: 'emerald',
  },
  {
    id: 'create-book',
    label: 'إضافة كتاب أو إصدار',
    sub: 'رفع مؤلف جديد إلى المكتبة الرقمية',
    href: `${ADMIN_ROOT}/collections/books/create`,
    icon: <BookOpen size={20} />,
    group: 'create',
    accent: 'amber',
  },
  {
    id: 'create-media',
    label: 'رفع ملف وسائط',
    sub: 'إضافة صور، وثائق PDF، أو مرئيات وصوتيات',
    href: `${ADMIN_ROOT}/collections/media/create`,
    icon: <Upload size={20} />,
    group: 'create',
    accent: 'emerald',
  },
  {
    id: 'create-page',
    label: 'إنشاء صفحة ثابتة',
    sub: 'بناء صفحة مخصصة باستخدام القوالب',
    href: `${ADMIN_ROOT}/collections/pages/create`,
    icon: <Layers size={20} />,
    group: 'create',
    accent: 'blue',
  },
  {
    id: 'create-category',
    label: 'إضافة تصنيف محتوى',
    sub: 'إنشاء قسم رئيسي أو فرعي للمقالات',
    href: `${ADMIN_ROOT}/collections/categories/create`,
    icon: <FolderPlus size={20} />,
    group: 'create',
    accent: 'violet',
  },

  // Content Sections
  {
    id: 'nav-dashboard',
    label: 'الرئيسية — لوحة التحكم',
    sub: 'المؤشرات العامة وأحدث المنشورات',
    href: ADMIN_ROOT,
    icon: <LayoutDashboard size={19} />,
    group: 'content',
  },
  {
    id: 'nav-posts',
    label: 'المقالات والأخبار',
    sub: 'إدارة كافة المواد المنشورة والمسودات',
    href: `${ADMIN_ROOT}/collections/posts`,
    icon: <FileText size={19} />,
    group: 'content',
  },
  {
    id: 'nav-videos',
    label: 'المكتبة المرئية',
    sub: 'إدارة الكلمات والفيديوهات وملفات البث',
    href: `${ADMIN_ROOT}/collections/videos`,
    icon: <Film size={19} />,
    group: 'content',
  },
  {
    id: 'nav-video-series',
    label: 'السلاسل المرئية',
    sub: 'قوائم التشغيل والمواسم واللقاءات',
    href: `${ADMIN_ROOT}/collections/video-series`,
    icon: <ListVideo size={19} />,
    group: 'content',
  },
  {
    id: 'nav-audio',
    label: 'المكتبة الصوتية',
    sub: 'التسجيلات الصوتية والخطب والمحاضرات',
    href: `${ADMIN_ROOT}/collections/audio`,
    icon: <Headphones size={19} />,
    group: 'content',
  },
  {
    id: 'nav-galleries',
    label: 'التغطيات المصورة',
    sub: 'ألبومات الصور والتغطيات الميدانية',
    href: `${ADMIN_ROOT}/collections/galleries`,
    icon: <Images size={19} />,
    group: 'content',
  },
  {
    id: 'nav-bundles',
    label: 'الملفات والفعاليات المرتبطة',
    sub: 'حزم الربط المتعددة الوسائط',
    href: `${ADMIN_ROOT}/collections/content-bundles`,
    icon: <FolderKanban size={19} />,
    group: 'content',
  },
  {
    id: 'nav-tweets',
    label: 'التدوينات والتغريدات',
    sub: 'إدارة ونشر التدوينات والتغريدات القصيرة',
    href: `${ADMIN_ROOT}/collections/tweets`,
    icon: <MessageSquare size={19} />,
    group: 'content',
  },
  {
    id: 'nav-books',
    label: 'مكتبة الكتب والإصدارات',
    sub: 'إدارة وترتيب الكتب والمؤلفات الرقمية',
    href: `${ADMIN_ROOT}/collections/books`,
    icon: <BookOpen size={19} />,
    group: 'content',
  },
  {
    id: 'nav-media',
    label: 'مكتبة الوسائط والملفات',
    sub: 'تصفح الصور والوثائق والملفات المرفوعة',
    href: `${ADMIN_ROOT}/collections/media`,
    icon: <ImageIcon size={19} />,
    group: 'content',
  },
  {
    id: 'nav-categories',
    label: 'تصنيفات المحتوى',
    sub: 'الأقسام الرئيسية والفرعية للموقع',
    href: `${ADMIN_ROOT}/collections/categories`,
    icon: <FolderTree size={19} />,
    group: 'content',
  },
  {
    id: 'nav-lib-categories',
    label: 'تصنيفات المكتبة',
    sub: 'أقسام وتصنيفات الكتب والإصدارات',
    href: `${ADMIN_ROOT}/collections/libraryCategories`,
    icon: <Library size={19} />,
    group: 'content',
  },
  {
    id: 'nav-pages',
    label: 'الصفحات الثابتة',
    sub: 'الصفحة الرئيسية والصفحات التعريفية',
    href: `${ADMIN_ROOT}/collections/pages`,
    icon: <Layers size={19} />,
    group: 'content',
  },

  // Settings & System
  {
    id: 'nav-header',
    label: 'الترويسة والقائمة الرئيسية',
    sub: 'تعديل الشعار، القوائم، وروابط التواصل',
    href: `${ADMIN_ROOT}/globals/header`,
    icon: <Radio size={19} />,
    group: 'settings',
  },
  {
    id: 'nav-footer',
    label: 'تذييل الموقع',
    sub: 'روابط أسفل الموقع',
    href: `${ADMIN_ROOT}/globals/footer`,
    icon: <Compass size={19} />,
    group: 'settings',
  },
  {
    id: 'nav-users',
    label: 'المحررون والمدراء',
    sub: 'إدارة حسابات المشرفين والصلاحيات',
    href: `${ADMIN_ROOT}/collections/users`,
    icon: <Users size={19} />,
    group: 'settings',
  },
  {
    id: 'nav-forms',
    label: 'نماذج التواصل والرسائل',
    sub: 'إدارة النماذج والاستجابات الواردة',
    href: `${ADMIN_ROOT}/collections/forms`,
    icon: <MessageSquare size={19} />,
    group: 'settings',
  },
  {
    id: 'nav-redirects',
    label: 'إعادة التوجيه للروابط',
    sub: 'تحويل الروابط القديمة إلى المسارات الجديدة',
    href: `${ADMIN_ROOT}/collections/redirects`,
    icon: <Repeat2 size={19} />,
    group: 'settings',
  },
  {
    id: 'nav-account',
    label: 'إعدادات حسابي الشخصي',
    sub: 'تعديل الاسم أو كلمة المرور الخاصة بك',
    href: `${ADMIN_ROOT}/account`,
    icon: <Settings2 size={19} />,
    group: 'settings',
  },
]

type LiveSearchResult = {
  id: string
  title: string
  type: 'posts' | 'videos' | 'audio' | 'galleries' | 'books'
  status?: string
  metaText?: string
  href: string
}

const isAuthScreen = (pathname: string) =>
  /\/(login|logout|forgot|create-first-user)(\/|$)/.test(pathname)

const isDocumentEditScreen = (pathname: string) => {
  return (
    /^\/admin\/collections\/(posts|videos|video-series|audio|galleries|content-bundles|tweets|books|pages|categories)\/([^/]+)$/.test(
      pathname,
    ) || /^\/admin\/globals\/(header|footer)$/.test(pathname)
  )
}

const collapseExtraBlocks = () => {
  document.querySelectorAll<HTMLElement>('.blocks-field').forEach((field) => {
    if (field.dataset.phoneCollapsed === '1') return
    const rows = field.querySelectorAll(':scope > .blocks-field__rows > .blocks-field__row')
    if (rows.length < 2) return

    field.dataset.phoneCollapsed = '1'
    rows.forEach((row, index) => {
      if (index === 0) return
      const toggle = row.querySelector<HTMLButtonElement>('.collapsible__toggle--open')
      if (!toggle || toggle.closest('.blocks-field__row') !== row) return
      toggle.click()
    })
  })
}

export const AdminMobileNav: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname() || ADMIN_ROOT
  const router = useRouter()
  const hideBar = isAuthScreen(pathname)
  const isDocScreen = isDocumentEditScreen(pathname)

  const [activeSheet, setActiveSheet] = useState<'none' | 'create' | 'directory' | 'command'>('none')
  const [query, setQuery] = useState('')
  const [liveResults, setLiveResults] = useState<LiveSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [docSection, setDocSection] = useState<'main' | 'sidebar'>('main')
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null)
  const [sidebarSlot, setSidebarSlot] = useState<HTMLElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Enforce Native Arabic RTL across document & cookies, and mount non-overlapping portals
  useEffect(() => {
    const dir = siteConfig.locale.direction
    const lng = siteConfig.locale.defaultLanguage
    document.documentElement.setAttribute('dir', dir)
    document.documentElement.setAttribute('lang', lng)
    document.body.setAttribute('dir', dir)

    document.cookie = `payload-lng=${lng}; path=/; max-age=31536000; SameSite=Lax`

    const mountPortals = () => {
      // 1. Mount Header Quick Actions inside .app-header flex flow (never overlapping step-nav)
      const accountEl = document.querySelector<HTMLElement>('.app-header__account')
      const actionsWrapper =
        document.querySelector<HTMLElement>('.app-header__actions-wrapper') ||
        (accountEl?.parentElement as HTMLElement | null) ||
        document.querySelector<HTMLElement>('.app-header__wrapper') ||
        document.querySelector<HTMLElement>('.app-header__content')

      if (actionsWrapper) {
        let slot = actionsWrapper.querySelector<HTMLElement>('.admin-header-portal-slot')
        if (!slot) {
          slot = document.createElement('div')
          slot.className = 'admin-header-portal-slot'
          if (accountEl && accountEl.parentElement === actionsWrapper) {
            actionsWrapper.insertBefore(slot, accountEl)
          } else {
            actionsWrapper.insertBefore(slot, actionsWrapper.firstChild)
          }
        }
        setHeaderSlot(slot)
      }

      // 2. Mount Native Arabic Brand Header at the top of the right-hand sidebar (.nav__scroll)
      const navScroll =
        document.querySelector<HTMLElement>('.nav__scroll') ||
        document.querySelector<HTMLElement>('aside.nav > div')
      if (navScroll) {
        let sSlot = navScroll.querySelector<HTMLElement>('.admin-sidebar-brand-slot')
        if (!sSlot) {
          sSlot = document.createElement('div')
          sSlot.className = 'admin-sidebar-brand-slot'
          navScroll.insertBefore(sSlot, navScroll.firstChild)
        }
        setSidebarSlot(sSlot)
      }

      // 3. Localize any remaining built-in sidebar attributes/titles
      const logoutLink = document.querySelector<HTMLElement>('.nav__log-out')
      if (logoutLink) {
        logoutLink.setAttribute('title', 'تسجيل الخروج')
        logoutLink.setAttribute('aria-label', 'تسجيل الخروج')
      }
      if (accountEl) {
        accountEl.setAttribute('title', 'إعدادات حسابي الشخصي')
        accountEl.setAttribute('aria-label', 'إعدادات حسابي الشخصي')
      }
    }

    mountPortals()
    const timers = [80, 300, 900].map((t) => window.setTimeout(mountPortals, t))
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [pathname])

  // Close sheets on route change
  useEffect(() => {
    setActiveSheet('none')
    setDocSection('main')

    const media = window.matchMedia('(max-width: 767px)')
    if (media.matches) {
      const openToggler = document.querySelector<HTMLButtonElement>(
        '.app-header__mobile-nav-toggler.nav-toggler--is-open',
      )
      openToggler?.click()
    }
  }, [pathname])

  // Auto-collapse extra page builder blocks on mobile for clean scrolling
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    if (!media.matches) return

    const timers = [200, 800].map((delay) => window.setTimeout(collapseExtraBlocks, delay))
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [pathname])

  // Global keyboard shortcut: Ctrl+K / Cmd+K to open Command Palette, Esc to close
  useEffect(() => {
    if (hideBar) return

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setActiveSheet((prev) => (prev === 'command' ? 'none' : 'command'))
      } else if (event.key === 'Escape' && activeSheet !== 'none') {
        setActiveSheet('none')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeSheet, hideBar])

  // Focus search input when command palette opens & listen for custom open event
  useEffect(() => {
    if (activeSheet === 'command') {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus()
      }, 60)
      return () => window.clearTimeout(timer)
    } else {
      setQuery('')
      setLiveResults([])
    }
  }, [activeSheet])

  useEffect(() => {
    const handleOpenCommand = () => setActiveSheet('command')
    window.addEventListener('admin:open-command', handleOpenCommand)
    return () => window.removeEventListener('admin:open-command', handleOpenCommand)
  }, [])

  // Live search across Posts, Videos, Audio, Galleries, and Books in Command Palette
  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setLiveResults([])
      setSearching(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setSearching(true)
      const params = new URLSearchParams({
        q: trimmed,
        type: 'all',
      })

      const endpoint = siteConfig.features.modules.contentBundles
        ? `/api/content-links/search?${params.toString()}`
        : `/api/posts?where[title][contains]=${encodeURIComponent(trimmed)}&limit=10&depth=0`

      fetch(endpoint, {
        credentials: 'include',
        signal: controller.signal,
      })
        .then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve({ items: [] })))
        .then((data: any) => {
          const items: LiveSearchResult[] = []
          const list = Array.isArray(data?.items)
            ? data.items
            : Array.isArray(data?.docs)
              ? data.docs.map((d: any) => ({
                  collection: 'posts',
                  id: d.id,
                  title: d.title,
                  status: d._status,
                }))
              : []
          for (const doc of list) {
            if (!doc?.collection || doc?.id == null) continue
            const col = doc.collection as LiveSearchResult['type']
            items.push({
              id: `${col}-${doc.id}`,
              title: doc.title || tLabel('Untitled', 'بدون عنوان'),
              type: col,
              status: doc.status,
              metaText: doc.metaText || '',
              href: `${ADMIN_ROOT}/collections/${col}/${doc.id}`,
            })
          }
          setLiveResults(items.slice(0, 14))
          setSearching(false)
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearching(false)
          }
        })
    }, 220)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const filteredQuickItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return QUICK_ITEMS
    return QUICK_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) || item.sub.toLowerCase().includes(trimmed),
    )
  }, [query])

  const openPayloadDrawer = () => {
    setActiveSheet('none')
    const toggler = document.querySelector<HTMLButtonElement>('.app-header__mobile-nav-toggler')
    toggler?.click()
  }

  const jumpToDocPart = (part: 'main' | 'sidebar') => {
    setDocSection(part)
    if (part === 'main') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const sidebarEl =
      document.querySelector<HTMLElement>('.document-fields__sidebar-wrap') ||
      document.querySelector<HTMLElement>('.document-fields__sidebar')
    if (sidebarEl) {
      sidebarEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const isDashboard = pathname === ADMIN_ROOT || pathname === `${ADMIN_ROOT}/`
  const isPosts = pathname.startsWith(`${ADMIN_ROOT}/collections/posts`)
  const isBooks = pathname.startsWith(`${ADMIN_ROOT}/collections/books`)
  const isOtherSection = !isDashboard && !isPosts && !isBooks

  const createItems = QUICK_ITEMS.filter((item) => item.group === 'create')
  const contentItems = QUICK_ITEMS.filter((item) => item.group === 'content')
  const settingsItems = QUICK_ITEMS.filter((item) => item.group === 'settings')

  return (
    <>
      {children}

      {hideBar ? null : (
        <>
          {/* 1A. Sidebar Brand Header (Portaled into .nav__scroll top) */}
          {sidebarSlot
            ? createPortal(
                <div className="admin-sidebar-brand">
                  <Link href={ADMIN_ROOT} className="admin-sidebar-brand__card">
                    <div className="admin-sidebar-brand__emblem">
                      <Sparkles size={18} />
                    </div>
                    <div className="admin-sidebar-brand__meta">
                      <span className="admin-sidebar-brand__title">{siteConfig.identity.shortName}</span>
                      <span className="admin-sidebar-brand__sub">{siteConfig.identity.tagline}</span>
                    </div>
                  </Link>
                  <div className="admin-sidebar-brand__quick">
                    <Link
                      href={ADMIN_ROOT}
                      className={`admin-sidebar-brand__pill ${
                        isDashboard ? 'admin-sidebar-brand__pill--active' : ''
                      }`}
                    >
                      <LayoutDashboard size={14} />
                      <span>الرئيسية</span>
                    </Link>
                    <button
                      type="button"
                      className="admin-sidebar-brand__pill"
                      onClick={() => setActiveSheet('command')}
                    >
                      <Search size={14} />
                      <span>بحث شامل</span>
                    </button>
                  </div>
                </div>,
                sidebarSlot,
              )
            : null}

          {/* 1B. Desktop / Tablet Quick Command Trigger (Portaled inside .app-header flex actions — never overlaps text or links) */}
          {headerSlot
            ? createPortal(
                <div className="admin-quick-topbar">
                  <button
                    type="button"
                    className="admin-quick-topbar__search-btn"
                    onClick={() => setActiveSheet('command')}
                    title="بحث شامل وانتقال سريع في اللوحة (Ctrl+K)"
                  >
                    <Search size={15} className="admin-quick-topbar__search-icon" />
                    <span className="admin-quick-topbar__search-text">
                      بحث في المقالات والأقسام...
                    </span>
                    <span className="admin-quick-topbar__kbd">بحث فوري</span>
                  </button>

                  {!isDashboard ? (
                    <Link
                      href={`${ADMIN_ROOT}/collections/posts/create`}
                      className="admin-quick-topbar__create-btn"
                      title="إضافة مقال أو خبر جديد"
                    >
                      <Plus size={15} strokeWidth={2.5} />
                      <span>مقال جديد</span>
                    </Link>
                  ) : null}
                </div>,
                headerSlot,
              )
            : null}

          {/* 2. Phone Document Editor Quick Section Switcher (Content vs Sidebar Settings) */}
          {isDocScreen && pathname.includes('/collections/') ? (
            <div className="admin-mobile-doc-switcher" role="region" aria-label="التنقل داخل المحرر">
              <button
                type="button"
                className={`admin-mobile-doc-switcher__btn ${
                  docSection === 'main' ? 'admin-mobile-doc-switcher__btn--active' : ''
                }`}
                onClick={() => jumpToDocPart('main')}
              >
                <FileText size={14} />
                <span>المحتوى والمحرر</span>
              </button>
              <button
                type="button"
                className={`admin-mobile-doc-switcher__btn ${
                  docSection === 'sidebar' ? 'admin-mobile-doc-switcher__btn--active' : ''
                }`}
                onClick={() => jumpToDocPart('sidebar')}
              >
                <SlidersHorizontal size={14} />
                <span>التصنيفات والنشر</span>
              </button>
              <button
                type="button"
                className="admin-mobile-doc-switcher__search"
                onClick={() => setActiveSheet('command')}
                aria-label="بحث سريع"
              >
                <Search size={15} />
              </button>
            </div>
          ) : null}

          {/* 3. Phone 5-Slot Native Bottom Navigation Bar */}
          <nav className="admin-mobile-nav" aria-label="التنقل الرئيسي للوحة التحكم">
            <Link
              href={ADMIN_ROOT}
              className={`admin-mobile-nav__tab ${
                isDashboard && activeSheet === 'none' ? 'admin-mobile-nav__tab--active' : ''
              }`}
              aria-current={isDashboard ? 'page' : undefined}
            >
              <LayoutDashboard size={20} strokeWidth={2} />
              <span>الرئيسية</span>
            </Link>

            <Link
              href={`${ADMIN_ROOT}/collections/posts`}
              className={`admin-mobile-nav__tab ${
                isPosts && activeSheet === 'none' ? 'admin-mobile-nav__tab--active' : ''
              }`}
              aria-current={isPosts ? 'page' : undefined}
            >
              <FileText size={20} strokeWidth={2} />
              <span>المقالات</span>
            </Link>

            <div className="admin-mobile-nav__fab-slot">
              <button
                type="button"
                className={`admin-mobile-nav__fab ${
                  activeSheet === 'create' ? 'admin-mobile-nav__fab--open' : ''
                }`}
                onClick={() =>
                  setActiveSheet((prev) => (prev === 'create' ? 'none' : 'create'))
                }
                aria-label="إضافة محتوى جديد"
                aria-expanded={activeSheet === 'create'}
              >
                <Plus size={24} strokeWidth={2.6} />
              </button>
              <span className="admin-mobile-nav__fab-label">إضافة</span>
            </div>

            <Link
              href={`${ADMIN_ROOT}/collections/books`}
              className={`admin-mobile-nav__tab ${
                isBooks && activeSheet === 'none' ? 'admin-mobile-nav__tab--active' : ''
              }`}
              aria-current={isBooks ? 'page' : undefined}
            >
              <BookOpen size={20} strokeWidth={2} />
              <span>الكتب</span>
            </Link>

            <button
              type="button"
              className={`admin-mobile-nav__tab ${
                activeSheet === 'directory' || (isOtherSection && activeSheet === 'none')
                  ? 'admin-mobile-nav__tab--active'
                  : ''
              }`}
              onClick={() =>
                setActiveSheet((prev) => (prev === 'directory' ? 'none' : 'directory'))
              }
              aria-expanded={activeSheet === 'directory'}
            >
              <LayoutGrid size={20} strokeWidth={2} />
              <span>الأقسام</span>
            </button>
          </nav>

          {/* 4. Native Bottom Sheet: Quick Create (+) */}
          {activeSheet === 'create' ? (
            <div
              className="admin-native-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="إضافة محتوى جديد"
              onClick={() => setActiveSheet('none')}
            >
              <div
                className="admin-native-sheet"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="admin-native-sheet__handle" />
                <div className="admin-native-sheet__header">
                  <div>
                    <h3 className="admin-native-sheet__title">
                      <Sparkles size={18} />
                      <span>إضافة محتوى جديد</span>
                    </h3>
                    <p className="admin-native-sheet__subtitle">
                      اختر نوع المحتوى الذي ترغب بإنشائه الآن
                    </p>
                  </div>
                  <button
                    type="button"
                    className="admin-native-sheet__close"
                    onClick={() => setActiveSheet('none')}
                    aria-label="إغلاق"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="admin-native-sheet__create-grid">
                  {createItems.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={`admin-native-sheet__create-card admin-native-sheet__create-card--${
                        item.accent || 'crimson'
                      }`}
                      onClick={() => setActiveSheet('none')}
                    >
                      <div className="admin-native-sheet__create-icon">{item.icon}</div>
                      <div className="admin-native-sheet__create-meta">
                        <span className="admin-native-sheet__create-label">{item.label}</span>
                        <span className="admin-native-sheet__create-sub">{item.sub}</span>
                      </div>
                      <ArrowLeft size={18} className="admin-native-sheet__create-arrow" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* 5. Native Bottom Sheet: App Directory & More Sections */}
          {activeSheet === 'directory' ? (
            <div
              className="admin-native-overlay"
              role="dialog"
              aria-modal="true"
              aria-label="دليل أقسام لوحة التحكم"
              onClick={() => setActiveSheet('none')}
            >
              <div
                className="admin-native-sheet admin-native-sheet--tall"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="admin-native-sheet__handle" />
                <div className="admin-native-sheet__header">
                  <div>
                    <h3 className="admin-native-sheet__title">
                      <LayoutGrid size={18} />
                      <span>أقسام وإعدادات المنصة</span>
                    </h3>
                    <p className="admin-native-sheet__subtitle">
                      انتقال سريع لكافة المجموعات والإعدادات
                    </p>
                  </div>
                  <button
                    type="button"
                    className="admin-native-sheet__close"
                    onClick={() => setActiveSheet('none')}
                    aria-label="إغلاق"
                  >
                    <X size={20} />
                  </button>
                </div>

                <button
                  type="button"
                  className="admin-native-sheet__search-trigger"
                  onClick={() => setActiveSheet('command')}
                >
                  <Search size={17} />
                  <span>ابحث عن مقال أو كتاب أو قسم...</span>
                </button>

                <div className="admin-native-sheet__scroll">
                  <div className="admin-native-sheet__group-label">المحتوى والمكتبة</div>
                  <div className="admin-native-sheet__nav-grid">
                    {contentItems.map((item) => {
                      const active =
                        item.href === ADMIN_ROOT
                          ? isDashboard
                          : pathname.startsWith(item.href)
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={`admin-native-sheet__nav-tile ${
                            active ? 'admin-native-sheet__nav-tile--active' : ''
                          }`}
                          onClick={() => setActiveSheet('none')}
                        >
                          <div className="admin-native-sheet__nav-icon">{item.icon}</div>
                          <span className="admin-native-sheet__nav-label">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>

                  <div className="admin-native-sheet__group-label">إعدادات الموقع والإدارة</div>
                  <div className="admin-native-sheet__nav-grid">
                    {settingsItems.map((item) => {
                      const active = pathname.startsWith(item.href)
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={`admin-native-sheet__nav-tile ${
                            active ? 'admin-native-sheet__nav-tile--active' : ''
                          }`}
                          onClick={() => setActiveSheet('none')}
                        >
                          <div className="admin-native-sheet__nav-icon">{item.icon}</div>
                          <span className="admin-native-sheet__nav-label">{item.label}</span>
                        </Link>
                      )
                    })}
                  </div>

                  <div className="admin-native-sheet__footer-actions">
                    <a
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-native-sheet__footer-btn"
                    >
                      <Globe size={16} />
                      <span>تصفح الموقع العام</span>
                      <ExternalLink size={14} />
                    </a>
                    <button
                      type="button"
                      className="admin-native-sheet__footer-btn"
                      onClick={openPayloadDrawer}
                    >
                      <PanelRightOpen size={16} />
                      <span>القائمة الجانبية الكاملة</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* 6. Desktop & Mobile Command Palette (Ctrl+K) */}
          {activeSheet === 'command' ? (
            <div
              className="admin-native-overlay admin-native-overlay--command"
              role="dialog"
              aria-modal="true"
              aria-label="البحث والانتقال السريع"
              onClick={() => setActiveSheet('none')}
            >
              <div
                className="admin-command-palette"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="admin-command-palette__search-bar">
                  <Search size={19} className="admin-command-palette__search-icon" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    className="admin-command-palette__input"
                    placeholder="ابحث بعنوان المقال أو الكتاب، أو اكتب اسم قسم للانتقال..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query ? (
                    <button
                      type="button"
                      className="admin-command-palette__clear"
                      onClick={() => setQuery('')}
                      aria-label="مسح النص"
                    >
                      <X size={16} />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="admin-command-palette__close"
                    onClick={() => setActiveSheet('none')}
                  >
                    إغلاق
                  </button>
                </div>

                <div className="admin-command-palette__body">
                  {/* Live Database Search Results */}
                  {query.trim().length >= 2 ? (
                    <div className="admin-command-palette__section">
                      <div className="admin-command-palette__section-title">
                        <span>نتائج البحث في المحتوى</span>
                        {searching ? <span>جارٍ البحث...</span> : null}
                      </div>
                      {!searching && liveResults.length === 0 ? (
                        <div className="admin-command-palette__empty">
                          لا توجد مقالات أو كتب مطابقة لـ «{query}»
                        </div>
                      ) : (
                        <div className="admin-command-palette__list">
                          {liveResults.map((res) => {
                            const typeIcon =
                              res.type === 'posts' ? (
                                <FileText size={17} />
                              ) : res.type === 'videos' ? (
                                <Film size={17} />
                              ) : res.type === 'audio' ? (
                                <Headphones size={17} />
                              ) : res.type === 'galleries' ? (
                                <Images size={17} />
                              ) : (
                                <BookOpen size={17} />
                              )
                            const typeLabel =
                              res.type === 'posts'
                                ? 'مقال / خبر'
                                : res.type === 'videos'
                                  ? 'فيديو / مرئي'
                                  : res.type === 'audio'
                                    ? 'تسجيل صوتي'
                                    : res.type === 'galleries'
                                      ? 'تغطية مصورة'
                                      : 'كتاب / إصدار'
                            return (
                              <button
                                key={res.id}
                                type="button"
                                className="admin-command-palette__item"
                                onClick={() => {
                                  setActiveSheet('none')
                                  router.push(res.href)
                                }}
                              >
                                <div className="admin-command-palette__item-icon">{typeIcon}</div>
                                <div className="admin-command-palette__item-content">
                                  <span className="admin-command-palette__item-label">
                                    {res.title}
                                  </span>
                                  <span className="admin-command-palette__item-sub">
                                    {typeLabel}
                                    {res.metaText ? ` • ${res.metaText}` : ''}
                                    {res.status
                                      ? ` • ${res.status === 'published' ? 'منشور' : 'مسودة'}`
                                      : ''}
                                  </span>
                                </div>
                                <ArrowUpLeft size={15} className="admin-command-palette__item-go" />
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Quick Actions & Navigation */}
                  <div className="admin-command-palette__section">
                    <div className="admin-command-palette__section-title">
                      <span>الأوامر والأقسام السريعة</span>
                    </div>
                    <div className="admin-command-palette__list">
                      {filteredQuickItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="admin-command-palette__item"
                          onClick={() => {
                            setActiveSheet('none')
                            router.push(item.href)
                          }}
                        >
                          <div className="admin-command-palette__item-icon">{item.icon}</div>
                          <div className="admin-command-palette__item-content">
                            <span className="admin-command-palette__item-label">{item.label}</span>
                            <span className="admin-command-palette__item-sub">{item.sub}</span>
                          </div>
                          <span className="admin-command-palette__item-badge">
                            {item.group === 'create'
                              ? 'إنشاء'
                              : item.group === 'content'
                                ? 'قسم'
                                : 'إعدادات'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="admin-command-palette__footer">
                  <span>
                    <Command size={13} /> اضغط <kbd>Esc</kbd> للإغلاق
                  </span>
                  <span>{siteConfig.identity.name}</span>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </>
  )
}

export default AdminMobileNav
