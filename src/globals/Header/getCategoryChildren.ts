import type { Category, Header as HeaderType } from '@/payload-types'
import type { Payload } from 'payload'

export async function getCategoryChildrenMap(
  payload: Payload,
  header: HeaderType,
): Promise<Map<number, Category[]>> {
  const map = new Map<number, Category[]>()
  const parentIds = new Set<number>()

  if (header.displayCategories && header.categories?.length) {
    for (const cat of header.categories) {
      const id = typeof cat === 'object' && cat ? cat.id : cat
      if (typeof id === 'number') parentIds.add(id)
    }
  }

  if (header.navItems?.length) {
    for (const rawItem of header.navItems) {
      const item = rawItem as any
      // If item is a category and subcategoriesMode is auto or not set
      if ((item.type === 'category' || item.category) && item.subcategoriesMode !== 'none' && item.subcategoriesMode !== 'manual') {
        const catId = typeof item.category === 'object' && item.category ? item.category.id : item.category
        if (typeof catId === 'number') parentIds.add(catId)
      }
    }
  }

  if (parentIds.size === 0) return map

  const result = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 200,
    pagination: false,
    where: {
      parent: {
        in: Array.from(parentIds),
      },
    },
    sort: 'title',
  })

  for (const child of result.docs) {
    const parentId =
      typeof child.parent === 'object' && child.parent
        ? child.parent.id
        : typeof child.parent === 'number'
          ? child.parent
          : null

    if (parentId == null) continue

    const existing = map.get(parentId) || []
    existing.push(child)
    map.set(parentId, existing)
  }

  return map
}
