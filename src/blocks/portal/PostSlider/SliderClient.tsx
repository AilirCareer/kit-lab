'use client'

import React from 'react'
import type { Post } from '@/payload-types'
import { HeroCornerStyle } from '@/blocks/portal/HeroSlider/styles/HeroCorner'
import { HeroOverlayStyle } from '@/blocks/portal/HeroSlider/styles/HeroOverlay'
import type { LegacyHeroStyle, SliderDisplayOptions, SliderStyle } from './shared/types'
import { CarouselStyle } from './styles/Carousel'
import { CardsGridStyle } from './styles/CardsGrid'
import { GlassmorphicDeckStyle } from './styles/GlassmorphicDeck'
import { MinimalListStyle } from './styles/MinimalList'
import { MagazinePeekStyle } from './styles/MagazinePeek'
import { CoverFlowStyle } from './styles/CoverFlow'

type SliderClientProps = SliderDisplayOptions & {
  style?: SliderStyle | LegacyHeroStyle | null
  posts: Post[]
}

const styleMap = {
  carousel: CarouselStyle,
  cardsGridSlider: CardsGridStyle,
  glassmorphicDeck: GlassmorphicDeckStyle,
  minimalList: MinimalListStyle,
  magazinePeek: MagazinePeekStyle,
  coverFlow: CoverFlowStyle,
} as const

const legacyHeroMap = {
  heroOverlay: HeroOverlayStyle,
  heroCorner: HeroCornerStyle,
} as const

export const SliderClient: React.FC<SliderClientProps> = ({ style = 'carousel', posts, ...display }) => {
  if (!posts?.length) return null

  // Compat: old postSlider docs that still store hero styles
  if (style === 'heroOverlay' || style === 'heroCorner') {
    const HeroStyle = legacyHeroMap[style]
    return <HeroStyle posts={posts} showCategories={display.showCategories} />
  }

  const StyleComponent = styleMap[(style as SliderStyle) || 'carousel'] || CarouselStyle

  return <StyleComponent posts={posts} {...display} />
}
