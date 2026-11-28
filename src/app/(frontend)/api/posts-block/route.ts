import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import { NextResponse, type NextRequest } from 'next/server'
import { withSanitizedPostDescription } from '@/core/search/sanitizeText'
import { clampPagination } from '@/core/utilities/clampPagination'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const { page, limit } = clampPagination(
    parseInt(searchParams.get('page') || '1', 10),
    parseInt(searchParams.get('limit') || '9', 10),
    { defaultLimit: 9, maxLimit: 50 },
  )
  const populateBy = searchParams.get('populateBy') || 'all'
  const categoryIds = searchParams.get('categories')?.split(',').filter(Boolean) || []
  const categoryContextId = searchParams.get('categoryContextId') || null

  try {
    const payload = await getPayload({ config: configPromise })

    let targetCategoryIds: (string | number)[] = []

    if (populateBy === 'currentCategory' && categoryContextId) {
      targetCategoryIds = [categoryContextId]
    } else if (populateBy === 'categories' && categoryIds.length > 0) {
      targetCategoryIds = categoryIds
    }

    const whereConditions: Where[] = [{ _status: { equals: 'published' } }]

    if (targetCategoryIds.length > 0) {
      whereConditions.push({
        categories: {
          in: targetCategoryIds,
        },
      })
    }

    const fetched = await payload.find({
      collection: 'posts',
      depth: 2,
      limit,
      page,
      sort: '-publishedAt',
      overrideAccess: false,
      where: {
        and: whereConditions,
      },
    })

    return NextResponse.json({
      docs: fetched.docs.map(withSanitizedPostDescription),
      page: fetched.page,
      totalPages: fetched.totalPages,
      totalDocs: fetched.totalDocs,
      hasNextPage: fetched.hasNextPage,
      hasPrevPage: fetched.hasPrevPage,
    })
  } catch (error) {
    console.error('Error fetching posts-block API route:', error)
    return NextResponse.json({ error: 'Failed to fetch posts' }, { status: 500 })
  }
}
