import type { Media, VideoSectionBlock as VideoSectionBlockProps } from '@/payload-types'
import React from 'react'
import { getMediaUrl, mediaImagePresets } from '@/core/storage/getMediaUrl'
import { extractYouTubeId } from './shared/youtube'
import type { NormalizedVideo } from './shared/types'
import { mockFallbackVideos } from '@/blocks/portal/shared/mockFallbacks'
import { VideoSectionView } from './VideoSectionView'

export const VideoSectionBlock: React.FC<
  VideoSectionBlockProps & {
    id?: string
  }
> = (props) => {
  const {
    id,
    layoutStyle = 'featuredCinema',
    showHeader,
    eyebrow,
    title,
    subtitle,
    videos: rawVideos,
  } = props

  const aspectRatio = ((props as unknown) as Record<string, unknown>).aspectRatio as any || '16:9'
  const enableCategoryFilter = ((props as unknown) as Record<string, unknown>).enableCategoryFilter !== false

  let videos: NormalizedVideo[] = (rawVideos || [])
    .map((item, index) => {
      if (!item?.title) return null

      const sourceType = item.sourceType || 'youtube'
      let youtubeId: string | null = null
      let videoUrl: string | null = null
      let thumbnailResource: Media | null = null
      let thumbnailUrl: string | null = null

      if (sourceType === 'youtube') {
        youtubeId = extractYouTubeId(item.youtubeUrl)
        if (!youtubeId && item.youtubeUrl && /\.m3u8(?:\?|$)/i.test(item.youtubeUrl)) {
          videoUrl = item.youtubeUrl
        }
      } else if (item.videoUpload && typeof item.videoUpload === 'object') {
        const upload = item.videoUpload as Media
        videoUrl = getMediaUrl(upload.url, upload.updatedAt)
      }

      if (item.thumbnail && typeof item.thumbnail === 'object') {
        thumbnailResource = item.thumbnail as Media
        thumbnailUrl = getMediaUrl(
          thumbnailResource.url,
          thumbnailResource.updatedAt,
          mediaImagePresets.content,
        )
      }

      // Skip items with no playable source
      if (!youtubeId && !videoUrl) return null

      return {
        id: item.id || `video-${index}`,
        title: item.title,
        description: item.description,
        sourceType,
        youtubeId,
        videoUrl,
        thumbnailResource,
        thumbnailUrl,
        duration: item.duration,
        categoryBadge: item.categoryBadge,
        isFeatured: item.isFeatured,
      } satisfies NormalizedVideo
    })
    .filter(Boolean) as NormalizedVideo[]

  if (!videos.length) {
    videos = mockFallbackVideos
  }

  return (
    <div className="my-12 container" id={id ? `block-${id}` : undefined}>
      <VideoSectionView
        layoutStyle={layoutStyle}
        showHeader={showHeader}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        aspectRatio={aspectRatio}
        enableCategoryFilter={enableCategoryFilter}
        videos={videos}
      />
    </div>
  )
}
