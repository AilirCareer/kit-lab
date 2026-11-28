import type { Post } from '@/payload-types'

export type SliderStyle =
  | 'carousel'
  | 'cardsGridSlider'
  | 'glassmorphicDeck'
  | 'minimalList'
  | 'magazinePeek'
  | 'coverFlow'

/** Legacy hero styles still stored on old postSlider blocks */
export type LegacyHeroStyle = 'heroOverlay' | 'heroCorner'

export type TitleAlign = 'start' | 'center'
export type TitleSize = 'sm' | 'md' | 'lg'
export type ExcerptLines = '1' | '2' | '3'
export type DateStyle = 'long' | 'short'

export type SliderDisplayOptions = {
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  titleAlign?: TitleAlign | null
  titleSize?: TitleSize | null
  headerLinkLabel?: string | null
  headerLinkUrl?: string | null
  showNavControls?: boolean | null
  showCategories?: boolean | null
  showAuthor?: boolean | null
  showDate?: boolean | null
  showExcerpt?: boolean | null
  showReadCta?: boolean | null
  excerptLines?: ExcerptLines | null
  dateStyle?: DateStyle | null
  ctaLabel?: string | null
  fallbackAuthor?: string | null
}

export type StyleComponentProps = SliderDisplayOptions & {
  posts: Post[]
}
