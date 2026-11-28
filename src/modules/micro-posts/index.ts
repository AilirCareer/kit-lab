import type { StarterModule } from '../types'
import { Tweets } from './collection'
import { TweetsBlock } from './blocks/TweetsBlock/config'

export const microPostsModule: StarterModule = {
  key: 'microPosts',
  collections: [Tweets],
  blocks: [TweetsBlock],
  searchCollections: ['tweets'],
}
