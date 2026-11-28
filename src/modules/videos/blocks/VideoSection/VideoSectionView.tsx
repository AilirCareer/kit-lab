import React from 'react'
import type { VideoSectionDisplayProps } from './shared/types'
import { FeaturedCinemaStyle } from './styles/FeaturedCinema'
import { VideoGridStyle } from './styles/VideoGrid'
import { HorizontalShelfStyle } from './styles/HorizontalShelf'

type Props = VideoSectionDisplayProps & {
  layoutStyle?: 'featuredCinema' | 'videoGrid' | 'horizontalShelf' | null
}

export const VideoSectionView: React.FC<Props> = ({ layoutStyle = 'featuredCinema', ...rest }) => {
  if (layoutStyle === 'videoGrid') return <VideoGridStyle {...rest} />
  if (layoutStyle === 'horizontalShelf') return <HorizontalShelfStyle {...rest} />
  return <FeaturedCinemaStyle {...rest} />
}
