'use client'
import React from 'react'
import { buildArabicHighlightRegex } from '@/core/search/sanitizeText'

interface SearchHighlightProps {
  text: string
  query: string
  className?: string
  highlightClassName?: string
  maxLength?: number
}

/**
 * Renders text with query matches wrapped in styled <mark> tags.
 */
export const SearchHighlight: React.FC<SearchHighlightProps> = ({
  text,
  query,
  className = '',
  highlightClassName = '',
  maxLength,
}) => {
  if (!text) return null

  const displayText =
    maxLength && text.length > maxLength ? text.substring(0, maxLength) + '…' : text

  const trimmedQuery = query.trim()
  if (!trimmedQuery) {
    return <span className={className}>{displayText}</span>
  }

  try {
    const regex = buildArabicHighlightRegex(trimmedQuery)
    if (!regex) {
      return <span className={className}>{displayText}</span>
    }

    const parts = displayText.split(regex)

    return (
      <span className={className}>
        {parts.map((part, i) => {
          if (!part) return null
          const isMatch = i % 2 === 1

          return isMatch ? (
            <mark
              key={i}
              className={
                highlightClassName ||
                'inline [box-decoration-break:clone] rounded-xs bg-accent px-0.5 font-semibold not-italic text-foreground'
              }
            >
              {part}
            </mark>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        })}
      </span>
    )
  } catch {
    return <span className={className}>{displayText}</span>
  }
}
