import React, { Suspense } from 'react'
import { Compass, Newspaper } from 'lucide-react'

import { CollectionArchive } from '@/components/CollectionArchive'
import { Pagination } from '@/components/Pagination'
import { isEnglishCategory } from '@/core/utilities/language'

import { CategoryBrowseBar } from './CategoryBrowseBar'
import { CategoryHero } from './CategoryHero'
import { SubcategoryGrid } from './SubcategoryGrid'
import type { CategoryLayoutProps } from './types'
import { CATEGORY_HUB_LIMIT_OPTIONS, CATEGORY_HUB_POSTS_LIMIT } from '../queryCategoryPageData'

export const HubCategoryLayout: React.FC<CategoryLayoutProps> = ({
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
    <div className="pt-8 pb-24" dir={isEnglish ? 'ltr' : 'rtl'} lang={isEnglish ? 'en' : 'ar'}>
      <CategoryHero category={category} isEnglish={isEnglish} totalPosts={posts.totalDocs} />

      {showChildren ? (
        <div className="mb-16">
          <div className="container mb-6">
            <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <Compass className="h-5 w-5 text-muted-foreground" />
              <span>
                {isEnglish
                  ? `Explore Topics in ${category.title}`
                  : `استكشف موضوعات ${category.title}`}
              </span>
            </h2>
          </div>
          <SubcategoryGrid categories={children} isEnglish={isEnglish} variant="hub" />
        </div>
      ) : null}

      {posts.docs.length > 0 ? (
        <>
          <div className="container mb-6 border-b border-border pb-4">
            <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <Newspaper className="h-5 w-5 text-muted-foreground" />
              <span>{isEnglish ? 'Latest Published Articles' : 'أحدث المواد المنشورة'}</span>
            </h2>
          </div>

          <div className="container">
            <CategoryBrowseBar
              basePath={path}
              defaultLimit={CATEGORY_HUB_POSTS_LIMIT}
              isEnglish={isEnglish}
              limit={limit}
              limitOptions={CATEGORY_HUB_LIMIT_OPTIONS}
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
                  limitOptions={[...CATEGORY_HUB_LIMIT_OPTIONS]}
                  page={posts.page}
                  totalDocs={posts.totalDocs}
                  totalPages={posts.totalPages}
                />
              </Suspense>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  )
}
