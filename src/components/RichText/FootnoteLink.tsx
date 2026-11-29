'use client'

import React from 'react'
import { cn } from '@/core/utilities/ui'

type FootnoteLinkProps = {
  id?: string
  targetId: string
  isBacklink?: boolean
  children: React.ReactNode
}

export const FootnoteLink: React.FC<FootnoteLinkProps> = ({
  id,
  targetId,
  isBacklink = false,
  children,
}) => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const targetEl = document.getElementById(targetId)
    if (targetEl) {
      e.preventDefault()
      const headerOffset = 110
      const elementPosition = targetEl.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      })

      // Update URL hash without jumping
      window.history.replaceState(null, '', `#${targetId}`)

      // Highlight the target element (or its parent footnote row) briefly
      const highlightEl =
        isBacklink && targetEl.parentElement ? targetEl : targetEl.closest('[data-footnote-row]') || targetEl
      highlightEl.classList.remove('footnote-target-highlight')
      void (highlightEl as HTMLElement).offsetWidth // force reflow
      highlightEl.classList.add('footnote-target-highlight')
    }
  }

  return (
    <a
      id={id}
      href={`#${targetId}`}
      onClick={handleClick}
      title={isBacklink ? 'العودة إلى موضع الهامش في المتن' : 'الانتقال إلى الهامش'}
      className={cn(
        'inline-block scroll-mt-32 no-underline transition-colors select-none',
        isBacklink
          ? 'font-bold text-primary hover:underline ms-1.5'
          : 'text-[0.82em] font-semibold text-primary/90 hover:text-primary align-super px-0.5',
      )}
    >
      {children}
    </a>
  )
}
