import type { CollectionConfig, Config, Endpoint, Field, GlobalConfig } from 'payload'
import type { BeforeSync } from '@payloadcms/plugin-search/types'
import type {
  GenerateDescription,
  GenerateImage,
  GenerateTitle,
  GenerateURL,
} from '@payloadcms/plugin-seo/types'
import { Categories } from '@/collections/Categories'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { Users } from '@/collections/Users'
import { Footer } from '@/globals/Footer/config'
import { Header } from '@/globals/Header/config'

export interface SiteSchemaRegistration {
  collections: CollectionConfig[]
  adminUserSlug?: string
  globals: GlobalConfig[]
  endpoints?: Endpoint[]
  /** Override or extend search-indexed collections. If searchCollections is set, it replaces the default ['posts', 'pages', ...modules] list; extraSearchCollections appends to it. */
  searchCollections?: string[]
  extraSearchCollections?: string[]
  extraRedirectCollections?: string[]
  /** Set false on live sites whose D1 DB does not include form-builder tables (default true) */
  enableFormBuilder?: boolean
  /** Set false if a site does not use nestedDocsPlugin on categories (default true) */
  enableNestedCategories?: boolean
  /** Controls searchPlugin schema & sync behavior so live D1 search tables are never altered unexpectedly */
  searchConfig?: {
    mode?: 'core' | 'default' | 'custom'
    customFields?: Field[]
    beforeSync?: BeforeSync
    enableSkipSync?: boolean
  }
  seoOverrides?: {
    generateTitle?: GenerateTitle<any>
    generateURL?: GenerateURL<any>
    generateDescription?: GenerateDescription<any>
    generateImage?: GenerateImage<any>
  }
  adminComponents?: {
    logo?: string
    icon?: string
    beforeDashboard?: string[]
    beforeLogin?: string[]
    afterLogin?: string[]
    views?: NonNullable<NonNullable<Config['admin']>['components']>['views']
  }
}

export const siteSchema: SiteSchemaRegistration = {
  collections: [Pages, Posts, Categories, Media, Users],
  adminUserSlug: Users.slug,
  globals: [Header, Footer],
  endpoints: [],
  extraSearchCollections: [],
  extraRedirectCollections: [],
  enableFormBuilder: true,
  enableNestedCategories: true,
}
