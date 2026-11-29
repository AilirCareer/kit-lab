import React, { Fragment } from 'react'
import { FileText, Volume2 } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

import type { Props } from './types'

import { AudioPlayer } from '@/modules/audio/components/AudioPlayer'
import { getMediaUrl } from '@/core/storage/getMediaUrl'
import { ImageMedia } from './ImageMedia'
import { VideoMedia } from './VideoMedia'

export const Media: React.FC<Props> = (props) => {
  const { className, htmlElement = 'div', resource, fill } = props

  const isVideo = typeof resource === 'object' && resource?.mimeType?.includes('video')
  const isAudio = typeof resource === 'object' && resource?.mimeType?.includes('audio')
  const isPdf =
    typeof resource === 'object' &&
    (resource?.mimeType?.includes('pdf') || resource?.filename?.endsWith('.pdf'))
  const Tag = htmlElement || Fragment

  if (isAudio && resource && typeof resource === 'object') {
    if (fill) {
      return (
        <div
          className={cn(
            'relative flex h-full w-full flex-col items-center justify-center bg-muted p-4 text-foreground',
            className,
          )}
        >
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-foreground">
            <Volume2 className="h-5 w-5" />
          </div>
          <span className="line-clamp-1 text-center text-xs font-medium text-muted-foreground">
            {resource.alt || resource.filename || tLabel('Audio file', 'ملف صوتي')}
          </span>
        </div>
      )
    }

    const audioUrl = getMediaUrl(resource.url, resource.updatedAt)
    if (!audioUrl) return null
    return (
      <AudioPlayer
        className={className}
        src={audioUrl}
        title={resource.alt || resource.filename || tLabel('Audio recording', 'تسجيل صوتي')}
      />
    )
  }

  if (isPdf && resource && typeof resource === 'object') {
    if (fill) {
      return (
        <div
          className={cn(
            'relative flex h-full w-full flex-col items-center justify-center border border-border bg-muted p-4 text-foreground',
            className,
          )}
        >
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-background text-foreground">
            <FileText className="h-5 w-5" />
          </div>
          <span className="line-clamp-1 text-center text-xs font-semibold text-foreground">
            {resource.alt || resource.filename || tLabel('PDF Document', 'مستند PDF')}
          </span>
          <span className="mt-0.5 text-[11px] text-muted-foreground">PDF</span>
        </div>
      )
    }

    const pdfUrl = resource?.url || '#'
    return (
      <div className={cn('my-6', className)}>
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex min-h-[44px] items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex flex-col text-start">
            <span className="text-sm font-semibold text-foreground">
              {tLabel('Download / View PDF', 'تحميل وقراءة المستند (PDF)')}
            </span>
            <span className="text-xs text-muted-foreground">
              {resource.alt || resource.filename || tLabel('PDF Document', 'مستند PDF')}
            </span>
          </div>
        </a>
      </div>
    )
  }

  return (
    <Tag
      {...(htmlElement !== null
        ? {
            className: cn(fill && 'relative block h-full w-full', className),
          }
        : {})}
    >
      {isVideo ? <VideoMedia {...props} /> : <ImageMedia {...props} />}
    </Tag>
  )
}
