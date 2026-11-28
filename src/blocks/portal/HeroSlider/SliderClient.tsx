'use client'

import React from 'react'
import type { Post } from '@/payload-types'
import type { HeroSliderStyle } from './shared/types'
import { HeroOverlayStyle } from './styles/HeroOverlay'
import { HeroCornerStyle } from './styles/HeroCorner'

type HeroSliderClientProps = {
  style?: HeroSliderStyle | null
  posts: Post[]
  showCategories?: boolean | null
}

const styleMap = {
  heroOverlay: HeroOverlayStyle,
  heroCorner: HeroCornerStyle,
} as const

export const HeroSliderClient: React.FC<HeroSliderClientProps> = ({
  style = 'heroOverlay',
  posts,
  showCategories,
}) => {
  if (!posts?.length) return null

  const StyleComponent = styleMap[(style as HeroSliderStyle) || 'heroOverlay'] || HeroOverlayStyle

  return <StyleComponent posts={posts} showCategories={showCategories} />
}
