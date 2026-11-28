import type { Block, CollectionConfig, Endpoint } from 'payload'

export interface StarterModule {
  key: 'videos' | 'audio' | 'galleries' | 'books' | 'contentBundles' | 'microPosts' | 'arabicEditorial'
  collections: CollectionConfig[]
  endpoints?: Endpoint[]
  blocks?: Block[]
  previewRoutes?: Record<string, string>
  searchCollections?: string[]
  redirectCollections?: string[]
  linkable?: boolean
}
