'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BookOpen,
  Compass,
  FileText,
  Film,
  FolderKanban,
  FolderTree,
  Globe,
  Headphones,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutGrid,
  ListVideo,
  MessageSquare,
  PlusCircle,
  Search,
  Settings2,
} from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import type {
  DashboardCollectionSummary,
  DashboardGlobalSummary,
} from '@/core/endpoints/dashboardStats'
import { tLabel } from '@/core/i18n'
import './index.scss'

function getCollectionIcon(slug: string): React.FC<{ size?: number }> {
  switch (slug) {
    case 'posts':
      return FileText
    case 'pages':
      return LayoutGrid
    case 'media':
      return ImageIcon
    case 'categories':
      return FolderTree
    case 'videos':
      return Film
    case 'video-series':
      return ListVideo
    case 'audio':
      return Headphones
    case 'galleries':
      return Images
    case 'books':
      return BookOpen
    case 'content-bundles':
      return FolderKanban
    case 'tweets':
      return MessageSquare
    default:
      return Layers
  }
}

const formatDate = (isoString?: string | null) => {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat(siteConfig.locale.defaultLanguage === 'ar' ? 'ar-BH' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d)
  } catch {
    return ''
  }
}

export const BeforeDashboard: React.FC = () => {
  const [collections, setCollections] = useState<DashboardCollectionSummary[]>([])
  const [globals, setGlobals] = useState<DashboardGlobalSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('posts')

  useEffect(() => {
    let mounted = true
    fetch('/api/dashboard-stats', { credentials: 'include' })
      .then((res): Promise<any> => (res.ok ? res.json() : Promise.resolve(null)))
      .then((data: any) => {
        if (!mounted || !data?.collections) return
        setCollections(data.collections)
        if (Array.isArray(data.globals)) {
          setGlobals(data.globals)
        }
        if (data.collections.length > 0 && !data.collections.some((c: any) => c.slug === activeTab)) {
          setActiveTab(data.collections[0].slug)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('admin:open-command'))
  }

  const activeCollection =
    collections.find((c) => c.slug === activeTab) || collections[0] || null

  const quickCreateCollections = collections.filter(
    (c) => !['categories', 'libraryCategories'].includes(c.slug),
  ).slice(0, 6)

  const recentTabCollections = collections.filter(
    (c) => !['categories', 'libraryCategories', 'media'].includes(c.slug),
  ).slice(0, 6)

  return (
    <div className="before-dashboard" dir={siteConfig.locale.direction}>
      <section className="bd-hero">
        <div className="bd-hero__text">
          <div className="bd-hero__eyebrow">
            <Compass size={14} />
            <span>{tLabel('Content Workspace', 'مساحة إدارة المحتوى')}</span>
          </div>
          <h1 className="bd-hero__title">{siteConfig.identity.name}</h1>
          <p className="bd-hero__subtitle">{siteConfig.identity.tagline}</p>
        </div>

        <div className="bd-hero__actions">
          <button type="button" className="bd-btn bd-btn--ghost" onClick={openCommandPalette}>
            <Search size={15} />
            <span>{tLabel('Quick Search (Ctrl+K)', 'البحث السريع (Ctrl+K)')}</span>
          </button>
          <a href="/" target="_blank" rel="noopener noreferrer" className="bd-btn bd-btn--primary">
            <Globe size={15} />
            <span>{tLabel('View Public Site', 'معاينة الموقع')}</span>
          </a>
        </div>
      </section>

      {quickCreateCollections.length > 0 && (
        <section className="bd-quick-create">
          <div className="bd-section-header">
            <h2 className="bd-section-title">
              <PlusCircle size={17} />
              <span>{tLabel('Quick Create', 'إنشاء سريع')}</span>
            </h2>
          </div>
          <div className="bd-quick-create__grid">
            {quickCreateCollections.map((col) => {
              const IconComp = getCollectionIcon(col.slug)
              return (
                <Link
                  key={col.slug}
                  href={`/admin/collections/${col.slug}/create`}
                  className="bd-quick-card"
                >
                  <div className="bd-quick-card__icon">
                    <IconComp size={18} />
                  </div>
                  <div className="bd-quick-card__label">
                    {tLabel(`New ${col.singular}`, `إضافة ${col.singular}`)}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      <section className="bd-stats">
        <div className="bd-section-header">
          <h2 className="bd-section-title">
            <Layers size={17} />
            <span>{tLabel('Platform Overview', 'نظرة عامة على المحتوى')}</span>
          </h2>
        </div>

        <div className="bd-stats__grid">
          {loading
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="bd-stat-card bd-stat-card--loading">
                  <div className="bd-stat-card__value">—</div>
                </div>
              ))
            : collections.map((col) => {
                const IconComp = getCollectionIcon(col.slug)
                return (
                  <Link
                    key={col.slug}
                    href={`/admin/collections/${col.slug}`}
                    className="bd-stat-card"
                  >
                    <div className="bd-stat-card__top">
                      <span className="bd-stat-card__icon">
                        <IconComp size={18} />
                      </span>
                      <span className="bd-stat-card__label">{col.plural}</span>
                    </div>
                    <div className="bd-stat-card__value">{col.total}</div>
                    {col.hasDrafts ? (
                      <div className="bd-stat-card__meta">
                        <span>
                          {tLabel(`${col.published ?? 0} published`, `${col.published ?? 0} منشور`)}
                        </span>
                        <span>•</span>
                        <span>{tLabel(`${col.draft ?? 0} draft`, `${col.draft ?? 0} مسودة`)}</span>
                      </div>
                    ) : (
                      <div className="bd-stat-card__meta">
                        <span>{col.group}</span>
                      </div>
                    )}
                  </Link>
                )
              })}
        </div>
      </section>

      {recentTabCollections.length > 0 && activeCollection && (
        <section className="bd-recent">
          <div className="bd-recent__header">
            <h2 className="bd-section-title">
              <span>{tLabel('Recent Updates', 'آخر التحديثات')}</span>
            </h2>
            <div className="bd-recent__tabs">
              {recentTabCollections.map((tab) => {
                const IconComp = getCollectionIcon(tab.slug)
                const isActive = activeCollection.slug === tab.slug
                return (
                  <button
                    key={tab.slug}
                    type="button"
                    onClick={() => setActiveTab(tab.slug)}
                    className={`bd-recent__tab ${isActive ? 'is-active' : ''}`}
                  >
                    <IconComp size={14} />
                    <span>{tab.plural}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bd-recent__list">
            {activeCollection.recent.length === 0 ? (
              <div className="bd-recent__empty">
                {tLabel('No items yet.', 'لا توجد عناصر بعد.')}
              </div>
            ) : (
              activeCollection.recent.map((item) => (
                <Link
                  key={`${activeCollection.slug}-${item.id}`}
                  href={`/admin/collections/${activeCollection.slug}/${item.id}`}
                  className="bd-recent__item"
                >
                  <div className="bd-recent__item-title">{item.title}</div>
                  <div className="bd-recent__item-meta">
                    {item.status && (
                      <span className={`bd-status-pill bd-status-pill--${item.status}`}>
                        {item.status === 'published'
                          ? tLabel('Published', 'منشور')
                          : tLabel('Draft', 'مسودة')}
                      </span>
                    )}
                    {item.updatedAt && <span>{formatDate(item.updatedAt)}</span>}
                    <ArrowUpRight size={14} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      )}

      <section className="bd-directory">
        <div className="bd-section-header">
          <h2 className="bd-section-title">
            <Settings2 size={17} />
            <span>{tLabel('Site Settings & Globals', 'إعدادات الموقع والتنقل')}</span>
          </h2>
        </div>
        <div className="bd-directory__grid">
          {(globals.length > 0
            ? globals
            : [
                { slug: 'header', label: tLabel('Header & Navigation', 'الترويسة والقائمة الرئيسية') },
                { slug: 'footer', label: tLabel('Footer', 'التذييل والروابط السفلية') },
              ]
          ).map((g) => (
            <Link key={g.slug} href={`/admin/globals/${g.slug}`} className="bd-dir-card">
              <span>{g.label}</span>
              <ArrowUpRight size={14} />
            </Link>
          ))}
          <Link href="/admin/collections/users" className="bd-dir-card">
            <span>{tLabel('Users & Roles', 'المحررون والصلاحيات')}</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default BeforeDashboard
