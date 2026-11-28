import React, { Suspense } from 'react'
import { Layers } from 'lucide-react'

import { CollectionArchive } from '@/components/CollectionArchive'
import { Pagination } from '@/components/Pagination'
import { isEnglishCategory } from '@/core/utilities/language'

import { CategoryHero } from './CategoryHero'
import { SubcategoryGrid } from './SubcategoryGrid'
import type { CategoryLayoutProps } from './types'

export const DefaultCategoryLayout: React.FC<CategoryLayoutProps> = ({
  category,
  children,
  isEnglish: isEnglishFromProps,
  posts,
  path,
}) => {
  const isEnglish = isEnglishFromProps ?? isEnglishCategory(category)
  const showChildren = category.showSubcategories !== false && children.length > 0

  return (
    <div className="pt-6 pb-24" dir={isEnglish ? 'ltr' : 'rtl'} lang={isEnglish ? 'en' : 'ar'}>
      {/* Category Hero */}
      <CategoryHero category={category} isEnglish={isEnglish} totalPosts={posts.totalDocs} />

      {/* Subcategories (if any exist) */}
      {showChildren ? (
        <div className="mb-10">
          <div className="container mb-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#6a0000] dark:text-red-400" />
              <span>{isEnglish ? 'Subcategories' : 'التصنيفات الفرعية'}</span>
            </h2>
          </div>
          <SubcategoryGrid categories={children} isEnglish={isEnglish} />
        </div>
      ) : null}

      {/* Articles Grid */}
      <CollectionArchive isEnglish={isEnglish} posts={posts.docs} />

      {/* Pagination */}
      <div className="container mt-12">
        {posts.totalPages > 1 && posts.page ? (
          <Suspense fallback={null}>
            <Pagination
              basePath={path}
              isEnglish={isEnglish}
              page={posts.page}
              totalPages={posts.totalPages}
            />
          </Suspense>
        ) : null}
      </div>
    </div>
  )
}

