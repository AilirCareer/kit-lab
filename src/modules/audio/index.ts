import type { StarterModule } from '../types'
import { Audio } from './collection'

export const audioModule: StarterModule = {
  key: 'audio',
  collections: [Audio],
  previewRoutes: {
    audio: '/audio',
  },
  searchCollections: ['audio'],
  linkable: true,
}
