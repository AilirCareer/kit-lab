'use client'

import React, { useRef, useCallback } from 'react'

export const useScrollNav = (amount = 380) => {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scroll = useCallback(
    (direction: 'prev' | 'next') => {
      if (!scrollRef.current) return
      const isRTL = document.documentElement.dir === 'rtl'
      let scrollAmount = direction === 'next' ? amount : -amount
      if (isRTL) scrollAmount = direction === 'next' ? -amount : amount
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' })
    },
    [amount],
  )

  return { scrollRef, scroll }
}
