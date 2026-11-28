import Link from 'next/link'
import React, { Suspense } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  Layers,
  Flame,
} from 'lucide-react'

import { Media } from '@/components/Media'
import { Pagination } from '@/components/Pagination'
import { sanitizeText } from '@/core/search/sanitizeText'
import { isEnglishCategory } from '@/core/utilities/language'
import { cn } from '@/core/utilities/ui'

import { CategoryHero } from './CategoryHero'
import { SubcategoryGrid } from './SubcategoryGrid'
import type { CategoryLayoutProps } from './types'

export const MagazineCategoryLayout: React.FC<CategoryLayoutProps> = ({
  category,
  children,
  isEnglish: isEnglishFromProps,
  posts,
  path,
}) => {
  const isEnglish = isEnglishFromProps ?? isEnglishCategory(category)
  const showChildren = category.showSubcategories !== false && children.length > 0
  const [featured, ...rest] = posts.docs
  const featuredDescription = sanitizeText(featured?.meta?.description)
  const featuredImage = featured?.meta?.image

  // Trending items for sidebar
  const trendingList = rest.slice(0, 4)
  const mainGridPosts = rest.slice(0, 8)

  return (
    <div className="pt-8 pb-24" dir={isEnglish ? 'ltr' : 'rtl'} lang={isEnglish ? 'en' : 'ar'}>
      {/* Category Hero */}
      <CategoryHero category={category} isEnglish={isEnglish} totalPosts={posts.totalDocs} />

      {/* Subcategory Pills */}
      {showChildren ? (
        <div className="mb-10">
          <SubcategoryGrid categories={children} isEnglish={isEnglish} variant="pills" />
        </div>
      ) : null}

      {/* Featured Lead Story */}
      {featured ? (
        <div className="container mb-12">
          <Link
            href={`/posts/${featured.slug}`}
            className="group relative grid gap-6 lg:grid-cols-12 items-center overflow-hidden rounded-3xl border border-border/80 bg-card p-4 sm:p-6 shadow-md transition-all duration-300 hover:border-red-500/40 hover:shadow-xl hover:shadow-red-500/5"
          >
            {/* Image Side */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted lg:col-span-7">
              {featuredImage && typeof featuredImage === 'object' ? (
                <Media
                  fill
                  imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                  resource={featuredImage}
                />
              ) : null}
              <div
                className={cn(
                  'absolute top-3 rounded-full bg-red-600/90 px-3 py-1 text-xs font-bold text-white backdrop-blur-md flex items-center gap-1.5 shadow-md',
                  isEnglish ? 'left-3' : 'right-3',
                )}
              >
                <span>{isEnglish ? 'Featured Article' : 'مقال بارز في القسم'}</span>
              </div>
            </div>

            {/* Content Side */}
            <div className="p-2 sm:p-4 lg:col-span-5 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400 mb-3">
                <span className="h-2 w-2 rounded-full bg-red-600" />
                <span>{isEnglish ? 'Special Coverage' : 'تغطية خاصة'}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black leading-tight text-foreground group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors mb-4">
                {featured.title}
              </h2>

              {featuredDescription ? (
                <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed mb-6">
                  {featuredDescription}
                </p>
              ) : null}

              <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {isEnglish ? 'Read Full Report' : 'اقرأ التقرير الكامل'}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400 group-hover:bg-red-600 group-hover:text-white transition-colors">
                  {isEnglish ? (
                    <ArrowRight className="h-4 w-4" />
                  ) : (
                    <ArrowLeft className="h-4 w-4" />
                  )}
                </div>
              </div>
            </div>
          </Link>
        </div>
      ) : null}

      {/* Main Grid + Sidebar Layout */}
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Posts Stream */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Layers className="h-5 w-5 text-red-600" />
                <span>
                  {isEnglish
                    ? `Latest Articles in ${category.title}`
                    : `أحدث تقارير ${category.title}`}
                </span>
              </h3>
              <span className="text-xs font-semibold text-muted-foreground">
                {isEnglish
                  ? `Page ${posts.page} of ${posts.totalPages || 1}`
                  : `صفحة ${posts.page} من ${posts.totalPages || 1}`}
              </span>
            </div>

            {mainGridPosts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {mainGridPosts.map((post) => {
                  const desc = sanitizeText(post?.meta?.description)
                  const img = post?.meta?.image

                  return (
                    <article
                      key={post.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-red-500/30 hover:shadow-lg"
                    >
                      <div>
                        {/* Post Image */}
                        <Link href={`/posts/${post.slug}`} className="block overflow-hidden rounded-xl bg-muted aspect-[16/10] relative mb-3.5">
                          {img && typeof img === 'object' ? (
                            <Media
                              fill
                              imgClassName="object-cover transition-transform duration-300 group-hover:scale-105"
                              resource={img}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                              {isEnglish ? 'Article Cover' : 'صورة التقرير'}
                            </div>
                          )}
                        </Link>

                        {/* Title */}
                        <Link href={`/posts/${post.slug}`}>
                          <h4 className="text-base font-bold text-foreground leading-snug line-clamp-2 mb-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                            {post.title}
                          </h4>
                        </Link>

                        {/* Excerpt */}
                        {desc && (
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-3">
                            {desc}
                          </p>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="pt-3 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="font-semibold text-red-600 dark:text-red-400">
                          {isEnglish ? 'Read More' : 'قراءة المزيد'}
                        </span>
                        {isEnglish ? (
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        ) : (
                          <ArrowLeft className="h-3.5 w-3.5 text-muted-foreground group-hover:-translate-x-1 transition-transform" />
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
                {isEnglish
                  ? 'No additional articles available in this category.'
                  : 'لا توجد تقارير إضافية في هذا القسم حالياً.'}
              </div>
            )}

            {/* Pagination */}
            {posts.totalPages > 1 && posts.page ? (
              <div className="mt-10">
                <Suspense fallback={null}>
                  <Pagination
                    basePath={path}
                    isEnglish={isEnglish}
                    page={posts.page}
                    totalPages={posts.totalPages}
                  />
                </Suspense>
              </div>
            ) : null}
          </div>

          {/* Sticky Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Trending in Category */}
            <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground mb-4 pb-3 border-b border-border">
                <Flame className="h-4 w-4 text-red-600" />
                <span>{isEnglish ? 'Most Read in This Section' : 'الأكثر قراءة في هذا القسم'}</span>
              </div>

              <div className="space-y-3.5">
                {trendingList.map((item, idx) => (
                  <Link
                    key={item.id || idx}
                    href={`/posts/${item.slug}`}
                    className="group/item flex items-start gap-3 transition-colors"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-xs font-black text-red-600 dark:text-red-400 group-hover/item:bg-red-600 group-hover/item:text-white transition-colors">
                      {idx + 1}
                    </span>
                    <h5 className="text-xs font-bold text-foreground leading-snug line-clamp-2 group-hover/item:text-red-600 dark:group-hover/item:text-red-400 transition-colors">
                      {item.title}
                    </h5>
                  </Link>
                ))}
              </div>
            </div>

            {/* Category Newsletter Box */}
            <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-linear-to-br from-red-950/20 to-card p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white mb-3 shadow-xs">
                <Mail className="h-5 w-5" />
              </div>
              <h4 className="text-base font-bold text-foreground mb-1">
                {isEnglish ? `Newsletter: ${category.title}` : `نشرة ${category.title}`}
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                {isEnglish
                  ? 'Subscribe to receive weekly highlights and analysis from this section.'
                  : 'اشترك لتصلك أهم التقارير والتحليلات الصادرة في هذا القسم أسبوعياً.'}
              </p>
              <div className="space-y-2">
                <input
                  type="email"
                  placeholder={isEnglish ? 'Enter your email address...' : 'أدخل بريدك الإلكتروني...'}
                  className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:border-red-500 focus:outline-hidden"
                />
                <button className="w-full rounded-xl bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700 transition-colors cursor-pointer">
                  {isEnglish ? 'Subscribe Now' : 'اشتراك الآن'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

