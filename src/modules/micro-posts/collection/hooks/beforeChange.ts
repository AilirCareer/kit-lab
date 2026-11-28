import type { CollectionBeforeChangeHook } from 'payload'

export const tweetBeforeChange: CollectionBeforeChangeHook = async ({ data, req }) => {
  if (!data) return data

  const rawTitle = data.title != null ? String(data.title) : ''
  const rawText = data.text != null ? String(data.text) : ''
  const rawSlug = data.slug != null ? String(data.slug) : ''

  // Auto-generate title if missing or empty
  if (!rawTitle.trim() && rawText.trim()) {
    const cleanText = rawText
      .replace(/[«"“'»”']/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    const words = cleanText.split(' ').filter(Boolean)
    data.title = words.slice(0, 8).join(' ')
  }

  // Auto-generate slug if missing
  if (!rawSlug.trim()) {
    const d = data.publishedAt ? new Date(data.publishedAt) : new Date()
    const datePrefix = !isNaN(d.getTime())
      ? d.toISOString().slice(0, 10).replace(/-/g, '')
      : new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const randSuffix = Math.random().toString(36).substring(2, 6)
    data.slug = `tweet-${datePrefix}-${randSuffix}`
  }

  // Default publishedAt to now if not set
  if (!data.publishedAt) {
    data.publishedAt = new Date().toISOString()
  }

  // Default categories to 'tweets' category if it exists
  if (!data.categories || (Array.isArray(data.categories) && data.categories.length === 0)) {
    try {
      const tweetsCat = await req.payload.find({
        collection: 'categories',
        where: { slug: { equals: 'tweets' } },
        limit: 1,
        req,
      })
      if (tweetsCat.docs.length > 0) {
        data.categories = [tweetsCat.docs[0].id]
      }
    } catch {
      // Leave categories empty if default category does not exist
    }
  }

  // Default author to current user if available
  if (!data.author && req.user) {
    data.author = req.user.id
  }

  return data
}
