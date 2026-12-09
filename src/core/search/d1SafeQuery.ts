import type { CollectionSlug, Payload, Where } from 'payload'

/**
 * Maximum number of items per Payload `find` / `in` query to stay safely
 * beneath Cloudflare D1's 100 bound-parameter limit (Payload executes `find`
 * by hydrating matched IDs via `WHERE id IN (?, ..., ?)`).
 */
export const D1_SAFE_BATCH_SIZE = 80

/** Splits an array into fixed-size chunks. */
export function chunkArray<T>(items: readonly T[], chunkSize = D1_SAFE_BATCH_SIZE): T[][] {
  if (items.length === 0) return []
  const size = Math.max(1, Math.floor(chunkSize))
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

interface FindInBatchesArgs {
  collection: CollectionSlug
  where?: Where
  sort?: string
  depth?: number
  draft?: boolean
  overrideAccess?: boolean
  select?: Record<string, unknown>
  maxDocs: number
  batchSize?: number
}

/**
 * Fetches up to `maxDocs` documents by paginating sequential batches of
 * `batchSize` (<= 80) with `pagination: false`, keeping the page size constant
 * so Payload's `offset = (page - 1) * limit` advances without gaps or overlap.
 */
export async function findInBatches<T = Record<string, unknown>>(
  payload: Payload,
  {
    collection,
    where,
    sort,
    depth = 0,
    draft,
    overrideAccess,
    select,
    maxDocs,
    batchSize = D1_SAFE_BATCH_SIZE,
  }: FindInBatchesArgs,
): Promise<T[]> {
  if (maxDocs <= 0) return []
  const effectiveBatchSize = Math.min(Math.max(1, Math.floor(batchSize)), D1_SAFE_BATCH_SIZE)
  const collected: T[] = []
  let page = 1

  while (collected.length < maxDocs) {
    const res = await payload.find({
      collection,
      where,
      sort,
      depth,
      ...(draft !== undefined ? { draft } : {}),
      ...(overrideAccess !== undefined ? { overrideAccess } : {}),
      limit: effectiveBatchSize,
      page,
      pagination: false,
      ...(select ? { select: select as never } : {}),
    })

    const docs = (res?.docs || []) as T[]
    collected.push(...docs)

    if (docs.length < effectiveBatchSize) {
      break
    }
    page++
  }

  return collected.length > maxDocs ? collected.slice(0, maxDocs) : collected
}

interface FindByFieldInChunksArgs {
  collection: CollectionSlug
  field: string
  values: readonly (string | number)[]
  depth?: number
  select?: Record<string, unknown>
  chunkSize?: number
}

/**
 * Queries documents matching a large `in` filter by splitting `values` into
 * D1-safe chunks and executing sequential `payload.find` calls.
 */
export async function findByFieldInChunks<T = Record<string, unknown>>(
  payload: Payload,
  {
    collection,
    field,
    values,
    depth = 0,
    select,
    chunkSize = D1_SAFE_BATCH_SIZE,
  }: FindByFieldInChunksArgs,
): Promise<T[]> {
  const uniqueValues = Array.from(new Set(values))
  if (uniqueValues.length === 0) return []

  const effectiveChunkSize = Math.min(Math.max(1, Math.floor(chunkSize)), D1_SAFE_BATCH_SIZE)
  const chunks = chunkArray(uniqueValues, effectiveChunkSize)
  const collected: T[] = []

  for (const chunk of chunks) {
    const res = await payload.find({
      collection,
      where: { [field]: { in: chunk } },
      depth,
      limit: chunk.length,
      pagination: false,
      ...(select ? { select: select as never } : {}),
    })

    if (res?.docs?.length) {
      collected.push(...(res.docs as T[]))
    }
  }

  return collected
}
