'use client'

import { Gutter, useConfig, useListDrawerContext, useStepNav } from '@payloadcms/ui'
import type { ListViewClientProps } from 'payload'
import React, { useEffect } from 'react'

import type { Book } from '@/payload-types'

import { BookSortBoard } from './BookSortBoard'

export default function BookSortView({
  collectionSlug,
  hasCreatePermission,
}: ListViewClientProps) {
  const { setStepNav } = useStepNav()
  const { getEntityConfig } = useConfig()
  const drawer = useListDrawerContext()
  const inDrawer = Boolean(drawer?.isInDrawer)

  useEffect(() => {
    if (inDrawer) return
    const plural = getEntityConfig({ collectionSlug })?.labels?.plural
    const label = typeof plural === 'string' ? plural : plural?.ar || plural?.en || 'مكتبة الكتب'
    setStepNav([{ label }])
  }, [collectionSlug, getEntityConfig, inDrawer, setStepNav])

  return (
    <Gutter>
      <BookSortBoard
        canCreate={hasCreatePermission !== false && !inDrawer}
        collectionSlug={collectionSlug}
        mode={inDrawer ? 'picker' : 'sort'}
        onPick={
          inDrawer
            ? (book: Book) => {
                drawer.onSelect?.({
                  collectionSlug,
                  doc: book,
                  docID: String(book.id),
                })
              }
            : undefined
        }
      />
    </Gutter>
  )
}
