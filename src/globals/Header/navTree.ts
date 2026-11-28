import { siteConfig } from '@/config/site.config'
import type { Category, Header as HeaderType, Page, Post } from '@/payload-types'
import { audioArchiveHref, isAudioCategory } from '@/modules/audio/lib/isAudioCategory'
import { galleryArchiveHref, isGalleryCategory } from '@/modules/galleries/lib/isGalleryCategory'
import { isTweetsCategory, tweetsArchiveHref } from '@/modules/micro-posts/lib/isTweetsCategory'
import { getCategoryPath } from '@/core/utilities/getCategoryPath'

function categoryNavUrl(category: Category): string {
  if (siteConfig.features.modules.audio && isAudioCategory(category)) return audioArchiveHref()
  if (siteConfig.features.modules.galleries && isGalleryCategory(category)) return galleryArchiveHref()
  if (siteConfig.features.modules.microPosts && isTweetsCategory(category)) return tweetsArchiveHref()
  return getCategoryPath(category)
}

export type NavLinkData = {
  type?: 'custom' | 'reference' | null
  newTab?: boolean | null
  url?: string | null
  label?: string | null
  reference?: {
    relationTo: 'pages' | 'posts'
    value: Page | Post | string | number
  } | null
}

export type NavItem = {
  id: string
  label: string
  url?: string
  link?: NavLinkData
  children?: NavItem[]
  newTab?: boolean
}

function getCategoryId(category: number | Category): number | null {
  if (typeof category === 'number') return category
  if (category && typeof category === 'object' && typeof category.id === 'number')
    return category.id
  return null
}

function isUsableURL(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const url = value.trim()
  if (!url || url === '#') return false
  return (
    url.startsWith('/') ||
    url.startsWith('#') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('mailto:') ||
    url.startsWith('tel:')
  )
}

export function buildCategoryNavItems(
  selected: HeaderType['categories'],
  childrenByParentId: Map<number, Category[]>,
): NavItem[] {
  if (!selected?.length) return []

  return selected
    .map((cat, index) => {
      if (typeof cat !== 'object' || !cat) return null

      const parentId = getCategoryId(cat)
      const children =
        parentId != null
          ? (childrenByParentId.get(parentId) || []).map((child) => ({
              id: `category-child-${child.id}`,
              label: child.title,
              url: categoryNavUrl(child),
            }))
          : []

      return {
        id: `category-${cat.id ?? index}`,
        label: cat.title,
        url: categoryNavUrl(cat),
        children: children.length > 0 ? children : undefined,
      } satisfies NavItem
    })
    .filter(Boolean) as NavItem[]
}

function parseSubItem(
  sub: any,
  keySuffix: string,
  categoryById?: Map<number, Category>,
  childrenByParentId?: Map<number, Category[]>,
): NavItem | null {
  if (!sub) return null

  if (sub.type === 'category' || (!sub.type && sub.category)) {
    const cat = sub.category
    const catId = typeof cat === 'object' && cat ? cat.id : (typeof cat === 'number' ? cat : null)
    const catObj: Category | null =
      (typeof cat === 'object' && cat ? cat : (catId != null ? categoryById?.get(catId) : null)) ||
      null

    if (!catObj) {
      if (sub.label) {
        return {
          id: `sub-cat-${keySuffix}`,
          label: sub.label,
          url: '/',
          newTab: Boolean(sub.newTab),
        }
      }
      return null
    }

    const children: NavItem[] = []
    if (catId != null && childrenByParentId) {
      const autoChildren = childrenByParentId.get(catId) || []
      autoChildren.forEach((child) => {
        children.push({
          id: `sub-child-cat-${keySuffix}-${child.id}`,
          label: child.title,
          url: categoryNavUrl(child),
        })
      })
    }

    return {
      id: `sub-cat-${keySuffix}`,
      label: sub.label || catObj.title,
      url: categoryNavUrl(catObj),
      newTab: Boolean(sub.newTab),
      children: children.length > 0 ? children : undefined,
    }
  }

  if (sub.type === 'page' || (!sub.type && sub.page)) {
    const page = sub.page
    const pageObj: Page | null = typeof page === 'object' && page ? page : null
    if (!pageObj?.slug) return null
    return {
      id: `sub-page-${keySuffix}`,
      label: sub.label || pageObj.title,
      url: pageObj.slug === 'home' ? '/' : `/${pageObj.slug}`,
      newTab: Boolean(sub.newTab),
    }
  }

  if (sub.type === 'custom' || sub.customUrl) {
    if (!isUsableURL(sub.customUrl)) return null
    return {
      id: `sub-custom-${keySuffix}`,
      label: sub.label || 'رابط فرعي',
      url: sub.customUrl.trim(),
      newTab: Boolean(sub.newTab),
    }
  }

  if (sub.link?.label) {
    return {
      id: `sub-link-${keySuffix}`,
      label: sub.link.label,
      link: sub.link as NavLinkData,
    }
  }

  return null
}

