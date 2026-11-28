import type { HeroSliderBlock as HeroSliderBlockProps } from '@/payload-types'
import React from 'react'
import { fetchBlockPosts } from '@/blocks/portal/shared/fetchBlockPosts'
import { HeroSliderClient } from './SliderClient'

export const HeroSliderBlock: React.FC<
  HeroSliderBlockProps & {
    id?: string
  }
> = async (props) => {
  const {
    id,
    style = 'heroOverlay',
    showCategories,
    populateBy,
    categories,
    selectedDocs,
    limit,
    sort,
  } = (props as HeroSliderBlockProps & { sort?: string })

  const posts = await fetchBlockPosts({
    populateBy,
    categories,
    selectedDocs,
    limit,
    sort,
  })

  if (!posts.length) return null

  return (
    <div className="my-6 container" id={id ? `block-${id}` : undefined}>
      <HeroSliderClient style={style} posts={posts} showCategories={showCategories} />
    </div>
  )
}
