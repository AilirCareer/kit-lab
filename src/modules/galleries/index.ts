import type { StarterModule } from '../types'
import { Galleries } from './collection'
import { GalleryBlock } from './blocks/GalleryBlock/config'

export const galleriesModule: StarterModule = {
  key: 'galleries',
  collections: [Galleries],
  blocks: [GalleryBlock],
  previewRoutes: {
    galleries: '/galleries',
  },
  searchCollections: ['galleries'],
  linkable: true,
}
