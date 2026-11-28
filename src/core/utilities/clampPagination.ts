/** Clamp list API page/limit to safe bounds (matches search route). */
export function clampPagination(
  pageRaw: number,
  limitRaw: number,
  { defaultLimit = 12, maxLimit = 50 }: { defaultLimit?: number; maxLimit?: number } = {},
): { page: number; limit: number } {
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1
  const limitBase = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.floor(limitRaw) : defaultLimit
  const limit = Math.min(Math.max(limitBase, 1), maxLimit)
  return { page, limit }
}
