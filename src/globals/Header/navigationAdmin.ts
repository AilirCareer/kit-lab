import type {
  GlobalBeforeChangeHook,
  GlobalBeforeValidateHook,
  RelationshipFieldManyValidation,
  RelationshipFieldSingleValidation,
  TextFieldSingleValidation,
} from 'payload'

type NavigationRow = {
  type?: 'category' | 'custom' | 'page' | null
  category?: unknown
  page?: unknown
  customUrl?: string | null
  subcategoriesMode?: 'auto' | 'manual' | 'none' | null
  manualSubcategories?: unknown[] | null
  subItems?: NavigationRow[] | null
}

type ValidationOptions = {
  siblingData?: NavigationRow
}

function relationID(value: unknown): number | string | null {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return null
}

function hasRelation(value: unknown): boolean {
  return relationID(value) !== null
}

function isUsableURL(value: unknown): boolean {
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

export const validateCategoryTarget = ((value: unknown, options: ValidationOptions) => {
  if (options.siblingData?.type !== 'category') return true
  return hasRelation(value) || 'اختر تصنيفاً لهذا العنصر.'
}) as RelationshipFieldSingleValidation

export const validatePageTarget = ((value: unknown, options: ValidationOptions) => {
  if (options.siblingData?.type !== 'page') return true
  return hasRelation(value) || 'اختر صفحة لهذا العنصر.'
}) as RelationshipFieldSingleValidation

export const validateCustomURL = ((value: unknown, options: ValidationOptions) => {
  if (options.siblingData?.type !== 'custom') return true
  return isUsableURL(value) || 'أدخل رابطاً صالحاً، مثل /about أو https://example.com.'
}) as TextFieldSingleValidation

export const validateManualSubcategories = ((value: unknown, options: ValidationOptions) => {
  const row = options.siblingData
  if (row?.type !== 'category' || row.subcategoriesMode !== 'manual') return true
  return (Array.isArray(value) && value.length > 0) || 'اختر تصنيفاً فرعياً واحداً على الأقل.'
}) as RelationshipFieldManyValidation

function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : []
}

function normalizeSubItem(item: NavigationRow): NavigationRow {
  const type = item.type || 'category'

  if (type === 'category') {
    return {
      ...item,
      type,
      page: null,
      customUrl: null,
      subcategoriesMode: null,
      manualSubcategories: [],
      subItems: [],
    }
  }

  if (type === 'page') {
    return {
      ...item,
      type,
      category: null,
      customUrl: null,
      subcategoriesMode: null,
      manualSubcategories: [],
      subItems: [],
    }
  }

  return {
    ...item,
    type: 'custom',
    category: null,
    page: null,
    customUrl: item.customUrl?.trim() || null,
    subcategoriesMode: null,
    manualSubcategories: [],
    subItems: [],
  }
}

function normalizeNavRows(rows: NavigationRow[]): NavigationRow[] {
  return rows.map((row) => {
    const type = row.type || 'category'
    const normalizedSubItems = asArray(row.subItems).map(normalizeSubItem)

    if (type === 'category') {
      const mode = row.subcategoriesMode || 'auto'
      return {
        ...row,
        type,
        page: null,
        customUrl: null,
        subcategoriesMode: mode,
        manualSubcategories: mode === 'manual' ? asArray(row.manualSubcategories) : [],
        subItems: mode === 'manual' ? normalizedSubItems : [],
      }
    }

    if (type === 'page') {
      return {
        ...row,
        type,
        category: null,
        customUrl: null,
        subcategoriesMode: null,
        manualSubcategories: [],
        subItems: normalizedSubItems,
      }
    }

    return {
      ...row,
      type: 'custom',
      category: null,
      page: null,
      customUrl: row.customUrl?.trim() || null,
      subcategoriesMode: null,
      manualSubcategories: [],
      subItems: normalizedSubItems,
    }
  })
}

export const normalizeHeaderNavigation: GlobalBeforeValidateHook = ({ data }) => {
  if (!data || !Array.isArray(data.navItems)) return data
  data.navItems = normalizeNavRows(data.navItems as NavigationRow[])
  return data
}

export const filterManualSubcategories: GlobalBeforeChangeHook = async ({ data, req }) => {
  if (!data || !Array.isArray(data.navItems)) return data

  const rows = data.navItems as NavigationRow[]
  const manualIDs = new Set<number | string>()

  for (const row of rows) {
    if (row.type !== 'category' || row.subcategoriesMode !== 'manual') continue
    for (const value of row.manualSubcategories || []) {
      const id = relationID(value)
      if (id !== null) manualIDs.add(id)
    }
  }

  if (manualIDs.size === 0) return data

  const result = await req.payload.find({
    collection: 'categories',
    depth: 0,
    limit: Math.min(manualIDs.size, 200),
    overrideAccess: true,
    select: {
      parent: true,
    },
    where: {
      id: {
        in: [...manualIDs],
      },
    },
  })

  const parentByID = new Map<string, string | null>()
  for (const category of result.docs) {
    const parentID = relationID(category.parent)
    parentByID.set(String(category.id), parentID === null ? null : String(parentID))
  }

  data.navItems = rows.map((row) => {
    if (row.type !== 'category' || row.subcategoriesMode !== 'manual') return row
    const parentID = relationID(row.category)
    if (parentID === null) {
      return { ...row, manualSubcategories: [] }
    }

    return {
      ...row,
      manualSubcategories: (row.manualSubcategories || []).filter((value) => {
        const id = relationID(value)
        return id !== null && parentByID.get(String(id)) === String(parentID)
      }),
    }
  })

  return data
}
