'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDocumentDrawer, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import {
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Film,
  FolderKanban,
  Headphones,
  Images,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Unlink,
  X,
} from 'lucide-react'
import './index.scss'

type LinkableCollection = 'posts' | 'videos' | 'audio' | 'galleries' | 'books'

interface LinkedItem {
  collection: LinkableCollection
  id: number | string
  title: string
  slug: string
  status: 'published' | 'draft'
  date: string
  thumbnailUrl: string | null
  metaText: string
  via?: 'bundle' | 'direct'
  matchReason?: string
}

interface BundleInfo {
  id: number | string
  title: string
  occasion?: string | null
  eventDate?: string | null
  autoCreated?: boolean
}

const COLLECTION_META: Record<
  LinkableCollection,
  {
    label: string
    plural: string
    createLabel: string
    Icon: React.FC<{ size?: number }>
  }
> = {
  posts: {
    label: 'مقال',
    plural: 'المقالات',
    createLabel: 'إنشاء مقال مرتبط',
    Icon: FileText,
  },
  videos: {
    label: 'فيديو',
    plural: 'الفيديوهات',
    createLabel: 'إنشاء فيديو مرتبط',
    Icon: Film,
  },
  audio: {
    label: 'صوتي',
    plural: 'الصوتيات',
    createLabel: 'إنشاء تسجيل صوتي مرتبط',
    Icon: Headphones,
  },
  galleries: {
    label: 'تغطية مصورة',
    plural: 'التغطيات المصورة',
    createLabel: 'إنشاء تغطية مصورة مرتبطة',
    Icon: Images,
  },
  books: {
    label: 'كتاب',
    plural: 'الكتب',
    createLabel: 'إضافة كتاب مرتبط',
    Icon: BookOpen,
  },
}

const FORMAT_ORDER: LinkableCollection[] = ['posts', 'videos', 'audio', 'galleries', 'books']

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

function formatArabicDate(iso?: string): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return `${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]} ${d.getFullYear()}`
  } catch {
    return ''
  }
}

interface DrawerBridgeProps {
  collectionSlug: LinkableCollection
  docId: number | string | null
  initialData?: Record<string, unknown>
  openTrigger: number
  onSaved: (savedDoc: Record<string, any>, collection: LinkableCollection, isCreate: boolean) => void
  onClosed: () => void
}

const DocumentDrawerBridge: React.FC<DrawerBridgeProps> = ({
  collectionSlug,
  docId,
  initialData,
  openTrigger,
  onSaved,
  onClosed,
}) => {
  const numericDocId =
    typeof docId === 'number'
      ? docId
      : typeof docId === 'string' && /^\d+$/.test(docId.trim())
        ? Number(docId.trim())
        : undefined

  const [DocumentDrawer, , { openDrawer, closeDrawer, isDrawerOpen }] = useDocumentDrawer({
    collectionSlug,
    id: numericDocId,
  })
  const prevOpenRef = useRef(false)
  const triggeredRef = useRef(0)

  useEffect(() => {
    if (openTrigger > 0 && openTrigger !== triggeredRef.current) {
      triggeredRef.current = openTrigger
      openDrawer()
    }
  }, [openTrigger, openDrawer])

  useEffect(() => {
    if (prevOpenRef.current && !isDrawerOpen) {
      onClosed()
    }
    prevOpenRef.current = isDrawerOpen
  }, [isDrawerOpen, onClosed])

  return (
    <DocumentDrawer
      initialData={docId == null ? initialData : undefined}
      redirectAfterCreate={false}
      onSave={({ doc }) => {
        if (doc) {
          onSaved(doc as Record<string, any>, collectionSlug, docId == null)
        }
        closeDrawer()
      }}
    />
  )
}

