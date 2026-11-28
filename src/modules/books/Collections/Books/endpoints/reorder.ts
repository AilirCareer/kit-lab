import type { PayloadRequest } from 'payload'

import { revalidateBookSurfaces } from '../hooks/revalidateBook'

function parseIds(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null

  const ids: number[] = []
  for (const item of value) {
    const id = typeof item === 'number' ? item : Number(item)
    if (!Number.isInteger(id)) return null
    ids.push(id)
  }

  if (new Set(ids).size !== ids.length) return null
  return ids
}

export const reorderBooks = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 })
  }

  const ids = parseIds(body && typeof body === 'object' ? (body as { ids?: unknown }).ids : null)
  if (!ids) {
    return Response.json({ error: 'Expected a list of book ids' }, { status: 400 })
  }

  const existing = await req.payload.find({
    collection: 'books',
    depth: 0,
    limit: ids.length,
    overrideAccess: false,
    pagination: false,
    req,
    select: {
      displayOrder: true,
    },
    where: {
      id: {
        in: ids,
      },
    },
  })

  if (existing.docs.length !== ids.length) {
    return Response.json({ error: 'One or more books were not found' }, { status: 400 })
  }

  const slots = existing.docs
    .map((doc) => doc.displayOrder)
    .filter((value): value is number => typeof value === 'number')
    .sort((a, b) => a - b)

  let cursor = slots.length > 0 ? slots[slots.length - 1] : 0
  while (slots.length < ids.length) {
    cursor += 1
    slots.push(cursor)
  }

  const current = new Map(existing.docs.map((doc) => [doc.id, doc.displayOrder]))
  const orders: Array<{ id: number; displayOrder: number }> = []

  for (let index = 0; index < ids.length; index += 1) {
    const id = ids[index]
    const displayOrder = slots[index]
    orders.push({ id, displayOrder })
    if (current.get(id) === displayOrder) continue

    await req.payload.update({
      collection: 'books',
      id,
      data: {
        displayOrder,
      },
      depth: 0,
      overrideAccess: false,
      req,
      context: {
        disableRevalidate: true,
      },
    })
  }

  revalidateBookSurfaces()

  return Response.json({ ok: true, orders })
}
