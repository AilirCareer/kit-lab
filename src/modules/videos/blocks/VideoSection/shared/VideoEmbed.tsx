'use client'

import React, { useEffect, useRef } from 'react'
import { tLabel } from '@/core/i18n'
import { youtubeEmbedUrl } from './youtube'

type VideoEmbedProps = {
  title: string
  youtubeId?: string | null
  videoUrl?: string | null
  className?: string
  autoPlay?: boolean
}

export const VideoEmbed: React.FC<VideoEmbedProps> = ({
  title,
  youtubeId,
  videoUrl,
  className,
  autoPlay = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const isHls = Boolean(videoUrl && /\.m3u8(?:\?|$)/i.test(videoUrl.trim()))

  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoUrl || !isHls) return

    let destroyed = false
    let hlsInstance: any = null

    const attach = async () => {
      try {
        const ua = navigator.userAgent || ''
        const isIos =
          /iPad|iPhone|iPod/.test(ua) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        const lacksStandardMediaSource = !('MediaSource' in window)
        const canPlayNativeHls =
          typeof video.canPlayType === 'function' &&
          video.canPlayType('application/vnd.apple.mpegurl') !== ''

        // Prefer native HLS on iOS/iPhone and browsers lacking standard MediaSource
        // so native fullscreen, AirPlay, and byte-range HLS playback work reliably.
        if ((isIos || lacksStandardMediaSource) && canPlayNativeHls) {
          video.src = videoUrl
          if (autoPlay) {
            video.play().catch(() => {})
          }
          return
        }

        const HlsModule = await import('hls.js')
        const Hls = HlsModule.default
        if (destroyed || !videoRef.current) return

        if (Hls.isSupported()) {
          hlsInstance = new Hls({
            enableWorker: true,
            capLevelToPlayerSize: false,
          })
          hlsInstance.loadSource(videoUrl)
          hlsInstance.attachMedia(video)
          if (autoPlay) {
            hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
              video.play().catch(() => {})
            })
          }
        } else if (canPlayNativeHls) {
          video.src = videoUrl
          if (autoPlay) {
            video.play().catch(() => {})
          }
        }
      } catch {
        // ignore
      }
    }

    void attach()

    return () => {
      destroyed = true
      if (hlsInstance) {
        hlsInstance.destroy()
      }
    }
  }, [videoUrl, isHls, autoPlay])

  if (youtubeId) {
    const src = `${youtubeEmbedUrl(youtubeId)}${autoPlay ? '&autoplay=1' : ''}`
    return (
      <iframe
        title={title}
        src={src}
        className={className || 'absolute inset-0 h-full w-full'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  }

  if (videoUrl) {
    return (
      <video
        ref={videoRef}
        src={isHls ? undefined : videoUrl}
        className={className || 'absolute inset-0 h-full w-full bg-black object-contain'}
        controls
        playsInline
        preload="metadata"
        title={title}
        autoPlay={autoPlay}
      />
    )
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-muted text-sm text-muted-foreground">
      {tLabel('No video source available', 'لا يوجد مصدر فيديو')}
    </div>
  )
}