function parseNavItem(
  rawItem: any,
  index: number,
  childrenByParentId: Map<number, Category[]>,
  categoryById?: Map<number, Category>,
): NavItem | null {
  if (!rawItem) return null

  // Category item type
  if (rawItem.type === 'category' || (!rawItem.type && rawItem.category)) {
    const cat = rawItem.category
    const catId = typeof cat === 'object' && cat ? cat.id : (typeof cat === 'number' ? cat : null)
    const catObj: Category | null =
      (typeof cat === 'object' && cat ? cat : (catId != null ? categoryById?.get(catId) : null)) ||
      null

    if (!catObj && !rawItem.label) return null

    const label = rawItem.label || catObj?.title || 'تصنيف'
    const url = catObj ? categoryNavUrl(catObj) : '/'

    const children: NavItem[] = []
    const mode = rawItem.subcategoriesMode || 'auto'

    if (mode === 'manual' && Array.isArray(rawItem.manualSubcategories)) {
      rawItem.manualSubcategories.forEach((subCat: any, subIdx: number) => {
        if (!subCat) return
        const subCatId =
          typeof subCat === 'object' && subCat
            ? subCat.id
            : typeof subCat === 'number'
              ? subCat
              : null
        const subCatObj: Category | null =
          (typeof subCat === 'object' && subCat
            ? subCat
            : subCatId != null
              ? categoryById?.get(subCatId)
              : null) || null
        if (!subCatObj) return
        children.push({
          id: `manual-subcat-${index}-${subCatObj.id ?? subIdx}`,
          label: subCatObj.title,
          url: categoryNavUrl(subCatObj),
        })
      })
    } else if (mode === 'auto' && catId != null) {
      const autoChildren = childrenByParentId.get(catId) || []
      autoChildren.forEach((child) => {
        children.push({
          id: `auto-subcat-${child.id}`,
          label: child.title,
          url: categoryNavUrl(child),
        })
      })
    }

    if (Array.isArray(rawItem.subItems)) {
      rawItem.subItems.forEach((sub: any, subIdx: number) => {
        const parsedSub = parseSubItem(sub, `${index}-${subIdx}`, categoryById, childrenByParentId)
        if (parsedSub) children.push(parsedSub)
      })
    }

    return {
      id: `nav-cat-${rawItem.id ?? index}`,
      label,
      url,
      newTab: Boolean(rawItem.newTab),
      children: children.length > 0 ? children : undefined,
    }
  }

  // Page item type
  if (rawItem.type === 'page' || (!rawItem.type && rawItem.page)) {
    const page = rawItem.page
    const pageObj: Page | null = typeof page === 'object' && page ? page : null
    if (!pageObj?.slug) return null
    const label = rawItem.label || pageObj.title
    const url = pageObj.slug === 'home' ? '/' : `/${pageObj.slug}`

    const children: NavItem[] = []
    if (Array.isArray(rawItem.subItems)) {
      rawItem.subItems.forEach((sub: any, subIdx: number) => {
        const parsedSub = parseSubItem(sub, `${index}-${subIdx}`, categoryById, childrenByParentId)
        if (parsedSub) children.push(parsedSub)
      })
    }

    return {
      id: `nav-page-${rawItem.id ?? index}`,
      label,
      url,
      newTab: Boolean(rawItem.newTab),
      children: children.length > 0 ? children : undefined,
    }
  }

  // Custom link item type
  if (rawItem.type === 'custom') {
    if (!isUsableURL(rawItem.customUrl)) return null
    const label = rawItem.label || 'رابط'
    const url = rawItem.customUrl.trim()

    const children: NavItem[] = []
    if (Array.isArray(rawItem.subItems)) {
      rawItem.subItems.forEach((sub: any, subIdx: number) => {
        const parsedSub = parseSubItem(sub, `${index}-${subIdx}`, categoryById, childrenByParentId)
        if (parsedSub) children.push(parsedSub)
      })
    }

    return {
      id: `nav-custom-${rawItem.id ?? index}`,
      label,
      url,
      newTab: Boolean(rawItem.newTab),
      children: children.length > 0 ? children : undefined,
    }
  }

  // Legacy link format
  if (rawItem.link) {
    const children =
      rawItem.subItems
        ?.map((sub: any, subIndex: number) => {
          if (!sub?.link?.label) return null
          return {
            id: `nav-sub-${rawItem.id ?? index}-${sub.id ?? subIndex}`,
            label: sub.link.label,
            link: sub.link as NavLinkData,
          } satisfies NavItem
        })
        .filter(Boolean) ?? []

    return {
      id: `nav-legacy-${rawItem.id ?? index}`,
      label: rawItem.link.label || `Link ${index + 1}`,
      link: rawItem.link as NavLinkData,
      children: children.length > 0 ? (children as NavItem[]) : undefined,
    }
  }

  return null
}

export function buildNavTree(
  header: HeaderType,
  childrenByParentId: Map<number, Category[]>,
  categoryById?: Map<number, Category>,
): NavItem[] {
  const items: NavItem[] = []

  const showHome = (header as unknown as { showHomeTab?: boolean | null }).showHomeTab !== false
  const homeLabel = (header as unknown as { homeLabel?: string | null }).homeLabel || 'البداية'

  if (showHome) {
    items.push({ id: 'home', label: homeLabel, url: '/' })
  }

  // Process custom configured nav items
  if (header.navItems?.length) {
    header.navItems.forEach((item, index) => {
      const parsed = parseNavItem(item, index, childrenByParentId, categoryById)
      if (parsed) items.push(parsed)
    })
  }

  // Fallback: If legacy displayCategories is true and legacy categories array has items
  if (
    header.displayCategories &&
    header.categories?.length &&
    (!header.navItems || header.navItems.length === 0)
  ) {
    items.push(...buildCategoryNavItems(header.categories, childrenByParentId))
  }

  if (items.length === 0) {
    return [{ id: 'home', label: homeLabel, url: '/' }]
  }

  return items
}
