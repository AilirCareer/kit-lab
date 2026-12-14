import Link from 'next/link'
import React, { Suspense } from 'react'
import { ArrowRight, Mail, Layers, TrendingUp } from 'lucide-react'

import { Media } from '@/components/Media'
import { Pagination } from '@/components/Pagination'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishCategory } from '@/core/utilities/language'

import { CategoryBrowseBar } from './CategoryBrowseBar'
import { CategoryHero } from './CategoryHero'
import { SubcategoryGrid } from './SubcategoryGrid'
import type { CategoryLayoutProps } from './types'
import { CATEGORY_LIMIT_OPTIONS, CATEGORY_POSTS_LIMIT } from '../queryCategoryPageData'

export const MagazineCategoryLayout: React.FC<CategoryLayoutProps> = ({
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
  const currentPage = posts.page || 1
  const isFirstPage = currentPage === 1
  const featured = isFirstPage ? posts.docs[0] : undefined
  const mainGridPosts = isFirstPage ? posts.docs.slice(1) : posts.docs
  const trendingList = (isFirstPage ? posts.docs.slice(1) : posts.docs).slice(0, 4)
  const featuredDescription = sanitizeText(featured?.meta?.description)
  const featuredImage = featured?.meta?.image

  return (
    <div className="pt-8 pb-24" dir={isEnglish ? 'ltr' : 'rtl'} lang={isEnglish ? 'en' : 'ar'}>
      <CategoryHero category={category} isEnglish={isEnglish} totalPosts={posts.totalDocs} />

      {showChildren ? (
        <div className="mb-10">
          <SubcategoryGrid categories={children} isEnglish={isEnglish} variant="pills" />
        </div>
      ) : null}

      {featured ? (
        <div className="container mb-12">
          <Link
            href={`/posts/${featured.slug}`}
            className="group relative grid items-center gap-6 overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/25 sm:p-6 lg:grid-cols-12"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-muted lg:col-span-7">
              {featuredImage && typeof featuredImage === 'object' ? (
                <Media
                  fill
                  imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  resource={featuredImage}
                />
              ) : null}
              <div className="absolute start-3 top-3 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground">
                <span>{isEnglish ? 'Featured' : 'مقال بارز'}</span>
              </div>
            </div>

            <div className="flex flex-col justify-center p-2 sm:p-4 lg:col-span-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span>{isEnglish ? 'Featured Story' : 'تغطية خاصة'}</span>
              </div>

              <h2 className="mb-4 text-2xl font-bold leading-tight text-foreground group-hover:underline underline-offset-4 sm:text-3xl">
                {featured.title}
              </h2>

              {featuredDescription ? (
                <p className="mb-6 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {featuredDescription}
                </p>
              ) : null}

              <div className="flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {isEnglish ? 'Read Full Report' : 'اقرأ التقرير الكامل'}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </div>
              </div>
            </div>
          </Link>
        </div>
      ) : null}

      <div className="container">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <CategoryBrowseBar
              basePath={path}
              defaultLimit={CATEGORY_POSTS_LIMIT}
              isEnglish={isEnglish}
              limit={limit}
              limitOptions={CATEGORY_LIMIT_OPTIONS}
              page={currentPage}
              sort={sort}
              totalDocs={posts.totalDocs}
              totalPages={posts.totalPages}
            />

            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <h3 className="flex items-center gap-2 text-xl font-bold text-foreground">
                <Layers className="h-5 w-5 text-muted-foreground" />
                <span>
                  {isEnglish
                    ? `Latest in ${category.title}`
                    : `أحدث تقارير ${category.title}`}
                </span>
              </h3>
              <span className="text-xs font-medium text-muted-foreground">
                {isEnglish
                  ? `Page ${posts.page} of ${posts.totalPages || 1}`
                  : `صفحة ${posts.page} من ${posts.totalPages || 1}`}
              </span>
            </div>

            {mainGridPosts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {mainGridPosts.map((post) => {
                  const desc = sanitizeText(post?.meta?.description)
                  const img = post?.meta?.image

                  return (
                    <article
                      key={post.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/25"
                    >
                      <div>
                        <Link
                          href={`/posts/${post.slug}`}
                          className="relative mb-3.5 block aspect-[16/10] overflow-hidden rounded-lg border border-border bg-muted"
                        >
                          {img && typeof img === 'object' ? (
                            <Media
                              fill
                              imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                              resource={img}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                              {isEnglish ? 'Article' : 'صورة التقرير'}
                            </div>
                          )}
                        </Link>

                        <Link href={`/posts/${post.slug}`}>
                          <h4 className="mb-2 line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:underline underline-offset-4">
                            {post.title}
                          </h4>
                        </Link>

                        {desc && (
                          <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {desc}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {isEnglish ? 'Read more' : 'قراءة المزيد'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                {isEnglish
                  ? 'No additional articles available in this category.'
                  : 'لا توجد تقارير إضافية في هذا القسم حالياً.'}
              </div>
            )}

            {posts.totalPages > 1 && posts.page ? (
              <div className="mt-10">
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
              </div>
            ) : null}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2 border-b border-border pb-3 text-sm font-semibold text-foreground">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span>{isEnglish ? 'Recent in this section' : 'الأكثر قراءة في هذا القسم'}</span>
              </div>

              <div className="space-y-3.5">
                {trendingList.map((item, idx) => (
                  <Link
                    key={item.id || idx}
                    href={`/posts/${item.slug}`}
                    className="group/item flex items-start gap-3 transition-colors"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-xs font-semibold tabular-nums text-foreground transition-colors group-hover/item:bg-primary group-hover/item:text-primary-foreground">
                      {idx + 1}
                    </span>
                    <h5 className="line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover/item:underline underline-offset-4">
                      {item.title}
                    </h5>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                <Mail className="h-4 w-4" />
              </div>
              <h4 className="mb-1 text-base font-semibold text-foreground">
                {isEnglish ? `Newsletter: ${category.title}` : `نشرة ${category.title}`}
              </h4>
              <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
                {isEnglish
                  ? 'Subscribe to receive highlights and updates from this section.'
                  : 'اشترك لتصلك أهم التقارير والتحليلات الصادرة في هذا القسم.'}
              </p>
              <div className="space-y-2">
                <input
                  type="email"
                  placeholder={isEnglish ? 'Enter your email...' : 'أدخل بريدك الإلكتروني...'}
                  className="min-h-[44px] w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <button
                  type="button"
                  className="min-h-[44px] w-full cursor-pointer rounded-md bg-primary py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isEnglish ? 'Subscribe' : 'اشتراك'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
