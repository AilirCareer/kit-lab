'use client'

import React, { useState } from 'react'
import { useAllFormFields, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Info,
  Share2,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import './index.scss'

const MAX_TITLE_LEN = 60
const MAX_DESC_LEN = 160

export const SeoLivePreview: React.FC = () => {
  const [fields] = useAllFormFields()
  const dispatch = useFormFields(([_, d]) => d)
  const docInfo = useDocumentInfo()
  const [activeTab, setActiveTab] = useState<'google' | 'social'>('google')

  const siteName = siteConfig.identity.name
  const siteDomain = siteConfig.identity.domain
  const faviconGlyph = siteConfig.identity.shortName.charAt(0).toUpperCase() || 'P'

  const rawPostTitle = (fields?.title?.value as string) || ''
  const rawMetaTitle = (fields?.['meta.title']?.value as string) || ''
  const rawMetaDesc = (fields?.['meta.description']?.value as string) || ''
  const slug = (fields?.slug?.value as string) || (docInfo?.initialData?.slug as string) || ''

  const effectiveTitle = rawMetaTitle || rawPostTitle || tLabel('Post Title', 'عنوان المقال / الخبر')
  const displayTitleWithSite = effectiveTitle.includes(siteName)
    ? effectiveTitle
    : `${effectiveTitle} | ${siteName}`

  const effectiveDesc = rawMetaDesc || siteConfig.identity.defaultDescription
  const displayUrl = `https://${siteDomain}/posts/${slug || 'post-slug'}`

  const metaImageVal = fields?.['meta.image']?.value || docInfo?.initialData?.meta?.image
  const heroImageVal = fields?.heroImage?.value || docInfo?.initialData?.heroImage

  const activeMedia =
    (typeof metaImageVal === 'object' && metaImageVal !== null ? metaImageVal : null) ||
    (typeof heroImageVal === 'object' && heroImageVal !== null ? heroImageVal : null)

  let imageUrl: string | null = null
  if (activeMedia) {
    const source =
      activeMedia.url ||
      activeMedia.sizes?.og?.url ||
      activeMedia.sizes?.large?.url ||
      (activeMedia.filename ? `/api/media/file/${activeMedia.filename}` : null)
    imageUrl = source ? getMediaUrl(source, null, mediaImagePresets.og) : null
  }

  const titleCharCount = (rawMetaTitle || rawPostTitle).length
  const descCharCount = rawMetaDesc.length

  const isTitleTruncatedInGoogle = displayTitleWithSite.length > 65
  const googleDisplayTitle = isTitleTruncatedInGoogle
    ? displayTitleWithSite.slice(0, 62).trim() + '...'
    : displayTitleWithSite

  const isDescTruncatedInGoogle = effectiveDesc.length > 165
  const googleDisplayDesc = isDescTruncatedInGoogle
    ? effectiveDesc.slice(0, 160).trim() + '...'
    : effectiveDesc

  const hasBasmalaInDesc =
    siteConfig.features.modules.arabicEditorial &&
    (rawMetaDesc.startsWith('بسم الله') || rawMetaDesc.includes('بسم الله الرحمن الرحيم'))

  const generateSuggestedTitle = () => {
    const base = rawPostTitle || rawMetaTitle
    if (!base || base.length <= MAX_TITLE_LEN) return base

    const words = base.split(' ')
    let candidate = ''
    for (const word of words) {
      if ((candidate ? `${candidate} ${word}` : word).length <= 55) {
        candidate = candidate ? `${candidate} ${word}` : word
      } else {
        break
      }
    }
    return candidate || base.slice(0, 55)
  }

  const suggestedTitle = generateSuggestedTitle()

  const cleanBasmalaFromDesc = () =>
    rawMetaDesc
      .replace(/^بسم\s+الله\s+الرحمن\s+الرحيم[:\s،-]*/i, '')
      .replace(/^بسم\s+الله[:\s،-]*/i, '')
      .trim()

  const handleApplySuggestedTitle = () => {
    if (dispatch && suggestedTitle) {
      dispatch({ type: 'UPDATE', path: 'meta.title', value: suggestedTitle })
    }
  }

  const handleApplyCleanDesc = () => {
    if (dispatch) {
      dispatch({ type: 'UPDATE', path: 'meta.description', value: cleanBasmalaFromDesc() })
    }
  }

  let score = 100
  if (titleCharCount > 65) score -= 20
  else if (titleCharCount < 30 && titleCharCount > 0) score -= 10
  else if (titleCharCount === 0) score -= 30

  if (hasBasmalaInDesc) score -= 10
  if (descCharCount > 165) score -= 15
  if (!imageUrl && !heroImageVal) score -= 15

  const scoreColor = score >= 85 ? 'green' : score >= 65 ? 'yellow' : 'red'
  const scoreLabel =
    score >= 85
      ? tLabel('Great SEO readiness', 'جاهز للنشر وممتاز')
      : score >= 65
        ? tLabel('Needs minor improvements', 'يحتاج تحسينات بسيطة')
        : tLabel('Needs attention', 'بحاجة إلى مراجعة')

  const titleBarColor =
    titleCharCount > 65 ? 'red' : titleCharCount >= 30 ? 'green' : 'yellow'
  const descBarColor =
    descCharCount > 165 ? 'red' : descCharCount >= 80 ? 'green' : 'yellow'

  return (
    <div className="seo-live-preview">
      <div className="seo-live-preview__score-card">
        <div className="seo-live-preview__score-card-right">
          <div
            className={`seo-live-preview__score-card-badge seo-live-preview__score-card-badge--${scoreColor}`}
          >
            {score}%
          </div>
          <div className="seo-live-preview__score-card-info">
            <h3>{tLabel('Search & Social Readiness', 'جاهزية المقال لمحركات البحث والمشاركة')}</h3>
            <p>
              {tLabel(
                'Live preview of how this entry renders on search engines and social share cards.',
                'معاينة مباشرة لظهور المقال في محركات البحث وبطاقات التواصل الاجتماعي.',
              )}
            </p>
          </div>
        </div>

        <div
          className={`seo-live-preview__score-card-status seo-live-preview__score-card-status--${scoreColor}`}
        >
          {scoreLabel}
        </div>
      </div>

      <div className="seo-live-preview__audit-list">
        <div
          className={`seo-live-preview__audit-item seo-live-preview__audit-item--${
            titleCharCount > 65 ? 'yellow' : titleCharCount >= 30 ? 'green' : 'red'
          }`}
        >
          {titleCharCount > 65 ? (
            <AlertTriangle size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--yellow" />
          ) : titleCharCount >= 30 ? (
            <CheckCircle2 size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--green" />
          ) : (
            <AlertTriangle size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--red" />
          )}

          <div className="seo-live-preview__audit-item-content">
            <div className="seo-live-preview__audit-item-content-header">
              <h4 className="seo-live-preview__audit-item-content-title">
                {titleCharCount > 65
                  ? tLabel(
                      `Title is long (${titleCharCount} chars) — may truncate`,
                      `العنوان طويل جداً (${titleCharCount} حرف) — سيتم قصه في نتائج البحث`,
                    )
                  : titleCharCount >= 30
                    ? tLabel(
                        `Optimal title length (${titleCharCount} chars)`,
                        `طول العنوان مثالي (${titleCharCount} حرف)`,
                      )
                    : tLabel('Title is short', 'العنوان قصير جداً')}
              </h4>

              {titleCharCount > 65 && suggestedTitle && (
                <button
                  type="button"
                  className="seo-live-preview__audit-item-btn"
                  onClick={handleApplySuggestedTitle}
                >
                  <Wand2 size={13} />
                  <span>
                    {tLabel(
                      `Apply concise title (${suggestedTitle.length} chars)`,
                      `تطبيق اقتراح مختصر (${suggestedTitle.length} حرف)`,
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div
          className={`seo-live-preview__audit-item seo-live-preview__audit-item--${
            hasBasmalaInDesc ? 'yellow' : descCharCount > 165 ? 'yellow' : 'green'
          }`}
        >
          {hasBasmalaInDesc ? (
            <Sparkles size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--yellow" />
          ) : descCharCount > 165 ? (
            <AlertTriangle size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--yellow" />
          ) : (
            <CheckCircle2 size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--green" />
          )}

          <div className="seo-live-preview__audit-item-content">
            <div className="seo-live-preview__audit-item-content-header">
              <h4 className="seo-live-preview__audit-item-content-title">
                {hasBasmalaInDesc
                  ? 'ملاحظة تحريرية: الوصف يبدأ بالبسملة'
                  : descCharCount > 165
                    ? tLabel(
                        `Description is long (${descCharCount} chars)`,
                        `الوصف طويل (${descCharCount} حرف)`,
                      )
                    : descCharCount > 0
                      ? tLabel(
                          `Custom description length OK (${descCharCount} chars)`,
                          `الوصف مخصص ومناسب (${descCharCount} حرف)`,
                        )
                      : tLabel('Auto-excerpt fallback active', 'الوصف تلقائي من محتوى المقال')}
              </h4>

              {hasBasmalaInDesc && (
                <button
                  type="button"
                  className="seo-live-preview__audit-item-btn"
                  onClick={handleApplyCleanDesc}
                >
                  <Wand2 size={13} />
                  <span>تنظيف والبدء بالمحتوى مباشرة</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div
          className={`seo-live-preview__audit-item seo-live-preview__audit-item--${
            imageUrl || heroImageVal ? 'green' : 'yellow'
          }`}
        >
          {imageUrl || heroImageVal ? (
            <CheckCircle2 size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--green" />
          ) : (
            <AlertTriangle size={20} className="seo-live-preview__audit-item-icon seo-live-preview__audit-item-icon--yellow" />
          )}

          <div className="seo-live-preview__audit-item-content">
            <h4 className="seo-live-preview__audit-item-content-title">
              {metaImageVal
                ? tLabel('Custom social image set', 'صورة مشاركة مخصصة متوفرة')
                : heroImageVal
                  ? tLabel('Featured image linked for social preview', 'تم ربط صورة المقال البارزة تلقائياً')
                  : tLabel('No featured image selected', 'تنبيه: لا توجد صورة بارزة للمقال')}
            </h4>
          </div>
        </div>
      </div>

      <div className="seo-live-preview__bars">
        <div className="seo-live-preview__bar-card">
          <div className="seo-live-preview__bar-card-header">
            <span className="seo-live-preview__bar-card-label">
              {tLabel('SEO Title Length:', 'طول العنوان لمحركات البحث:')}
            </span>
            <span className="seo-live-preview__bar-card-count">
              {titleCharCount} / {MAX_TITLE_LEN}
            </span>
          </div>
          <div className="seo-live-preview__bar-card-track">
            <div
              className={`seo-live-preview__bar-card-fill seo-live-preview__bar-card-fill--${titleBarColor}`}
              style={{ width: `${Math.min((titleCharCount / MAX_TITLE_LEN) * 100, 100)}%` }}
            />
          </div>
        </div>

        <div className="seo-live-preview__bar-card">
          <div className="seo-live-preview__bar-card-header">
            <span className="seo-live-preview__bar-card-label">
              {tLabel('Meta Description Length:', 'طول مقتطف الوصف:')}
            </span>
            <span className="seo-live-preview__bar-card-count">
              {descCharCount} / {MAX_DESC_LEN}
            </span>
          </div>
          <div className="seo-live-preview__bar-card-track">
            <div
              className={`seo-live-preview__bar-card-fill seo-live-preview__bar-card-fill--${descBarColor}`}
              style={{ width: `${Math.min((descCharCount / MAX_DESC_LEN) * 100, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="seo-live-preview__box">
        <div className="seo-live-preview__header">
          <h4 className="seo-live-preview__title">
            <Info size={16} />
            <span>{tLabel('Live Preview', 'المعاينة الفورية المباشرة')}</span>
          </h4>

          <div className="seo-live-preview__tabs">
            <button
              type="button"
              className={`seo-live-preview__tab-btn ${
                activeTab === 'google' ? 'seo-live-preview__tab-btn--active' : ''
              }`}
              onClick={() => setActiveTab('google')}
            >
              <Globe size={15} />
              <span>{tLabel('Search Engine', 'نتائج بحث غوغل')}</span>
            </button>
            <button
              type="button"
              className={`seo-live-preview__tab-btn ${
                activeTab === 'social' ? 'seo-live-preview__tab-btn--active' : ''
              }`}
              onClick={() => setActiveTab('social')}
            >
              <Share2 size={15} />
              <span>{tLabel('Social Card', 'بطاقة المشاركة الاجتماعية')}</span>
            </button>
          </div>
        </div>

        <div className="seo-live-preview__body">
          {activeTab === 'google' ? (
            <div className="seo-live-preview__google-card">
              <div className="seo-live-preview__google-card-meta">
                <div className="seo-live-preview__google-card-favicon">{faviconGlyph}</div>
                <div className="seo-live-preview__google-card-source">
                  <span className="seo-live-preview__google-card-sitename">{siteName}</span>
                  <span className="seo-live-preview__google-card-url">{displayUrl}</span>
                </div>
              </div>

              <h3 className="seo-live-preview__google-card-headline">{googleDisplayTitle}</h3>
              <p className="seo-live-preview__google-card-desc">{googleDisplayDesc}</p>
            </div>
          ) : (
            <div className="seo-live-preview__social-card">
              <div className="seo-live-preview__social-card-media">
                {imageUrl ? (
                  <img src={imageUrl} alt={effectiveTitle} />
                ) : (
                  <div className="seo-live-preview__social-card-media-fallback">
                    <ImageIcon size={32} />
                    <span>
                      {tLabel(
                        'Featured image preview appears here',
                        'تظهر الصورة البارزة للمقال تلقائياً هنا',
                      )}
                    </span>
                  </div>
                )}
              </div>
              <div className="seo-live-preview__social-card-content">
                <div className="seo-live-preview__social-card-domain">{siteDomain}</div>
                <h4 className="seo-live-preview__social-card-title">{effectiveTitle}</h4>
                <p className="seo-live-preview__social-card-desc">{effectiveDesc}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SeoLivePreview
