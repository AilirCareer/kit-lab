import React from 'react'

import type { Page } from '@/payload-types'
import { RenderBlocks } from '@/blocks/RenderBlocks'
import { RenderHero } from '@/heros/RenderHero'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { isEnglishCategory } from '@/core/utilities/language'
import { cn } from '@/core/utilities/ui'

import { DefaultCategoryLayout } from './layouts/DefaultCategoryLayout'
import { HubCategoryLayout } from './layouts/HubCategoryLayout'
import { MagazineCategoryLayout } from './layouts/MagazineCategoryLayout'
import type { CategoryPageData } from './queryCategoryPageData'

type Props = {
  data: CategoryPageData
}

async function resolveCustomPage(customPage: Page | number | null | undefined): Promise<Page | null> {
  if (!customPage) return null

  if (typeof customPage === 'object') {
    // Relationship may be shallow; ensure layout/hero exist
    if (customPage.layout && customPage.hero) return customPage

    const payload = await getPayload({ config: configPromise })
    const full = await payload.findByID({
      collection: 'pages',
      id: customPage.id,
      depth: 2,
      overrideAccess: false,
    })
    return full
  }

  const payload = await getPayload({ config: configPromise })
  return payload.findByID({
    collection: 'pages',
    id: customPage,
    depth: 2,
    overrideAccess: false,
  })
}

export async function CategoryPageView({ data }: Props) {
  const { category, children, posts, path, limit, sort } = data
  const customPage = await resolveCustomPage(category.customPage)
  const isEnglish = isEnglishCategory(category)

  if (customPage) {
    const { hero, layout } = customPage
    return (
      <article
        className={cn('pt-16 pb-24', isEnglish ? 'text-left font-sans' : 'text-right')}
        dir={isEnglish ? 'ltr' : 'rtl'}
        lang={isEnglish ? 'en' : 'ar'}
      >
        <RenderHero {...hero} />
        <RenderBlocks blocks={layout} categoryContextId={category.id} />
      </article>
    )
  }

  const layoutProps = { category, children, isEnglish, posts, path, limit, sort }
  const layout = category.layout || 'default'

  if (layout === 'magazine') {
    return <MagazineCategoryLayout {...layoutProps} />
  }

  if (layout === 'hub') {
    return <HubCategoryLayout {...layoutProps} />
  }

  return <DefaultCategoryLayout {...layoutProps} />
}

