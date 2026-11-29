'use client'

import React, { useMemo } from 'react'
import { useAllFormFields, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { Bookmark, Eye, EyeOff, RotateCcw, ListTree, Sparkles, Check, AlertCircle } from 'lucide-react'
import { enhanceArabicTypography, type TOCItem } from '@/modules/arabic-editorial/lib/enhanceArabicTypography'
import { applyTocOptions, type TocOverride, type TocConfig } from '@/modules/arabic-editorial/lib/buildToc'
import './index.scss'

export const TocEditor: React.FC = () => {
  const [fields] = useAllFormFields()
  const dispatch = useFormFields(([_, d]) => d)
  const docInfo = useDocumentInfo()

  // 1. Read TOC from content.root.toc (no DB schema changes needed)
  const rawContent = fields?.content?.value as any
  const savedToc = (rawContent?.root?.toc as TocConfig) || {}

  const isEnabled = savedToc.enabled !== undefined ? Boolean(savedToc.enabled) : false
  const includeSubheadings = savedToc.includeSubheadings !== undefined ? Boolean(savedToc.includeSubheadings) : true
  const overrides: TocOverride[] = Array.isArray(savedToc.overrides) ? savedToc.overrides : []

  const isPreviewSermon = false
  void docInfo

  // 3. Extract headings live from current content editor state
  const detectedItems: TOCItem[] = useMemo(() => {
    if (!rawContent || !rawContent.root) return []
    try {
      const { tocItems } = enhanceArabicTypography(rawContent)
      return tocItems || []
    } catch {
      return []
    }
  }, [rawContent])

  // 4. Compute preview items through applyTocOptions
  const tocConfig: TocConfig = useMemo(
    () => ({
      enabled: isEnabled,
      includeSubheadings,
      overrides,
    }),
    [isEnabled, includeSubheadings, overrides],
  )

  const previewItems = useMemo(() => {
    return applyTocOptions(detectedItems, tocConfig)
  }, [detectedItems, tocConfig])

  // Map of overrides for fast lookup
  const overridesMap = useMemo(() => {
    const map = new Map<string, TocOverride>()
    for (const ov of overrides) {
      if (ov && ov.sourceText) {
        map.set(ov.sourceText.trim(), ov)
      }
    }
    return map
  }, [overrides])

  // Helper to dispatch updates directly into content.root.toc
  const updateToc = (updater: (prevToc: TocConfig) => TocConfig) => {
    if (!dispatch || !rawContent || !rawContent.root) return
    const currentToc = (rawContent.root?.toc as TocConfig) || {}
    const nextToc = updater(currentToc)
    const nextContent = {
      ...rawContent,
      root: {
        ...rawContent.root,
        toc: nextToc,
      },
    }
    dispatch({
      type: 'UPDATE',
      path: 'content',
      value: nextContent,
    })
  }

  // --- Action Handlers ---
  const handleToggleEnabled = () => {
    updateToc((prev) => ({
      ...prev,
      enabled: !isEnabled,
      includeSubheadings,
      overrides,
    }))
  }

  const handleToggleSubheadings = () => {
    updateToc((prev) => ({
      ...prev,
      enabled: isEnabled,
      includeSubheadings: !includeSubheadings,
      overrides,
    }))
  }

  const updateOverridesList = (sourceText: string, itemUpdater: (prev?: TocOverride) => TocOverride | null) => {
    const key = sourceText.trim()
    const nextList = [...overrides]
    const idx = nextList.findIndex((o) => (o?.sourceText || '').trim() === key)
    const current = idx >= 0 ? nextList[idx] : undefined
    const updated = itemUpdater(current)

    if (updated === null) {
      if (idx >= 0) nextList.splice(idx, 1)
    } else if (idx >= 0) {
      nextList[idx] = updated
    } else {
      nextList.push(updated)
    }

    updateToc((prev) => ({
      ...prev,
      enabled: isEnabled,
      includeSubheadings,
      overrides: nextList,
    }))
  }

  const handleToggleItemHidden = (item: TOCItem) => {
    const sourceText = item.sourceText || item.title
    const ov = overridesMap.get(sourceText.trim())
    const currentlyHidden = Boolean(ov?.hidden)

    updateOverridesList(sourceText, (prev) => ({
      sourceText,
      label: prev?.label || '',
      hidden: !currentlyHidden,
    }))
  }

  const handleLabelChange = (item: TOCItem, newLabel: string) => {
    const sourceText = item.sourceText || item.title
    updateOverridesList(sourceText, (prev) => {
      const trimmed = newLabel.trim()
      const isDefault = trimmed === '' || trimmed === sourceText.trim()
      if (isDefault && !prev?.hidden) {
        return null // Reset to default if matches source and not hidden
      }
      return {
        sourceText,
        hidden: prev?.hidden || false,
        label: newLabel,
      }
    })
  }

  const handleResetItem = (item: TOCItem) => {
    const sourceText = item.sourceText || item.title
    updateOverridesList(sourceText, () => null)
  }

  return (
    <div className="toc-editor">
      <div className="toc-editor__card">
        {/* Header */}
        <div className="toc-editor__header">
          <div className="toc-editor__header-title">
            <Bookmark className="w-5 h-5" style={{ color: 'var(--theme-brand-600)' }} />
            <h3>فهرس المقال والأقسام (Table of Contents)</h3>
          </div>
          <div className="flex items-center gap-2">
            {isPreviewSermon && (
              <span
                className="toc-editor__header-badge"
                style={{
                  background: 'var(--theme-success-100)',
                  color: 'var(--theme-success-700)',
                  borderColor: 'var(--theme-success-200)',
                }}
              >
                <Sparkles className="w-3 h-3 inline ms-1" />
                معاينة مفعّلة افتراضياً
              </span>
            )}
            <span className="toc-editor__header-badge">
              {detectedItems.length} عناوين مكتشفة
            </span>
          </div>
        </div>

        {/* Global Controls */}
        <div className="toc-editor__controls">
          <label className="toc-editor__controls-group">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={handleToggleEnabled}
            />
            <span>تفعيل الفهرس في هذا المقال</span>
          </label>

          <label className="toc-editor__controls-group">
            <input
              type="checkbox"
              checked={includeSubheadings}
              onChange={handleToggleSubheadings}
            />
            <span>إظهار العناوين الفرعية (H3)</span>
          </label>

          <div className="toc-editor__controls-hint">
            <span className="inline-flex items-center gap-1.5">
              {isEnabled ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>الفهرس ظاهر للزوار بجانب المقال</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>الفهرس غير مفعّل (لن يظهر للزوار حتى يتم تفعيله)</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Body (List of Headings + Live Preview) */}
        {detectedItems.length === 0 ? (
          <div className="toc-editor__empty">
            <AlertCircle
              className="w-8 h-8 mx-auto mb-2 opacity-80"
              style={{ color: 'var(--theme-warning-500)' }}
            />
            <strong>لم يتم اكتشاف عناوين داخل المقال بعد.</strong>
            <p>
              يقوم النظام تلقائياً باكتشاف «الخطبة الأولى»، «الخطبة الثانية»، مواضيع الخطب، أو أي عنوان تم تنسيقه كـ Heading 2 / Heading 3 في شريط الأدوات أعلاه.
            </p>
          </div>
        ) : (
          <div className="toc-editor__body">
            {/* Left: Customization Table */}
            <div>
              <h4 className="toc-editor__section-title">
                <ListTree className="w-4 h-4 text-primary" />
                تخصيص عناوين الفهرس ({detectedItems.length})
              </h4>

              <div className="toc-editor__list">
                {detectedItems.map((item, idx) => {
                  const sourceKey = (item.sourceText || item.title).trim()
                  const ov = overridesMap.get(sourceKey)
                  const isHidden = Boolean(ov?.hidden)
                  const customLabel = ov?.label !== undefined ? ov.label : ''
                  const isSubheading = item.level === 3
                  const isFilteredByGlobal = isSubheading && !includeSubheadings

                  return (
                    <div
                      key={item.id || idx}
                      className={`toc-editor__item ${isHidden || isFilteredByGlobal ? 'toc-editor__item--hidden' : ''}`}
                    >
                      <div className="toc-editor__item-header">
                        <div className="flex items-center gap-2">
                          <span
                            className={`toc-editor__item-tag ${
                              item.level === 2
                                ? 'toc-editor__item-tag--h2'
                                : 'toc-editor__item-tag--h3'
                            }`}
                          >
                            {item.level === 2 ? 'H2 رئيسي' : 'H3 فرعي'}
                          </span>
                          <span className="toc-editor__item-original" title={sourceKey}>
                            الأصل: {sourceKey}
                          </span>
                        </div>

                        <div className="toc-editor__item-actions">
                          <button
                            type="button"
                            onClick={() => handleToggleItemHidden(item)}
                            title={isHidden ? 'إظهار في الفهرس' : 'إخفاء من الفهرس'}
                            className={`toc-editor__item-btn ${
                              isHidden
                                ? 'toc-editor__item-btn--toggle-hidden'
                                : 'toc-editor__item-btn--toggle-active'
                            }`}
                          >
                            {isHidden ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>مخفي</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>ظاهر</span>
                              </>
                            )}
                          </button>

                          {(ov?.label !== undefined || ov?.hidden) && (
                            <button
                              type="button"
                              onClick={() => handleResetItem(item)}
                              title="استعادة الاسم الأصلي"
                              className="toc-editor__item-btn"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="toc-editor__item-input-wrap">
                        <input
                          type="text"
                          value={customLabel}
                          placeholder={`الاسم المعروض (الافتراضي: ${sourceKey})`}
                          onChange={(e) => handleLabelChange(item, e.target.value)}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className="toc-editor__preview">
              <h4 className="toc-editor__section-title">
                <Bookmark className="w-4 h-4" style={{ color: 'var(--theme-brand-600)' }} />
                معاينة الفهرس الحية (كما يظهر للزائر)
              </h4>

              <div className="toc-editor__preview-box">
                <div className="toc-editor__preview-header">
                  <Bookmark className="w-4 h-4" style={{ color: 'var(--theme-brand-600)' }} />
                  <span>فهرس</span>
                </div>

                {previewItems.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-4 text-center">
                    لا توجد أقسام ظاهرة حالياً في الفهرس.
                  </div>
                ) : (
                  <ul className="toc-editor__preview-list">
                    {previewItems.map((item) => (
                      <li
                        key={item.id}
                        className={`toc-editor__preview-item ${
                          item.level === 2
                            ? 'toc-editor__preview-item--h2'
                            : 'toc-editor__preview-item--h3'
                        }`}
                      >
                        <span className="toc-editor__preview-item-dot" />
                        <span>{item.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                className={`toc-editor__preview-status ${
                  isEnabled
                    ? 'toc-editor__preview-status--enabled'
                    : 'toc-editor__preview-status--disabled'
                }`}
              >
                {isEnabled ? (
                  <span>
                    <Check className="w-3.5 h-3.5 inline ms-1" />
                    الفهرس مفعل وسيظهر للزوار في صفحة المقال
                  </span>
                ) : (
                  <span>
                    <AlertCircle className="w-3.5 h-3.5 inline ms-1" />
                    الفهرس غير مفعّل (معاينة فقط — لن يظهر للزوار)
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TocEditor
