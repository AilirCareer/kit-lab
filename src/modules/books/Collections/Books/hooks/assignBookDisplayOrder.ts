import type { CollectionBeforeChangeHook } from 'payload'

import type { Book } from '@/payload-types'

export const assignBookDisplayOrder: CollectionBeforeChangeHook<Book> = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create' || !data) return data
  if (typeof data.displayOrder === 'number') return data

  const latest = await req.payload.find({
    collection: 'books',
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
    select: {
      displayOrder: true,
    },
    sort: '-displayOrder',
  })

  const max = latest.docs[0]?.displayOrder
  data.displayOrder = typeof max === 'number' ? max + 1 : 1
  return data
}
