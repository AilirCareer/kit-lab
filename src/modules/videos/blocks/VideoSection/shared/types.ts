import type { Media } from '@/payload-types'

export type VideoSourceType = 'youtube' | 'upload'

export type NormalizedVideo = {
  id: string
  title: string
  description?: string | null
  sourceType: VideoSourceType
  youtubeId?: string | null
  videoUrl?: string | null
  thumbnailUrl?: string | null
  thumbnailResource?: Media | null
  duration?: string | null
  categoryBadge?: string | null
  isFeatured?: boolean | null
}

export type AspectRatioType = '16:9' | '9:16' | '4:3'

export type VideoSectionDisplayProps = {
  showHeader?: boolean | null
  eyebrow?: string | null
  title?: string | null
  subtitle?: string | null
  aspectRatio?: AspectRatioType | null
  enableCategoryFilter?: boolean | null
  videos: NormalizedVideo[]
}
