import type { PayloadRequest } from 'payload'

const SYSTEM_COLLECTIONS = new Set([
  'users',
  'search',
  'redirects',
  'forms',
  'form-submissions',
  'payload-folders',
  'payload-jobs',
  'payload-locked-documents',
  'payload-preferences',
  'payload-migrations',
])

export interface DashboardGlobalSummary {
  slug: string
  label: string
}

export interface DashboardCollectionSummary {
  slug: string
  singular: string
  plural: string
  group: string
  hasDrafts: boolean
  total: number
  published?: number
  draft?: number
  recent: Array<{
    id: string | number
    title: string
    slug?: string | null
    status?: string | null
    updatedAt?: string | null
  }>
}

function resolveLabel(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    return String(obj.en || obj.ar || fallback)
  }
  return fallback
}

export async function dashboardStatsHandler(req: PayloadRequest): Promise<Response> {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const collections = req.payload.config.collections.filter(
      (col) => !SYSTEM_COLLECTIONS.has(col.slug) && !col.slug.startsWith('payload-'),
    )

    const summaries: DashboardCollectionSummary[] = await Promise.all(
      collections.map(async (col) => {
        const slug = col.slug
        const hasDrafts = Boolean(col.versions?.drafts)
        const singular = resolveLabel(col.labels?.singular, slug)
        const plural = resolveLabel(col.labels?.plural, slug)
        const group = resolveLabel(col.admin?.group, 'Content')

        const [totalRes, pubRes, draftRes, recentRes] = await Promise.all([
          req.payload.count({ collection: slug as any, req }),
          hasDrafts
            ? req.payload.count({
                collection: slug as any,
                where: { _status: { equals: 'published' } },
                req,
              })
            : Promise.resolve(null),
          hasDrafts
            ? req.payload.count({
                collection: slug as any,
                where: { _status: { equals: 'draft' } },
                req,
              })
            : Promise.resolve(null),
          req.payload.find({
            collection: slug as any,
            limit: 5,
            sort: '-updatedAt',
            depth: 0,
            req,
          }),
        ])

        const titleField = col.admin?.useAsTitle || 'title'

        return {
          slug,
          singular,
          plural,
          group,
          hasDrafts,
          total: totalRes.totalDocs,
          ...(pubRes ? { published: pubRes.totalDocs } : {}),
          ...(draftRes ? { draft: draftRes.totalDocs } : {}),
          recent: recentRes.docs.map((doc: any) => ({
            id: doc.id,
            title: String(
              doc[titleField] || doc.title || doc.name || doc.filename || `#${doc.id}`,
            ),
            slug: doc.slug ?? null,
            status: hasDrafts ? doc._status || 'draft' : null,
            updatedAt: doc.updatedAt ?? null,
          })),
        }
      }),
    )

    const globals: DashboardGlobalSummary[] = (req.payload.config.globals ?? []).map((g) => ({
      slug: g.slug,
      label: resolveLabel(g.label, g.slug),
    }))

    return Response.json({
      collections: summaries,
      globals,
    })
  } catch (err: any) {
    req.payload.logger.error(`Error loading dashboard stats: ${err?.message || err}`)
    return Response.json({ error: 'Failed to load stats' }, { status: 500 })
  }
}
