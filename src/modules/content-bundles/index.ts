import type { StarterModule } from '../types'
import { ContentBundles } from './collection'
import { contentLinkEndpoints } from './endpoints/contentLinks'

export const contentBundlesModule: StarterModule = {
  key: 'contentBundles',
  collections: [ContentBundles],
  endpoints: contentLinkEndpoints,
}
