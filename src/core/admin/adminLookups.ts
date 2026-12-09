export type CategoryDoc = {
  id: number
  title: string
  slug?: string | null
  parent?: number | { id: number } | null
  breadcrumbs?: { label?: string | null }[] | null
}

type PageDoc = {
  id: number
  title?: string | null
}

const CACHE_MS = 30_000
let categoriesCache: { at: number; promise: Promise<CategoryDoc[]> } | null = null
let pagesCache: { at: number; promise: Promise<PageDoc[]> } | null = null

export function relationToId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value !== '' && !Number.isNaN(Number(value))) {
    return Number(value)
  }
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    if (typeof id === 'number') return id
    if (typeof id === 'string' && !Number.isNaN(Number(id))) return Number(id)
  }
  return null
}

export function relationTitle(value: unknown, titles: Map<number, string>): string {
  if (value && typeof value === 'object' && 'title' in value) {
    const title = (value as { title?: unknown }).title
    if (typeof title === 'string' && title.trim()) return title
  }
  const id = relationToId(value)
  if (id == null) return ''
  return titles.get(id) || ''
}

async function fetchCollection<T>(slug: string): Promise<T[]> {
  const docs: T[] = []
  let page = 1
  let totalPages = 1
  const maxPages = 20

  do {
    const params = new URLSearchParams({
      depth: '0',
      limit: '100',
      page: String(page),
      sort: 'title',
    })
    const res = await fetch(`/api/${slug}?${params}`, { credentials: 'include' })
    if (!res.ok) throw new Error(`Failed to load ${slug}`)
    const json = (await res.json()) as { docs?: T[]; totalPages?: number }
    docs.push(...((json?.docs || []) as T[]))
    const parsedPages = Number(json?.totalPages)
    totalPages = Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 1
    page += 1
  } while (page <= totalPages && page <= maxPages)

  return docs
}

export async function loadCategories(force = false): Promise<CategoryDoc[]> {
  const now = Date.now()
  if (!force && categoriesCache && now - categoriesCache.at < CACHE_MS) {
    return categoriesCache.promise
  }

  const request = fetchCollection<CategoryDoc>('categories')
  const guarded = request.catch((error: unknown) => {
    if (categoriesCache?.promise === guarded) categoriesCache = null
    throw error
  })

  categoriesCache = { at: now, promise: guarded }
  return guarded
}

export async function loadPages(force = false): Promise<PageDoc[]> {
  const now = Date.now()
  if (!force && pagesCache && now - pagesCache.at < CACHE_MS) {
    return pagesCache.promise
  }

  const request = fetchCollection<PageDoc>('pages')
  const guarded = request.catch((error: unknown) => {
    if (pagesCache?.promise === guarded) pagesCache = null
    throw error
  })

  pagesCache = { at: now, promise: guarded }
  return guarded
}
