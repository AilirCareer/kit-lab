import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import {
  D1_SAFE_BATCH_SIZE,
  chunkArray,
  findByFieldInChunks,
  findInBatches,
} from '@/core/search/d1SafeQuery'

describe('d1SafeQuery', () => {
  it('splits arrays into fixed-size chunks', () => {
    expect(chunkArray([], 80)).toEqual([])
    expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  it('paginates findInBatches with constant batch size and truncates to maxDocs', async () => {
    const findMock = vi.fn(async ({ limit, page }: { limit: number; page: number }) => {
      const start = (page - 1) * limit
      const docs = Array.from({ length: limit }, (_, idx) => ({ id: start + idx + 1 }))
      return { docs }
    })

    const mockPayload = { find: findMock } as unknown as Payload

    const result = await findInBatches<{ id: number }>(mockPayload, {
      collection: 'search',
      maxDocs: 150,
    })

    expect(result).toHaveLength(150)
    expect(result[0]?.id).toBe(1)
    expect(result[79]?.id).toBe(80)
    expect(result[80]?.id).toBe(81)
    expect(result[149]?.id).toBe(150)

    expect(findMock).toHaveBeenCalledTimes(2)
    expect(findMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ limit: D1_SAFE_BATCH_SIZE, page: 1, pagination: false }),
    )
    expect(findMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ limit: D1_SAFE_BATCH_SIZE, page: 2, pagination: false }),
    )
  })

  it('stops early in findInBatches when a batch returns fewer than batchSize docs', async () => {
    const findMock = vi.fn(async () => ({
      docs: [{ id: 1 }, { id: 2 }],
    }))

    const mockPayload = { find: findMock } as unknown as Payload

    const result = await findInBatches<{ id: number }>(mockPayload, {
      collection: 'search',
      maxDocs: 200,
    })

    expect(result).toHaveLength(2)
    expect(findMock).toHaveBeenCalledTimes(1)
  })

  it('chunks large IN filters in findByFieldInChunks and deduplicates values', async () => {
    const findMock = vi.fn(
      async ({ where }: { where: { id: { in: number[] } }; limit: number }) => ({
        docs: where.id.in.map((id) => ({ id })),
      }),
    )

    const mockPayload = { find: findMock } as unknown as Payload
    const values = [...Array.from({ length: 170 }, (_, i) => i + 1), 1, 2, 3]

    const result = await findByFieldInChunks<{ id: number }>(mockPayload, {
      collection: 'media',
      field: 'id',
      values,
    })

    expect(result).toHaveLength(170)
    expect(findMock).toHaveBeenCalledTimes(3)
    expect(findMock.mock.calls[0]?.[0].limit).toBe(80)
    expect(findMock.mock.calls[1]?.[0].limit).toBe(80)
    expect(findMock.mock.calls[2]?.[0].limit).toBe(10)
  })
})
