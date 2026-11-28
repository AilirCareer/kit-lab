import { redirect } from 'next/navigation'
import { resolveCategoryRedirectPath } from '@/categories/queryCategoryPageData'

type Args = {
  params: Promise<{
    pageNumber: string
  }>
  searchParams: Promise<{
    category?: string
  }>
}

export default async function Page({ params: paramsPromise, searchParams: searchParamsPromise }: Args) {
  const { pageNumber } = await paramsPromise
  const { category } = await searchParamsPromise
  const sanitizedPageNumber = Number(pageNumber)

  if (category) {
    const target = await resolveCategoryRedirectPath(category)
    if (target) {
      redirect(sanitizedPageNumber > 1 ? `${target}/page/${sanitizedPageNumber}` : target)
    }
  }

  redirect('/')
}
