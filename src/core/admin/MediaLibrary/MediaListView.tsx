'use client'

import { Gutter, useConfig, useListDrawerContext, useStepNav } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import type { ListViewClientProps } from 'payload'
import React, { useEffect } from 'react'

import { MediaGrid } from './MediaGrid'
import type { MediaDoc } from './media'

export default function MediaListView({
  collectionSlug,
  hasCreatePermission,
}: ListViewClientProps) {
  const router = useRouter()
  const { setStepNav } = useStepNav()
  const {
    config: { routes },
    getEntityConfig,
  } = useConfig()
  const drawer = useListDrawerContext()
  const inDrawer = Boolean(drawer?.isInDrawer)

  useEffect(() => {
    if (inDrawer) return
    const plural = getEntityConfig({ collectionSlug })?.labels?.plural
    const label =
      typeof plural === 'string'
        ? plural
        : plural?.ar || plural?.en || 'مكتبة الوسائط'
    setStepNav([{ label }])
  }, [collectionSlug, getEntityConfig, inDrawer, setStepNav])

  const getDocUrl = (doc: MediaDoc) =>
    formatAdminURL({
      adminRoute: routes.admin,
      path: `/collections/${collectionSlug}/${doc.id}`,
    })

  const onPick = (doc: MediaDoc) => {
    if (inDrawer) {
      drawer.onSelect?.({
        collectionSlug,
        doc,
        docID: String(doc.id),
      })
      return
    }

    router.push(getDocUrl(doc))
  }

  return (
    <Gutter>
      <MediaGrid
        canUpload={hasCreatePermission !== false}
        mode={inDrawer ? 'picker' : 'library'}
        onPick={onPick}
        docUrl={inDrawer ? undefined : getDocUrl}
      />
    </Gutter>
  )
}
