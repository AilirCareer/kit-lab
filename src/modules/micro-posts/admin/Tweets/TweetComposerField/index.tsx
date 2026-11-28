'use client'

import React, { useCallback, useMemo } from 'react'
import { FieldError, useField } from '@payloadcms/ui'
import type { TextareaFieldClientComponent } from 'payload'
import { Copy, Quote, Trash2, Check, Twitter } from 'lucide-react'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'

export const TweetComposerField: TextareaFieldClientComponent = ({
  field,
  path,
  readOnly,
}) => {
  const fieldPath = path || field.name
  const { value, setValue, showError } = useField<string>({ path: fieldPath })
  const [copied, setCopied] = React.useState(false)

  const textValue = (value as string) || ''

  const stats = useMemo(() => {
    const chars = textValue.length
    const clean = textValue.trim().replace(/\s+/g, ' ')
    const words = clean ? clean.split(' ').length : 0
    return { chars, words }
  }, [textValue])

  const handleWrapQuotes = useCallback(() => {
    if (!textValue) return
    const trimmed = textValue.trim()
    if (trimmed.startsWith('«') && trimmed.endsWith('»')) {
      setValue(trimmed.slice(1, -1).trim())
    } else {
      setValue(`«${trimmed}»`)
    }
  }, [textValue, setValue])

  const handleCopy = useCallback(() => {
    if (!textValue) return
    navigator.clipboard.writeText(textValue)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [textValue])

  const handleClear = useCallback(() => {
    if (window.confirm('هل أنت متأكد من رغبتك في مسح نص التدوينة؟')) {
      setValue('')
    }
  }, [setValue])

  return (
    <div className="tweet-composer-field">
      <div className="tweet-composer-field__header">
        <label className="tweet-composer-field__label">
          {field.label ? String(field.label) : 'نص التدوينة / التغريدة'}
          {field.required && <span className="tweet-composer-field__required">*</span>}
        </label>
        
        <div className="tweet-composer-field__metrics">
          <span className="tweet-composer-field__metric-chip">
            <strong>{stats.chars}</strong> حرف
          </span>
          <span className="tweet-composer-field__metric-chip">
            <strong>{stats.words}</strong> كلمة
          </span>
        </div>
      </div>

      <FieldError path={fieldPath} showError={showError} />

      <div
        className={`tweet-composer-field__editor-wrap${
          showError ? ' tweet-composer-field__editor-wrap--error' : ''
        }`}
      >
        <textarea
          className="tweet-composer-field__textarea"
          value={textValue}
          onChange={(e) => setValue(e.target.value)}
          placeholder="اكتب أو الصق نص التدوينة هنا..."
          rows={field.admin?.rows || 5}
          disabled={readOnly}
          dir="rtl"
        />

        <div className="tweet-composer-field__toolbar">
          <div className="tweet-composer-field__tool-group">
            <button
              type="button"
              className="tweet-composer-field__tool-btn"
              onClick={handleWrapQuotes}
              title="إضافة / إزالة علامات الاقتباس « »"
            >
              <Quote size={14} />
              <span>أقواس « »</span>
            </button>
            <button
              type="button"
              className="tweet-composer-field__tool-btn"
              onClick={handleCopy}
              title="نسخ نص التدوينة إلى الحافظة"
            >
              {copied ? <Check size={14} color="#059669" /> : <Copy size={14} />}
              <span>{copied ? 'تم النسخ' : 'نسخ النص'}</span>
            </button>
          </div>

          {textValue && !readOnly && (
            <button
              type="button"
              className="tweet-composer-field__tool-btn tweet-composer-field__tool-btn--danger"
              onClick={handleClear}
              title="مسح النص بالكامل"
            >
              <Trash2 size={14} />
              <span>مسح</span>
            </button>
          )}
        </div>
      </div>

      {field.admin?.description && (
        <p className="tweet-composer-field__description">
          {String(field.admin.description)}
        </p>
      )}

      {/* Live Preview Card */}
      {textValue && (
        <div className="tweet-composer-field__preview">
          <div className="tweet-composer-field__preview-header">
            <div className="tweet-composer-field__preview-avatar">
              {siteConfig.identity.shortName.charAt(0).toUpperCase()}
            </div>
            <div className="tweet-composer-field__preview-author">
              <span className="tweet-composer-field__preview-name">{siteConfig.identity.name}</span>
              <span className="tweet-composer-field__preview-handle">
                @{siteConfig.identity.shortName.toLowerCase()}
              </span>
            </div>
            <div className="tweet-composer-field__preview-badge">
              <Twitter size={14} />
              <span>{tLabel('Live Preview', 'معاينة فورية')}</span>
            </div>
          </div>
          <div className="tweet-composer-field__preview-body">
            {textValue}
          </div>
        </div>
      )}
    </div>
  )
}

export default TweetComposerField
