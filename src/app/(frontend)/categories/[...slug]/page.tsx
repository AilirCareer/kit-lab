import type { Metadata } from 'next/types'
import { notFound, redirect } from 'next/navigation'
import React from 'react'

import { PayloadRedirects } from '@/components/PayloadRedirects'

import { CategoryPageView } from '@/categories/CategoryPageView'
import { audioArchiveHref, isAudioCategory } from '@/modules/audio/lib/isAudioCategory'
import { galleryArchiveHref, isGalleryCategory } from '@/modules/galleries/lib/isGalleryCategory'
import { isTweetsCategory, tweetsArchiveHref } from '@/modules/micro-posts/lib/isTweetsCategory'
import {
  getAllCategoryStaticParams,
  getCachedCategoryPageData,
  parseCategoryQueryOptions,
  parseCategorySlugWithPage,
} from '@/categories/queryCategoryPageData'
import { generateMeta } from '@/core/seo/generateMeta'
import PageClient from './page.client'
import { skipStaticParams } from '@/core/utilities/skipStaticParams'

type Args = {
  params: Promise<{
    slug: string[]
  }>
  searchParams?: Promise<{
    limit?: string
    sort?: string
  }>
}

export async function generateStaticParams() {
  if (skipStaticParams) return []

  return getAllCategoryStaticParams()
}

export default async function CategoryPage({
  params: paramsPromise,
  searchParams: searchParamsPromise,
}: Args) {
  const [{ slug }, rawSearch] = await Promise.all([
    paramsPromise,
    searchParamsPromise ?? Promise.resolve(undefined),
  ])
  const { segments, page } = parseCategorySlugWithPage(slug || [])
  const queryOptions = parseCategoryQueryOptions(rawSearch)

  if (!segments.length) notFound()

  const data = await getCachedCategoryPageData(segments, page, queryOptions)

  if (!data) {
    return <PayloadRedirects url={`/categories/${segments.map((segment) => decodeURIComponent(segment)).join('/')}`} />
  }

  if (isAudioCategory(data.category)) {
    redirect(audioArchiveHref(page))
  }

  if (isGalleryCategory(data.category)) {
    redirect(galleryArchiveHref(page))
  }

  if (isTweetsCategory(data.category)) {
    redirect(tweetsArchiveHref())
  }

  // Custom page categories don't use post pagination
  if (page > 1 && data.category.customPage) notFound()
  if (page > 1 && !data.posts.docs.length) notFound()
  if (data.posts.totalPages && page > data.posts.totalPages) notFound()

  return (
    <>
      <PageClient />
      <CategoryPageView data={data} />
    </>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug } = await paramsPromise
  const { segments, page } = parseCategorySlugWithPage(slug || [])

  if (!segments.length) return {}

  const data = await getCachedCategoryPageData(segments, 1)
  const meta = await generateMeta({ doc: data?.category ?? null })

  if (page <= 1) return meta

  return {
    ...meta,
    title: meta.title ? `${meta.title} — Page ${page}` : `Category — Page ${page}`,
  }
}
