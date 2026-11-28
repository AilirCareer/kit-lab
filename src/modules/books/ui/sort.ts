import type { Book } from '@/payload-types'

export const manualBookSort = ['displayOrder', '-createdAt'] as const

export function resolveBookSort(sort?: string | null): string | string[] {
  // The previous default was newest-first. Library surfaces now follow the manual order.
  if (!sort || sort === 'displayOrder' || sort === '-createdAt') return [...manualBookSort]
  return sort
}

export function compareBooksByDisplayOrder(a: Book, b: Book): number {
  const aOrder = typeof a.displayOrder === 'number' ? a.displayOrder : Number.MAX_SAFE_INTEGER
  const bOrder = typeof b.displayOrder === 'number' ? b.displayOrder : Number.MAX_SAFE_INTEGER
  if (aOrder !== bOrder) return aOrder - bOrder

  const aCreated = a.createdAt ? Date.parse(a.createdAt) : 0
  const bCreated = b.createdAt ? Date.parse(b.createdAt) : 0
  return bCreated - aCreated
}
