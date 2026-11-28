'use client'
import {
  Pagination as PaginationComponent,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { cn } from '@/core/utilities/ui'
import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

export const Pagination: React.FC<{
  basePath?: string
  className?: string
  isEnglish?: boolean
  page: number
  totalPages: number
}> = (props) => {
  const router = useRouter()
  const searchParams = useSearchParams()

  const { basePath = '/posts', className, isEnglish = false, page, totalPages } = props
  const hasNextPage = page < totalPages
  const hasPrevPage = page > 1

  const hasExtraPrevPages = page - 1 > 1
  const hasExtraNextPages = page + 1 < totalPages

  const hrefForPage = (pageNumber: number) => {
    const params = new URLSearchParams(searchParams.toString())
    // Category pages use path-based filtering; drop legacy query param.
    params.delete('category')
    const query = params.toString()
    const normalizedBase = basePath.replace(/\/$/, '') || '/posts'
    const base = pageNumber <= 1 ? normalizedBase : `${normalizedBase}/page/${pageNumber}`
    return query ? `${base}?${query}` : base
  }

  return (
    <div className={cn('my-12', className)} dir={isEnglish ? 'ltr' : 'rtl'}>
      <PaginationComponent>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              disabled={!hasPrevPage}
              isEnglish={isEnglish}
              onClick={() => {
                router.push(hrefForPage(page - 1))
              }}
            />
          </PaginationItem>

          {hasExtraPrevPages && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}

          {hasPrevPage && (
            <PaginationItem>
              <PaginationLink
                onClick={() => {
                  router.push(hrefForPage(page - 1))
                }}
              >
                {page - 1}
              </PaginationLink>
            </PaginationItem>
          )}

          <PaginationItem>
            <PaginationLink
              isActive
              onClick={() => {
                router.push(hrefForPage(page))
              }}
            >
              {page}
            </PaginationLink>
          </PaginationItem>

          {hasNextPage && (
            <PaginationItem>
              <PaginationLink
                onClick={() => {
                  router.push(hrefForPage(page + 1))
                }}
              >
                {page + 1}
              </PaginationLink>
            </PaginationItem>
          )}

          {hasExtraNextPages && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}

          <PaginationItem>
            <PaginationNext
              disabled={!hasNextPage}
              isEnglish={isEnglish}
              onClick={() => {
                router.push(hrefForPage(page + 1))
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </PaginationComponent>
    </div>
  )
}
