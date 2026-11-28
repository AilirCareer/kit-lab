import type { Post } from '@/payload-types'

export type HeroSliderStyle = 'heroOverlay' | 'heroCorner'

export type HeroStyleProps = {
  posts: Post[]
  showCategories?: boolean | null
}
