import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'
import { NextResponse, type NextRequest } from 'next/server'

import { resolveBookSort } from '@/modules/books/ui/sort'
import { clampPagination } from '@/core/utilities/clampPagination'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const { page, limit } = clampPagination(
    parseInt(searchParams.get('page') || '1', 10),
    parseInt(searchParams.get('limit') || '8', 10),
    { defaultLimit: 8, maxLimit: 50 },
  )
  const populateBy = searchParams.get('populateBy') || 'all'
  const categoryIds = searchParams.get('categories')?.split(',').filter(Boolean) || []
  const search = searchParams.get('search')?.trim() || ''
  const sort = resolveBookSort(searchParams.get('sort'))

  try {
    const payload = await getPayload({ config: configPromise })

    const whereConditions: Where[] = []

    if (populateBy === 'categories' && categoryIds.length > 0) {
      whereConditions.push({
        libraryCategories: {
          in: categoryIds,
        },
      })
    }

    if (search) {
      whereConditions.push({
        or: [
          { title: { contains: search } },
          { description: { contains: search } },
        ],
      })
    }

    const whereClause: Where | undefined =
      whereConditions.length > 1
        ? { and: whereConditions }
        : whereConditions.length === 1
          ? whereConditions[0]
          : undefined

    const fetched = await payload.find({
      collection: 'books',
      depth: 2,
      limit,
      page,
      sort,
      overrideAccess: false,
      ...(whereClause ? { where: whereClause } : {}),
    })

    return NextResponse.json({
      docs: fetched.docs,
      page: fetched.page,
      totalPages: fetched.totalPages,
      totalDocs: fetched.totalDocs,
      hasNextPage: fetched.hasNextPage,
      hasPrevPage: fetched.hasPrevPage,
    })
  } catch (error) {
    console.error('Error fetching books-block API route:', error)
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 })
  }
}
