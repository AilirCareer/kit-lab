import type { Metadata } from 'next'
import { siteConfig } from '@/config/site.config'
import type { Category, Config, Media, Page, Post } from '@/payload-types'
import { sanitizeText } from '@/core/search/sanitizeText'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'
import { encodePostPath } from '@/core/utilities/postPath'
import { getServerSideURL } from '@/core/utilities/getURL'
import { mergeOpenGraph } from './mergeOpenGraph'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()
  let url = `${serverUrl}${siteConfig.branding.ogImageUrl}`

  if (image && typeof image === 'object' && 'url' in image) {
    const imageWithSizes = image as Media & { sizes?: { og?: { url?: string | null } } }
    const source = image.url || imageWithSizes.sizes?.og?.url
    const transformed = source ? getMediaUrl(source, image.updatedAt, mediaImagePresets.og) : ''
    if (transformed) url = transformed
  }

  return url
}

type MetaFields = {
  title?: string | null
  description?: string | null
  image?: Media | Config['db']['defaultIDType'] | null
}

type MetaDoc =
  | (Partial<Page> | Partial<Post> | Partial<Category> | Record<string, any>) & {
      meta?: MetaFields | null
    }
  | null

function getDocTitle(doc: MetaDoc): string | undefined {
  if (!doc) return undefined
  if ('meta' in doc && doc.meta && typeof doc.meta === 'object' && doc.meta.title) {
    return String(doc.meta.title)
  }
  if ('title' in doc && doc.title) return String(doc.title)
  return undefined
}

function getDocDescription(doc: MetaDoc): string | undefined {
  if (!doc) return undefined
  if ('meta' in doc && doc.meta && typeof doc.meta === 'object' && doc.meta.description) {
    return sanitizeText(String(doc.meta.description))
  }
  if ('description' in doc && typeof doc.description === 'string') {
    return sanitizeText(doc.description)
  }
  return undefined
}

function getDocImage(doc: MetaDoc) {
  if (!doc) return null
  if ('meta' in doc && doc.meta && typeof doc.meta === 'object' && doc.meta.image) {
    return doc.meta.image as Media | Config['db']['defaultIDType'] | null | undefined
  }
  if ('coverImage' in doc && doc.coverImage) {
    return doc.coverImage as Media | Config['db']['defaultIDType'] | null | undefined
  }
  if ('thumbnail' in doc && doc.thumbnail) {
    return doc.thumbnail as Media | Config['db']['defaultIDType'] | null | undefined
  }
  if ('heroImage' in doc && doc.heroImage) {
    return doc.heroImage as Media | Config['db']['defaultIDType'] | null | undefined
  }
  return null
}

function getDocPath(doc: MetaDoc): string {
  if (!doc) return '/'

  if ('breadcrumbs' in doc) {
    return getCategoryPath(doc as Category)
  }

  if ('libraryCategories' in doc || 'bookFile' in doc || 'coverImage' in doc) {
    if ('totalEpisodes' in doc || 'displayOrder' in doc) {
      if ('libraryCategories' in doc || 'bookFile' in doc) {
        return doc.slug ? `/books/${doc.slug}` : '/books'
      }
      return doc.slug ? `/videos/series/${doc.slug}` : '/videos'
    }
    return doc.slug ? `/books/${doc.slug}` : '/books'
  }

  if ('videoFile' in doc || 'externalVideoUrl' in doc || 'hlsStream' in doc) {
    return doc.slug ? `/videos/${doc.slug}` : '/videos'
  }

  if ('audioFile' in doc) {
    return doc.slug ? `/audio/${doc.slug}` : '/audio'
  }

  if ('photos' in doc || 'coverageType' in doc) {
    return doc.slug ? `/galleries/${doc.slug}` : '/galleries'
  }

  if ('content' in doc && doc.slug) {
    return `/posts/${encodePostPath(String(doc.slug))}`
  }

  if (doc.slug) {
    if (Array.isArray(doc.slug)) return `/${doc.slug.join('/')}`
    return doc.slug === 'home' ? '/' : `/${doc.slug}`
  }

  return '/'
}

export const generateMeta = async (args: { doc: MetaDoc }): Promise<Metadata> => {
  const { doc } = args
  const siteTitle = siteConfig.identity.name
  const defaultDesc = siteConfig.identity.defaultDescription

  const ogImage = getImageURL(getDocImage(doc))
  const titleBase = getDocTitle(doc)
  const isHome =
    !titleBase ||
    titleBase === 'Home' ||
    titleBase === 'home' ||
    titleBase === 'الرئيسية' ||
    titleBase.includes(siteTitle)

  const pageTitle = isHome ? siteTitle : titleBase
  const ogTitle = isHome ? siteTitle : `${titleBase} | ${siteTitle}`
  const description = getDocDescription(doc) || defaultDesc
  const path = getDocPath(doc)
  const serverUrl = getServerSideURL()

  return {
    description,
    openGraph: mergeOpenGraph({
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
      siteName: siteTitle,
      title: ogTitle,
      url: `${serverUrl}${path}`,
    }),
    twitter: {
      card: 'summary_large_image',
      description,
      images: ogImage ? [ogImage] : undefined,
      title: ogTitle,
    },
    title: isHome ? { absolute: siteTitle } : pageTitle,
  }
}
