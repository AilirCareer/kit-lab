import type { StarterModule } from '../types'
import { Videos } from './Collections/Videos'
import { VideoSeries } from './Collections/VideoSeries'
import { VideosBlock } from './blocks/VideosBlock/config'
import { VideoSection } from './blocks/VideoSection/config'

export const videosModule: StarterModule = {
  key: 'videos',
  collections: [Videos, VideoSeries],
  blocks: [VideoSection, VideosBlock],
  previewRoutes: {
    videos: '/videos',
    'video-series': '/videos/series',
  },
  searchCollections: ['videos', 'video-series'],
  linkable: true,
}
