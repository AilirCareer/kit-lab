import React, { Suspense } from 'react'
import { Layers } from 'lucide-react'

import { CollectionArchive } from '@/components/CollectionArchive'
import { Pagination } from '@/components/Pagination'
import { isEnglishCategory } from '@/core/utilities/language'

import { CategoryBrowseBar } from './CategoryBrowseBar'
import { CategoryHero } from './CategoryHero'
import { SubcategoryGrid } from './SubcategoryGrid'
import type { CategoryLayoutProps } from './types'
import { CATEGORY_LIMIT_OPTIONS, CATEGORY_POSTS_LIMIT } from '../queryCategoryPageData'

export const DefaultCategoryLayout: React.FC<CategoryLayoutProps> = ({
  category,
  children,
  isEnglish: isEnglishFromProps,
  posts,
  path,
  limit,
  sort,
}) => {
  const isEnglish = isEnglishFromProps ?? isEnglishCategory(category)
  const showChildren = category.showSubcategories !== false && children.length > 0

  return (
    <div className="pt-6 pb-24" dir={isEnglish ? 'ltr' : 'rtl'} lang={isEnglish ? 'en' : 'ar'}>
      <CategoryHero category={category} isEnglish={isEnglish} totalPosts={posts.totalDocs} />

      {showChildren ? (
        <div className="mb-10">
          <div className="container mb-4">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span>{isEnglish ? 'Subcategories' : 'التصنيفات الفرعية'}</span>
            </h2>
          </div>
          <SubcategoryGrid categories={children} isEnglish={isEnglish} />
        </div>
      ) : null}

      <div className="container">
        <CategoryBrowseBar
          basePath={path}
          defaultLimit={CATEGORY_POSTS_LIMIT}
          isEnglish={isEnglish}
          limit={limit}
          limitOptions={CATEGORY_LIMIT_OPTIONS}
          page={posts.page || 1}
          sort={sort}
          totalDocs={posts.totalDocs}
          totalPages={posts.totalPages}
        />
      </div>

      <CollectionArchive isEnglish={isEnglish} posts={posts.docs} />

      <div className="container mt-12">
        {posts.totalPages > 1 && posts.page ? (
          <Suspense fallback={null}>
            <Pagination
              basePath={path}
              isEnglish={isEnglish}
              limit={limit}
              limitOptions={[...CATEGORY_LIMIT_OPTIONS]}
              page={posts.page}
              totalDocs={posts.totalDocs}
              totalPages={posts.totalPages}
            />
          </Suspense>
        ) : null}
      </div>
    </div>
  )
}
