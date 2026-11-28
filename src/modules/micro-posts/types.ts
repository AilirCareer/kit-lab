export interface TweetDoc {
  id: number | string
  text: string
  title?: string | null
  platform?: 'x' | 'telegram' | 'official' | 'other' | null
  sourceUrl?: string | null
  publishedAt?: string | null
  media?: unknown
  categories?: unknown
  author?: unknown
  slug?: string | null
  _status?: 'draft' | 'published' | null
  createdAt?: string
  updatedAt?: string
}
