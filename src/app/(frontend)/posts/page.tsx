import { redirect } from 'next/navigation'
import { resolveCategoryRedirectPath } from '@/categories/queryCategoryPageData'

type Args = {
  searchParams: Promise<{
    category?: string
    page?: string
  }>
}

export default async function PostsPage({ searchParams: searchParamsPromise }: Args) {
  const { category } = await searchParamsPromise

  if (category) {
    const target = await resolveCategoryRedirectPath(category)
    if (target) redirect(target)
  }

  redirect('/')
}