export const LinkedContentPanel: UIFieldClientComponent = () => {
  const { id, collectionSlug } = useDocumentInfo()
  const currentTitle = useFormFields(([fields]) => String(fields?.title?.value || ''))
  const currentPublishedAt = useFormFields(([fields]) => fields?.publishedAt?.value)

  const currentCol = collectionSlug as LinkableCollection | undefined
  const isSupported = Boolean(currentCol && FORMAT_ORDER.includes(currentCol))

  const [loading, setLoading] = useState(false)
  const [bundle, setBundle] = useState<BundleInfo | null>(null)
  const [linked, setLinked] = useState<LinkedItem[]>([])
  const [suggestions, setSuggestions] = useState<LinkedItem[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState<'all' | LinkableCollection>('all')
  const [searchResults, setSearchResults] = useState<LinkedItem[]>([])
  const [searching, setSearching] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [lastUnlinked, setLastUnlinked] = useState<LinkedItem | null>(null)

  const [editingBundle, setEditingBundle] = useState(false)
  const [bundleTitleDraft, setBundleTitleDraft] = useState('')
  const [savingBundle, setSavingBundle] = useState(false)

  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const createMenuRef = useRef<HTMLDivElement>(null)

  const [drawerState, setDrawerState] = useState<{
    collection: LinkableCollection
    id: number | string | null
    trigger: number
  } | null>(null)

  const linkedKeySet = useMemo(
    () => new Set(linked.map((item) => `${item.collection}:${item.id}`)),
    [linked],
  )

  const countsByCollection = useMemo(() => {
    const counts: Record<LinkableCollection, number> = {
      posts: 0,
      videos: 0,
      audio: 0,
      galleries: 0,
      books: 0,
    }
    if (currentCol && isSupported) {
      counts[currentCol] += 1
    }
    for (const item of linked) {
      counts[item.collection] += 1
    }
    return counts
  }, [linked, currentCol, isSupported])

  const loadLinks = useCallback(async () => {
    if (!id || !isSupported || !currentCol) return
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch(
        `/api/content-links/for-doc?collection=${encodeURIComponent(currentCol)}&id=${encodeURIComponent(String(id))}`,
        { credentials: 'include' },
      )
      if (!res.ok) throw new Error('تعذّر تحميل المحتوى المرتبط')
      const data = await res.json()
      setBundle(data.bundle || null)
      setLinked(Array.isArray(data.linked) ? data.linked : [])
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : [])
    } catch (err: any) {
      setErrorMsg(err?.message || 'حدث خطأ أثناء تحميل الروابط')
    } finally {
      setLoading(false)
    }
  }, [id, currentCol, isSupported])

  useEffect(() => {
    loadLinks()
  }, [loadLinks])

  useEffect(() => {
    if (!createMenuOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (createMenuRef.current && !createMenuRef.current.contains(e.target as Node)) {
        setCreateMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [createMenuOpen])

  useEffect(() => {
    if (!searchOpen || !id || !currentCol) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const params = new URLSearchParams({
          q: searchQuery,
          type: searchType,
          excludeCollection: currentCol,
          excludeId: String(id),
        })
        const res = await fetch(`/api/content-links/search?${params.toString()}`, {
          credentials: 'include',
        })
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled) {
          setSearchResults(Array.isArray(data.items) ? data.items : [])
        }
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 200)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchOpen, searchQuery, searchType, id, currentCol])

  const openSearchForType = useCallback((type: 'all' | LinkableCollection) => {
    setSearchType(type)
    setSearchOpen(true)
    setTimeout(() => searchInputRef.current?.focus(), 40)
  }, [])

  const handleLink = useCallback(
    async (target: { collection: LinkableCollection; id: number | string }) => {
      if (!id || !currentCol) return
      const key = `${target.collection}:${target.id}`
      setBusyKey(key)
      setErrorMsg(null)
      try {
        const res = await fetch('/api/content-links/link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            sourceCollection: currentCol,
            sourceId: id,
            targetCollection: target.collection,
            targetId: target.id,
          }),
        })
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData?.error || 'تعذّر إتمام الربط')
        }
        setLastUnlinked(null)
        await loadLinks()
      } catch (err: any) {
        setErrorMsg(err?.message || 'تعذّر إتمام الربط')
      } finally {
        setBusyKey(null)
      }
    },
    [id, currentCol, loadLinks],
  )

  const handleUnlink = useCallback(
    async (item: LinkedItem) => {
      if (!id || !currentCol) return
      const key = `${item.collection}:${item.id}`
      setBusyKey(key)
      setErrorMsg(null)
      try {
        const res = await fetch('/api/content-links/unlink', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            sourceCollection: currentCol,
            sourceId: id,
            targetCollection: item.collection,
            targetId: item.id,
          }),
        })
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData?.error || 'تعذّر فك الارتباط')
        }
        setLastUnlinked(item)
        await loadLinks()
      } catch (err: any) {
        setErrorMsg(err?.message || 'تعذّر فك الارتباط')
      } finally {
        setBusyKey(null)
      }
    },
    [id, currentCol, loadLinks],
  )

  const handleRenameBundle = useCallback(async () => {
    if (!bundle || !bundleTitleDraft.trim()) return
    setSavingBundle(true)
    try {
      const res = await fetch('/api/content-links/bundle', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          bundleId: bundle.id,
          title: bundleTitleDraft.trim(),
        }),
      })
      if (res.ok) {
        setBundle((prev) =>
          prev ? { ...prev, title: bundleTitleDraft.trim(), autoCreated: false } : prev,
        )
        setEditingBundle(false)
      }
    } finally {
      setSavingBundle(false)
    }
  }, [bundle, bundleTitleDraft])

  const openEditDrawer = useCallback((col: LinkableCollection, docId: number | string) => {
    setDrawerState((prev) => ({
      collection: col,
      id: docId,
      trigger: (prev?.trigger || 0) + 1,
    }))
  }, [])

  const openCreateDrawer = useCallback((col: LinkableCollection) => {
    setCreateMenuOpen(false)
    setDrawerState((prev) => ({
      collection: col,
      id: null,
      trigger: (prev?.trigger || 0) + 1,
    }))
  }, [])

  const handleDrawerSaved = useCallback(
    async (savedDoc: Record<string, any>, savedCol: LinkableCollection, isCreate: boolean) => {
      if (isCreate && savedDoc?.id != null) {
        await handleLink({ collection: savedCol, id: savedDoc.id })
      } else {
        await loadLinks()
      }
    },
    [handleLink, loadLinks],
  )

  if (!isSupported) return null

  if (!id) {
    return (
      <div className="linked-content-panel">
        <div className="linked-content-panel__unsaved">
          <Link2 size={18} />
          <div>
            <strong>احفظ المسودة أولاً لربط المحتوى</strong>
            <p>
              بعد حفظ هذا المستند، يمكنك ربطه بالمقالات والفيديوهات والصوتيات والتغطيات المصورة والكتب بضغطة زر.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const createInitialData: Record<string, unknown> = {}
  if (currentTitle) createInitialData.title = currentTitle
  if (currentPublishedAt) createInitialData.publishedAt = currentPublishedAt

  return (
    <div className="linked-content-panel">
      <div className="linked-content-panel__header">
        <div className="linked-content-panel__title-block">
          <div className="linked-content-panel__heading-row">
            <h3 className="linked-content-panel__heading">شبكة المحتوى المرتبط</h3>
            <span className="linked-content-panel__count-badge">
              {linked.length === 0
                ? 'غير مرتبط بعد'
                : linked.length === 1
                  ? 'مادة واحدة مرتبطة'
                  : `${linked.length} مواد مرتبطة`}
            </span>
          </div>
          <p className="linked-content-panel__sub">
            أي عنصر تربطه هنا ينضم تلقائياً لنفس الملف المرتبط، فتظهر كل المواد لبعضها تلقائياً في لوحة التحكم والموقع.
          </p>
        </div>

        <div className="linked-content-panel__header-actions">
          <button
            type="button"
            className="lcp-btn lcp-btn--primary"
            onClick={() => {
              if (searchOpen) {
                setSearchOpen(false)
              } else {
                openSearchForType('all')
              }
            }}
          >
            {searchOpen ? <X size={15} /> : <Search size={15} />}
            <span>{searchOpen ? 'إغلاق البحث' : 'ربط محتوى موجود'}</span>
          </button>

          <div className="lcp-dropdown" ref={createMenuRef}>
            <button
              type="button"
              className="lcp-btn"
              onClick={() => setCreateMenuOpen((o) => !o)}
              aria-expanded={createMenuOpen}
            >
              <Plus size={15} />
              <span>إنشاء وربط جديد</span>
              <ChevronDown size={14} />
            </button>
            {createMenuOpen && (
              <div className="lcp-dropdown__menu" role="menu">
                {FORMAT_ORDER.map((col) => {
                  const Meta = COLLECTION_META[col]
                  return (
                    <button
                      key={col}
                      type="button"
                      role="menuitem"
                      className="lcp-dropdown__item"
                      onClick={() => openCreateDrawer(col)}
                    >
                      <Meta.Icon size={15} />
                      <span>{Meta.createLabel}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {bundle && (
        <div className="linked-content-panel__bundle-bar">
          <div className="linked-content-panel__bundle-info">
            <FolderKanban size={16} />
            <span className="linked-content-panel__bundle-label">الملف الجامع:</span>
            {editingBundle ? (
              <div className="linked-content-panel__bundle-edit">
                <input
                  type="text"
                  value={bundleTitleDraft}
                  onChange={(e) => setBundleTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleRenameBundle()
                    } else if (e.key === 'Escape') {
                      setEditingBundle(false)
                    }
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  className="lcp-btn lcp-btn--sm lcp-btn--primary"
                  disabled={savingBundle}
                  onClick={handleRenameBundle}
                >
                  {savingBundle ? <Loader2 size={13} className="lcp-spin" /> : <Check size={13} />}
                  <span>حفظ</span>
                </button>
                <button
                  type="button"
                  className="lcp-btn lcp-btn--sm"
                  onClick={() => setEditingBundle(false)}
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <>
                <strong className="linked-content-panel__bundle-title">{bundle.title}</strong>
                {bundle.autoCreated && (
                  <span className="linked-content-panel__auto-chip">تجميع تلقائي</span>
                )}
              </>
            )}
          </div>

          {!editingBundle && (
            <div className="linked-content-panel__bundle-actions">
              <button
                type="button"
                className="lcp-icon-btn"
                title="تعديل اسم الملف الجامع"
                onClick={() => {
                  setBundleTitleDraft(bundle.title)
                  setEditingBundle(true)
                }}
              >
                <Pencil size={14} />
                <span>تسمية الملف</span>
              </button>
              <a
                href={`/admin/collections/content-bundles/${bundle.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="lcp-icon-btn"
                title="فتح صفحة الملف الجامع"
              >
                <ExternalLink size={14} />
                <span>عرض الملف</span>
              </a>
            </div>
          )}
        </div>
      )}

      <div className="linked-content-panel__formats" aria-label="تغطية الأشكال الإعلامية">
        {FORMAT_ORDER.map((col) => {
          const Meta = COLLECTION_META[col]
          const count = countsByCollection[col]
          const isCurrent = col === currentCol
          const hasAny = count > 0
          return (
            <button
              key={col}
              type="button"
              className={`lcp-format-slot ${hasAny ? 'lcp-format-slot--active' : ''} ${isCurrent ? 'lcp-format-slot--current' : ''}`}
              onClick={() => openSearchForType(col)}
              title={
                isCurrent
                  ? `المستند الحالي (${Meta.label}) — اضغط لربط ${Meta.label} إضافي`
                  : hasAny
                    ? `يوجد ${count} (${Meta.plural}) — اضغط لربط المزيد`
                    : `لا يوجد ${Meta.label} مرتبط — اضغط للبحث والربط`
              }
            >
              <span className="lcp-format-slot__icon">
                <Meta.Icon size={15} />
              </span>
              <span className="lcp-format-slot__name">{Meta.plural}</span>
              <span className="lcp-format-slot__state">
                {isCurrent ? (
                  <span className="lcp-format-slot__tag">الحالي</span>
                ) : hasAny ? (
                  <span className="lcp-format-slot__count">
                    <Check size={12} /> {count}
                  </span>
                ) : (
                  <span className="lcp-format-slot__add">+ ربط</span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {errorMsg && <div className="linked-content-panel__alert">{errorMsg}</div>}

      {lastUnlinked && (
        <div className="linked-content-panel__undo">
          <span>
            تم فك الارتباط مع <strong>«{lastUnlinked.title}»</strong>
          </span>
          <button
            type="button"
            className="lcp-btn lcp-btn--sm"
            onClick={() => handleLink({ collection: lastUnlinked.collection, id: lastUnlinked.id })}
          >
            <RotateCcw size={13} />
            <span>تراجع</span>
          </button>
        </div>
      )}

      {searchOpen && (
        <div className="linked-content-panel__search-panel">
          <div className="linked-content-panel__search-bar">
            <Search size={16} className="linked-content-panel__search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="linked-content-panel__search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالعنوان في المقالات والفيديوهات والصوتيات والتغطيات المصورة والكتب…"
            />
            {searchQuery && (
              <button
                type="button"
                className="linked-content-panel__search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="linked-content-panel__search-tabs">
            <button
              type="button"
              className={`lcp-filter-tab ${searchType === 'all' ? 'lcp-filter-tab--active' : ''}`}
              onClick={() => setSearchType('all')}
            >
              الكل
            </button>
            {FORMAT_ORDER.map((col) => {
              const Meta = COLLECTION_META[col]
              return (
                <button
                  key={col}
                  type="button"
                  className={`lcp-filter-tab ${searchType === col ? 'lcp-filter-tab--active' : ''}`}
                  onClick={() => setSearchType(col)}
                >
                  <Meta.Icon size={13} />
                  <span>{Meta.plural}</span>
                </button>
              )
            })}
          </div>

          <div className="linked-content-panel__search-results">
            {searching ? (
              <div className="linked-content-panel__loading">
                <Loader2 size={16} className="lcp-spin" />
                <span>جارٍ البحث…</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="linked-content-panel__empty-search">
                <span>لا توجد نتائج مطابقة.</span>
                {searchType !== 'all' && (
                  <button
                    type="button"
                    className="lcp-btn lcp-btn--sm"
                    onClick={() => openCreateDrawer(searchType)}
                  >
                    <Plus size={13} />
                    <span>{COLLECTION_META[searchType].createLabel}</span>
                  </button>
                )}
              </div>
            ) : (
              searchResults.map((item) => {
                const Meta = COLLECTION_META[item.collection]
                const key = `${item.collection}:${item.id}`
                const alreadyLinked = linkedKeySet.has(key)
                const isBusy = busyKey === key
                return (
                  <div key={key} className="lcp-search-row">
                    <div className="lcp-search-row__thumb">
                      {item.thumbnailUrl ? (
                        <img src={item.thumbnailUrl} alt="" loading="lazy" />
                      ) : (
                        <Meta.Icon size={16} />
                      )}
                    </div>
                    <div className="lcp-search-row__info">
                      <div className="lcp-search-row__title">{item.title}</div>
                      <div className="lcp-search-row__meta">
                        <span className="lcp-type-chip">
                          <Meta.Icon size={12} />
                          {Meta.label}
                        </span>
                        {item.date && <span>{formatArabicDate(item.date)}</span>}
                        {item.metaText && <span>• {item.metaText}</span>}
                        <span
                          className={`lcp-status-dot ${item.status === 'published' ? 'lcp-status-dot--pub' : 'lcp-status-dot--draft'}`}
                        >
                          {item.status === 'published' ? 'منشور' : 'مسودة'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`lcp-btn lcp-btn--sm ${alreadyLinked ? 'lcp-btn--linked' : 'lcp-btn--primary'}`}
                      disabled={alreadyLinked || isBusy}
                      onClick={() => handleLink({ collection: item.collection, id: item.id })}
                    >
                      {isBusy ? (
                        <Loader2 size={13} className="lcp-spin" />
                      ) : alreadyLinked ? (
                        <>
                          <Check size={13} />
                          <span>مرتبط</span>
                        </>
                      ) : (
                        <>
                          <Link2 size={13} />
                          <span>ربط</span>
                        </>
                      )}
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {loading && linked.length === 0 ? (
        <div className="linked-content-panel__loading">
          <Loader2 size={18} className="lcp-spin" />
          <span>جارٍ تحميل المحتوى المرتبط…</span>
        </div>
      ) : linked.length === 0 ? (
        <div className="linked-content-panel__empty">
          <div className="linked-content-panel__empty-icon">
            <Link2 size={22} />
          </div>
          <div className="linked-content-panel__empty-text">
            <strong>لا توجد مواد مرتبطة بعد</strong>
            <p>
              اضغط على «ربط محتوى موجود» لاختيار مقال أو فيديو أو تسجيل صوتي أو تغطية مصورة، أو اختر من المقترحات الذكية أدناه.
            </p>
          </div>
        </div>
      ) : (
        <div className="linked-content-panel__grid">
          {linked.map((item) => {
            const Meta = COLLECTION_META[item.collection]
            const key = `${item.collection}:${item.id}`
            const isBusy = busyKey === key
            return (
              <article key={key} className="lcp-card">
                <div className="lcp-card__media">
                  {item.thumbnailUrl ? (
                    <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
                  ) : (
                    <div className="lcp-card__placeholder">
                      <Meta.Icon size={24} />
                    </div>
                  )}
                  <span className="lcp-card__type-pill">
                    <Meta.Icon size={12} />
                    <span>{Meta.label}</span>
                  </span>
                  {item.metaText && <span className="lcp-card__meta-pill">{item.metaText}</span>}
                </div>

                <div className="lcp-card__body">
                  <div className="lcp-card__title" title={item.title}>
                    {item.title}
                  </div>
                  <div className="lcp-card__details">
                    <span
                      className={`lcp-status-dot ${item.status === 'published' ? 'lcp-status-dot--pub' : 'lcp-status-dot--draft'}`}
                    >
                      {item.status === 'published' ? 'منشور' : 'مسودة'}
                    </span>
                    {item.date && <span className="lcp-card__date">{formatArabicDate(item.date)}</span>}
                  </div>
                </div>

                <div className="lcp-card__footer">
                  <button
                    type="button"
                    className="lcp-card__action"
                    onClick={() => openEditDrawer(item.collection, item.id)}
                  >
                    <Pencil size={13} />
                    <span>تعديل سريع</span>
                  </button>
                  <a
                    href={`/admin/collections/${item.collection}/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lcp-card__action"
                    title="فتح في تبويب جديد"
                  >
                    <ExternalLink size={13} />
                    <span>فتح</span>
                  </a>
                  <button
                    type="button"
                    className="lcp-card__action lcp-card__action--danger"
                    disabled={isBusy}
                    onClick={() => handleUnlink(item)}
                    title="فك الارتباط"
                  >
                    {isBusy ? <Loader2 size={13} className="lcp-spin" /> : <Unlink size={13} />}
                    <span>فك</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="linked-content-panel__suggestions">
          <div className="linked-content-panel__suggestions-head">
            <h4>مقترحات للربط التلقائي</h4>
            <span>مواد قريبة في التاريخ أو العنوان لم تُربط بعد</span>
          </div>
          <div className="linked-content-panel__suggestions-list">
            {suggestions.map((item) => {
              const Meta = COLLECTION_META[item.collection]
              const key = `${item.collection}:${item.id}`
              const isBusy = busyKey === key
              return (
                <div key={key} className="lcp-suggestion-row">
                  <div className="lcp-search-row__thumb">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt="" loading="lazy" />
                    ) : (
                      <Meta.Icon size={16} />
                    )}
                  </div>
                  <div className="lcp-search-row__info">
                    <div className="lcp-search-row__title">{item.title}</div>
                    <div className="lcp-search-row__meta">
                      <span className="lcp-type-chip">
                        <Meta.Icon size={12} />
                        {Meta.label}
                      </span>
                      {item.matchReason && (
                        <span className="lcp-reason-chip">{item.matchReason}</span>
                      )}
                      {item.date && <span>{formatArabicDate(item.date)}</span>}
                      {item.metaText && <span>• {item.metaText}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="lcp-btn lcp-btn--sm"
                    disabled={isBusy}
                    onClick={() => handleLink({ collection: item.collection, id: item.id })}
                  >
                    {isBusy ? <Loader2 size={13} className="lcp-spin" /> : <Plus size={13} />}
                    <span>ربط</span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {drawerState && (
        <DocumentDrawerBridge
          key={`${drawerState.collection}-${String(drawerState.id ?? 'new')}`}
          collectionSlug={drawerState.collection}
          docId={drawerState.id}
          initialData={createInitialData}
          openTrigger={drawerState.trigger}
          onSaved={handleDrawerSaved}
          onClosed={() => setDrawerState(null)}
        />
      )}
    </div>
  )
}

export default LinkedContentPanel
