import React, { Fragment } from 'react'

import type { Page } from '@/payload-types'
import { siteConfig } from '@/config/site.config'

import { ArchiveBlock } from '@/blocks/core/ArchiveBlock/Component'
import { CallToActionBlock } from '@/blocks/core/CallToAction/Component'
import { ContentBlock } from '@/blocks/core/Content/Component'
import { FormBlock } from '@/blocks/core/Form/Component'
import { MediaBlock } from '@/blocks/core/MediaBlock/Component'
import { FeaturedGridBlock } from '@/blocks/portal/FeaturedGrid/Component'
import { HeroSliderBlock } from '@/blocks/portal/HeroSlider/Component'
import { PostSliderBlock } from '@/blocks/portal/PostSlider/Component'
import { PostsBlock } from '@/blocks/portal/PostsBlock/Component'
import { StatsBlock } from '@/blocks/portal/StatsBlock/Component'
import { TickerBlock } from '@/blocks/portal/TickerBlock/Component'
import { VideoSectionBlock } from '@/modules/videos/blocks/VideoSection/Component'
import { VideosBlock } from '@/modules/videos/blocks/VideosBlock/Component'
import { BooksBlock } from '@/modules/books/blocks/BooksBlock/Component'
import { GalleryBlock } from '@/modules/galleries/blocks/GalleryBlock/Component'
import { TweetsBlock } from '@/modules/micro-posts/blocks/TweetsBlock/Component'

const blockComponents: Record<string, React.FC<any>> = {
  archive: ArchiveBlock,
  content: ContentBlock,
  cta: CallToActionBlock,
  formBlock: FormBlock,
  mediaBlock: MediaBlock,
  heroSlider: HeroSliderBlock,
  postSlider: PostSliderBlock,
  featuredGrid: FeaturedGridBlock,
  postsBlock: PostsBlock,
  tickerBlock: TickerBlock,
  statsBlock: StatsBlock,
  ...(siteConfig.features.modules.videos
    ? { videoSection: VideoSectionBlock, videosBlock: VideosBlock }
    : {}),
  ...(siteConfig.features.modules.books ? { booksBlock: BooksBlock } : {}),
  ...(siteConfig.features.modules.galleries ? { galleryBlock: GalleryBlock } : {}),
  ...(siteConfig.features.modules.microPosts ? { tweetsBlock: TweetsBlock } : {}),
}

const compactBlocks = new Set(['tickerBlock'])
const immersiveBlocks = new Set(['heroSlider', 'statsBlock', 'videoSection'])

export const RenderBlocks: React.FC<{
  blocks: Page['layout'][0][]
  categoryContextId?: string | number
}> = (props) => {
  const { blocks, categoryContextId } = props

  const hasBlocks = blocks && Array.isArray(blocks) && blocks.length > 0
  if (!hasBlocks) return null

  return (
    <Fragment>
      {blocks.map((block, index) => {
        const { blockType } = block
        if (!blockType || !(blockType in blockComponents)) return null

        const Block = blockComponents[blockType]
        if (!Block) return null

        const isFirst = index === 0
        let spacingClass = 'my-10'
        if (isFirst) {
          spacingClass = 'mt-0 mb-10'
        } else if (compactBlocks.has(blockType)) {
          spacingClass = 'my-6'
        } else if (immersiveBlocks.has(blockType)) {
          spacingClass = 'my-14'
        }

        return (
          <div className={spacingClass} key={index}>
            <Block {...block} categoryContextId={categoryContextId} disableInnerContainer />
          </div>
        )
      })}
    </Fragment>
  )
}
