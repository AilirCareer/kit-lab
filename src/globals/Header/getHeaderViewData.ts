import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { unstable_cache } from 'next/cache'

import { getCachedGlobal } from '@/core/utilities/getGlobals'
import { getCategoryChildrenMap } from './getCategoryChildren'
import { buildNavTree, type NavItem } from './navTree'
import type { Category, Header as HeaderType } from '@/payload-types'

export type HeaderViewData = {
  data: HeaderType
  navItems: NavItem[]
}

export async function getHeaderViewData(): Promise<HeaderViewData> {
  try {
    const payload = await getPayload({ config: configPromise })
    const headerData = (await payload.findGlobal({ slug: 'header', depth: 3 })) as unknown as HeaderType

    // Fetch all categories once to build robust lookup map
    const allCategories = await payload.find({
      collection: 'categories',
      depth: 1,
      limit: 200,
      pagination: false,
    })

    const categoryById = new Map<number, Category>()
    const childrenMap = new Map<number, Category[]>()

    for (const cat of allCategories.docs) {
      categoryById.set(cat.id, cat)

      const parentId =
        typeof cat.parent === 'object' && cat.parent
          ? cat.parent.id
          : typeof cat.parent === 'number'
            ? cat.parent
            : null

      if (parentId != null) {
        const list = childrenMap.get(parentId) || []
        list.push(cat)
        childrenMap.set(parentId, list)
      }
    }

    const preferredSlugOrder = ['pdros', 'pmo', 'des', 'pfp', 'mo', 'dros']

    for (const [, list] of childrenMap.entries()) {
      list.sort((a, b) => {
        const idxA = preferredSlugOrder.indexOf(a.slug || '')
        const idxB = preferredSlugOrder.indexOf(b.slug || '')
        if (idxA !== -1 && idxB !== -1) return idxA - idxB
        if (idxA !== -1) return -1
        if (idxB !== -1) return 1
        return (a.title || '').localeCompare(b.title || '', 'ar')
      })
    }

    const navItems = buildNavTree(headerData, childrenMap, categoryById)

    return {
      data: headerData,
      navItems,
    }
  } catch (error: any) {
    console.error('Failed to load header global; using fallback navigation.', error?.message || error, error?.stack)
    return {
      data: {
        id: 0,
        showHomeTab: true,
        homeLabel: 'البداية',
      } as HeaderType,
      navItems: [{ id: 'home', label: 'البداية', url: '/' }],
    }
  }
}

export const getCachedHeaderViewData = () =>
  unstable_cache(async () => getHeaderViewData(), ['header-view-data'], {
    tags: ['global_header'],
  })
