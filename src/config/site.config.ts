export type SupportedLanguage = 'en' | 'ar'
export type TextDirection = 'ltr' | 'rtl'
export type PostSlugStrategy = 'title-slug' | 'date-id'
export type StorageMode = 's3-presigned' | 'r2-binding'

export interface SiteConfig {
  identity: {
    name: string
    shortName: string
    tagline: string
    domain: string
    defaultDescription: string
    supportEmail?: string
  }
  locale: {
    defaultLanguage: SupportedLanguage
    supportedLanguages: SupportedLanguage[]
    direction: TextDirection
    timezone: string
    enableHijriDates: boolean
    contentLocalization?: {
      locales: SupportedLanguage[]
      defaultLocale: SupportedLanguage
      fallback?: boolean
    }
  }
  branding: {
    primaryColor: string
    primaryHoverColor: string
    primaryDarkColor: string
    logoLightUrl: string
    logoDarkUrl: string
    iconUrl: string
    ogImageUrl: string
    themeColor: string
  }
  admin: {
    titleSuffix: string
    pwaEnabled: boolean
    mobileNavEnabled: boolean
  }
  features: {
    modules: {
      videos: boolean
      audio: boolean
      galleries: boolean
      books: boolean
      contentBundles: boolean
      microPosts: boolean
      arabicEditorial: boolean
    }
    postSlugStrategy: PostSlugStrategy
    enableCloudflareImageTransforms: boolean
    cloudflareTransformZone?: string
  }
  search: {
    enableArabicMorphology: boolean
    ignoredCategoryIds: string[]
    includePages?: boolean
  }
  storage?: {
    mode: StorageMode
    s3Prefix?: string
  }
  security?: {
    allowedOrigins?: string[]
  }
}

export const siteConfig: SiteConfig = {
  identity: {
    name: 'Payload Reusable Kit',
    shortName: 'Starter',
    tagline: 'Modular Content & Media Platform',
    domain: 'example.com',
    defaultDescription:
      'A modular Payload CMS + Next.js platform engineered for Cloudflare Workers, D1, and R2.',
  },
  locale: {
    defaultLanguage: 'en',
    supportedLanguages: ['en', 'ar'],
    direction: 'ltr',
    timezone: 'UTC',
    enableHijriDates: false,
  },
  branding: {
    primaryColor: '#18181b',
    primaryHoverColor: '#27272a',
    primaryDarkColor: '#fafafa',
    logoLightUrl: '/branding/logo-light.svg',
    logoDarkUrl: '/branding/logo-dark.svg',
    iconUrl: '/branding/icon.svg',
    ogImageUrl: '/branding/icon.svg',
    themeColor: '#ffffff',
  },
  admin: {
    titleSuffix: ' | Admin',
    pwaEnabled: true,
    mobileNavEnabled: true,
  },
  features: {
    modules: {
      videos: true,
      audio: true,
      galleries: true,
      books: true,
      contentBundles: true,
      microPosts: false,
      arabicEditorial: false,
    },
    postSlugStrategy: 'title-slug',
    enableCloudflareImageTransforms: false,
    cloudflareTransformZone: '',
  },
  search: {
    enableArabicMorphology: false,
    ignoredCategoryIds: [],
  },
  storage: {
    mode: 's3-presigned',
    s3Prefix: '',
  },
  security: {
    allowedOrigins: [],
  },
}
