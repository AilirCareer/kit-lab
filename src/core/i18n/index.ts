import { ar } from 'payload/i18n/ar'
import { en } from 'payload/i18n/en'
import { siteConfig, type SupportedLanguage } from '@/config/site.config'
import { adminArabicTranslations } from './ar'

const LANGUAGE_PACKS = {
  ar,
  en,
} as const

export function getPayloadI18nConfig() {
  const supportedEntries = siteConfig.locale.supportedLanguages.map((lang: SupportedLanguage) => [
    lang,
    LANGUAGE_PACKS[lang],
  ])

  return {
    supportedLanguages: Object.fromEntries(supportedEntries),
    fallbackLanguage: siteConfig.locale.defaultLanguage,
    translations: siteConfig.locale.supportedLanguages.includes('ar')
      ? {
          ar: adminArabicTranslations as any,
        }
      : undefined,
  }
}

export function isRtlLocale(): boolean {
  return siteConfig.locale.direction === 'rtl'
}

export function tLabel<T>(enText: T, arText: T): T {
  return siteConfig.locale.defaultLanguage === 'ar' ? arText : enText
}
