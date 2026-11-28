import React, { Fragment } from 'react'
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
  const isPdf = typeof resource === 'object' && (resource?.mimeType?.includes('pdf') || resource?.filename?.endsWith('.pdf'))
  const Tag = htmlElement || Fragment

  if (isAudio && resource && typeof resource === 'object') {
    if (fill) {
      return (
        <div className={cn('relative h-full w-full bg-linear-to-br from-slate-900 via-slate-800 to-slate-950 flex flex-col items-center justify-center text-white/80 p-4', className)}>
          <div className="w-12 h-12 rounded-full bg-[#6a0000]/20 text-[#6a0000] dark:text-red-400 flex items-center justify-center mb-2">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-center line-clamp-1">{resource.alt || resource.filename || 'ملف صوتي'}</span>
        </div>
      )
    }

    const audioUrl = getMediaUrl(resource.url, resource.updatedAt)
    if (!audioUrl) return null
    return (
      <AudioPlayer
        className={className}
        src={audioUrl}
        title={resource.alt || resource.filename || 'تسجيل صوتي'}
      />
    )
  }

  if (isPdf && resource && typeof resource === 'object') {
    if (fill) {
      return (
        <div className={cn('relative h-full w-full bg-linear-to-br from-[#6a0000]/10 via-card to-card flex flex-col items-center justify-center text-foreground p-4 border border-border/40', className)}>
          <div className="w-12 h-12 rounded-2xl bg-[#6a0000]/10 text-[#6a0000] dark:text-red-400 flex items-center justify-center mb-2 shadow-xs">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="text-xs font-bold text-foreground text-center line-clamp-1">{resource.alt || resource.filename || 'مستند PDF'}</span>
          <span className="text-[10px] text-muted-foreground mt-0.5 font-medium">ملف PDF</span>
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
          className="inline-flex items-center gap-3 px-5 py-3.5 bg-card hover:bg-accent/40 border border-border/80 rounded-2xl shadow-sm transition-all duration-200 group"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex flex-col text-right">
            <span className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">تحميل وقراءة المستند (PDF)</span>
            <span className="text-xs text-muted-foreground">{resource.alt || resource.filename || 'مستند PDF'}</span>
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
