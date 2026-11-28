import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, Calendar, Clock, User } from 'lucide-react'
import type { Post } from '@/payload-types'
import { Media } from '@/components/Media'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { sanitizeText } from '@/core/search/sanitizeText'

interface GridClientProps {
  style?:
    | 'portalSpeeches'
    | 'leadAside'
    | 'bentoMosaic'
    | 'coverStack'
    | 'editorialSplit'
    | 'spotlightRail'
    | null
  title?: string | null
  subtitle?: string | null
  posts: Post[]
  showCategories?: boolean | null
  showAuthor?: boolean | null
}

export const GridClient: React.FC<GridClientProps> = ({
  style = 'portalSpeeches',
  title,
  subtitle,
  posts: rawPosts,
  showCategories = true,
  showAuthor = true,
}) => {
  if (!rawPosts || rawPosts.length === 0) return null

  // Sanitize all post titles & descriptions to remove &nbsp; and HTML entities
  const posts = rawPosts.map((post) => ({
    ...post,
    title: sanitizeText(post.title),
    meta: post.meta
      ? {
          ...post.meta,
          title: sanitizeText(post.meta.title),
          description: sanitizeText(post.meta.description),
        }
      : post.meta,
  }))

  const getPostImage = (post: Post) => {
    if (post.heroImage && typeof post.heroImage === 'object') return post.heroImage
    if (post.meta?.image && typeof post.meta.image === 'object') return post.meta.image
    return null
  }

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null
    return new Date(dateStr).toLocaleDateString('ar', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatIndex = (n: number) =>
    n.toLocaleString('ar-EG', { minimumIntegerDigits: 2 })

  const getCategoryTitles = (post: Post) => {
    if (!post.categories || !Array.isArray(post.categories)) return []
    return post.categories
      .map((cat) => (typeof cat === 'object' ? cat.title : null))
      .filter(Boolean) as string[]
  }

  const getAuthorName = (post: Post) => {
    if (post.populatedAuthors && post.populatedAuthors.length > 0) {
      return post.populatedAuthors[0]?.name || 'فريق التحرير'
    }
    return 'فريق التحرير'
  }

  const Header = () =>
    title || (subtitle && !subtitle.includes('مختارات من أبرز القصص')) ? (
      <div className="mb-8 max-w-3xl">
        {title && (
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h2>
        )}
        {subtitle && !subtitle.includes('مختارات من أبرز القصص') && (
          <p className="mt-2 text-base text-muted-foreground">{subtitle}</p>
        )}
      </div>
    ) : null

  /* ========================================================================
     PORTAL STYLE: Portal Speeches (الكلمات والمشاركات - Balanced Magazine Grid)
     ======================================================================== */
  if (style === 'portalSpeeches') {
    const [lead, ...aside] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)
    const categoryBadge = leadCategories[0] || 'الكلمات والمشاركات'

    return (
      <section className="py-6" dir="rtl" lang="ar">
        <PortalSectionHeader
          title={title || 'الكلمات و المشاركات'}
          subtitle={
            subtitle && !subtitle.includes('مختارات من أبرز القصص')
              ? subtitle
              : undefined
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-stretch">
          {/* Right Lead Story (Col-span-5) - Balanced Structured Card */}
          <article className="group flex flex-col justify-between overflow-hidden rounded-3xl bg-card border border-border/70 shadow-sm transition-all duration-300 hover:shadow-xl hover:border-[#6a0000]/40 lg:col-span-5 p-4 sm:p-5">
            <div>
              {/* Image Container with 16:10 ratio & category badge */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-muted mb-4">
                <Link
                  href={`/posts/${lead.slug}`}
                  className="block h-full w-full"
                  aria-label={lead.title}
                >
                  {leadImage ? (
                    <>
                      <Media
                        fill
                        resource={leadImage}
                        size="45vw"
                        imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                    </>
                  ) : (
                    <CategoryFallbackCover
                      category={lead.categories?.[0] as any}
                      title={lead.title}
                    />
                  )}
                </Link>

                {leadImage && showCategories !== false && (
                  <div className="pointer-events-none absolute bottom-3 start-3 z-10">
                    <span className="rounded-full bg-[#6a0000] px-3.5 py-1 text-xs font-bold text-white shadow-md backdrop-blur-md">
                      {categoryBadge}
                    </span>
                  </div>
                )}
              </div>

              {/* Lead Content */}
              <div>
                {leadDate && (
                  <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground/80" />
                    <span>{leadDate}</span>
                  </div>
                )}
                <h3 className="text-base sm:text-lg lg:text-xl font-black leading-snug text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-3 mb-2.5">
                  <Link href={`/posts/${lead.slug}`}>{lead.title}</Link>
                </h3>
                {lead.meta?.description && (
                  <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground line-clamp-2 mb-4">
                    {lead.meta.description}
                  </p>
                )}
              </div>
            </div>

            {/* Lead Footer CTA */}
            <div className="pt-3 border-t border-border/40 flex items-center justify-between">
              <Link
                href={`/posts/${lead.slug}`}
                className="group/btn inline-flex items-center gap-2 rounded-xl bg-[#6a0000] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#520000] hover:shadow-md active:scale-95"
              >
                <span>أكمل القراءة</span>
                <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:-translate-x-1" />
              </Link>
            </div>
          </article>

          {/* Left Grid: 2 sub-columns of modern compact cards (Col-span-7) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-7">
            {aside.slice(0, 4).map((post) => {
              const image = getPostImage(post)
              const postDate = formatDate(post.publishedAt || post.createdAt)

              return (
                <article
                  key={post.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-card/80 backdrop-blur-sm border border-border/60 p-3.5 transition-all duration-300 hover:border-[#6a0000]/35 hover:bg-card hover:shadow-md hover:-translate-y-1"
                >
                  <Link
                    href={`/posts/${post.slug}`}
                    className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted block mb-3"
                    aria-label={post.title}
                  >
                    {image ? (
                      <>
                        <Media
                          fill
                          resource={image}
                          size="25vw"
                          imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-60" />
                      </>
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                      />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      {postDate && (
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                          <Clock className="h-3 w-3 text-muted-foreground/80" />
                          <span>{postDate}</span>
                        </div>
                      )}
                      <h4 className="text-xs sm:text-[13px] font-bold leading-snug text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 line-clamp-3">
                        <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                      </h4>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  /* ========================================================================
     STYLE 1: LEAD + ASIDE — Classic magazine (1 large + stacked side)
     ======================================================================== */
  if (style === 'leadAside') {
    const [lead, ...aside] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)

    return (
      <section className="py-8" dir="rtl" lang="ar">
        <Header />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Lead story */}
          <article className="group relative overflow-hidden rounded-3xl border border-border bg-card lg:col-span-7">
            <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
            <div className="relative aspect-[16/11] w-full overflow-hidden bg-muted lg:aspect-auto lg:min-h-[480px]">
              {leadImage ? (
                <>
                  <Media
                    fill
                    resource={leadImage}
                    size="70vw"
                    imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                </>
              ) : (
                <CategoryFallbackCover
                  category={lead.categories?.[0] as any}
                  title={lead.title}
                />
              )}
              <div className="absolute inset-x-0 bottom-0 z-[1] p-6 md:p-8 text-start text-white">
                {showCategories && leadCategories[0] && (
                  <span className="mb-3 inline-block rounded-full bg-[#6a0000] px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-md">
                    {leadCategories[0]}
                  </span>
                )}
                <h3 className="max-w-xl text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
                  {lead.title}
                </h3>
                {lead.meta?.description && (
                  <p className="mt-3 max-w-xl text-sm text-white/80 line-clamp-2 md:text-base">
                    {lead.meta.description}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/75">
                  {showAuthor && (
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" />
                      {leadAuthor}
                    </span>
                  )}
                  {leadDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {leadDate}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* Aside stack */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {aside.slice(0, 4).map((post) => {
              const image = getPostImage(post)
              const categories = getCategoryTitles(post)
              const date = formatDate(post.publishedAt || post.createdAt)

              return (
                <article
                  key={post.id}
                  className="group flex min-h-[112px] flex-row gap-4 overflow-hidden rounded-2xl border border-border bg-card p-3 transition-all hover:border-[#6a0000]/40 hover:shadow-lg"
                >
                  <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-32">
                    {image ? (
                      <Media
                        fill
                        resource={image}
                        size="20vw"
                        imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={post.categories?.[0] as any}
                        title={post.title}
                      />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center text-start">
                    {showCategories && categories[0] && (
                      <span className="mb-1 text-[11px] font-semibold tracking-wide text-[#6a0000] dark:text-red-400">
                        {categories[0]}
                      </span>
                    )}
                    <h3 className="text-base font-bold tracking-tight text-foreground line-clamp-2 transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 sm:text-lg">
                      <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                    </h3>
                    {date && <p className="mt-1.5 text-xs text-muted-foreground">{date}</p>}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  /* ========================================================================
     STYLE 2: BENTO MOSAIC — Asymmetric modern card mosaic
     ======================================================================== */
  if (style === 'bentoMosaic') {
    const items = posts.slice(0, 5)

    return (
      <section className="py-8" dir="rtl" lang="ar">
        <Header />
        <div className="grid auto-rows-[180px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:auto-rows-[200px]">
          {items.map((post, index) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const author = getAuthorName(post)

            const spanClass =
              index === 0
                ? 'sm:col-span-2 lg:col-span-3 lg:row-span-2'
                : index === 1
                  ? 'lg:col-span-3 lg:row-span-1'
                  : index === 2
                    ? 'lg:col-span-2 lg:row-span-1'
                    : index === 3
                      ? 'lg:col-span-2 lg:row-span-1'
                      : 'lg:col-span-2 lg:row-span-1'

            return (
              <article
                key={post.id}
                className={`group relative overflow-hidden rounded-3xl border border-border bg-card ${spanClass}`}
              >
                <Link
                  href={`/posts/${post.slug}`}
                  className="absolute inset-0 z-10"
                  aria-label={post.title}
                />
                <div className="absolute inset-0">
                  {image ? (
                    <>
                      <Media
                        fill
                        resource={image}
                        size="50vw"
                        imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    </>
                  ) : (
                    <CategoryFallbackCover
                      category={post.categories?.[0] as any}
                      title={post.title}
                    />
                  )}
                </div>
                <div className="absolute inset-x-0 bottom-0 z-[1] p-5 text-start text-white">
                  {showCategories && categories[0] && (
                    <span className="mb-2 inline-block rounded-md bg-[#6a0000] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-sm">
                      {categories[0]}
                    </span>
                  )}
                  <h3
                    className={`font-bold tracking-tight ${
                      index === 0 ? 'text-2xl md:text-3xl line-clamp-3' : 'text-lg line-clamp-2'
                    }`}
                  >
                    {post.title}
                  </h3>
                  {index === 0 && showAuthor && (
                    <p className="mt-2 text-xs text-white/75">{author}</p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  /* ========================================================================
     STYLE 3: COVER STACK — Full-bleed lead + secondary row
     ======================================================================== */
  if (style === 'coverStack') {
    const [lead, ...rest] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)

    return (
      <section className="py-8" dir="rtl" lang="ar">
        <Header />

        <article className="group relative mb-6 overflow-hidden rounded-[2rem] border border-border bg-slate-950 text-white shadow-xl">
          <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
          <div className="relative min-h-[380px] md:min-h-[480px]">
            {leadImage ? (
              <>
                <Media
                  fill
                  resource={leadImage}
                  size="100vw"
                  imgClassName="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/10" />
              </>
            ) : (
              <CategoryFallbackCover
                category={lead.categories?.[0] as any}
                title={lead.title}
              />
            )}
            <div className="relative z-[1] flex min-h-[380px] flex-col justify-end p-6 md:min-h-[480px] md:p-12">
              {showCategories && leadCategories[0] && (
                <span className="mb-4 w-fit rounded-full bg-[#6a0000] px-3.5 py-1 text-xs font-bold tracking-wide text-white">
                  {leadCategories[0]}
                </span>
              )}
              <h3 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
                {lead.title}
              </h3>
              {lead.meta?.description && (
                <p className="mt-4 max-w-2xl text-base text-white/80 line-clamp-2 md:text-lg">
                  {lead.meta.description}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-5 text-sm text-white/75">
                {showAuthor && (
                  <span className="inline-flex items-center gap-2">
                    <User className="h-4 w-4 text-[#6a0000]" />
                    {leadAuthor}
                  </span>
                )}
                {leadDate && (
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#6a0000]" />
                    {leadDate}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  اقرأ القصة
                  <ArrowUpRight className="h-4 w-4 scale-x-[-1]" />
                </span>
              </div>
            </div>
          </div>
        </article>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rest.slice(0, 4).map((post) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)

            return (
              <article
                key={post.id}
                className="group overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-[#6a0000]/40 hover:shadow-lg"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {image ? (
                    <Media
                      fill
                      resource={image}
                      size="25vw"
                      imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <CategoryFallbackCover
                      category={post.categories?.[0] as any}
                      title={post.title}
                    />
                  )}
                </div>
                <div className="p-4 text-start">
                  {showCategories && categories[0] && (
                    <span className="text-[11px] font-semibold tracking-wide text-[#6a0000] dark:text-red-400">
                      {categories[0]}
                    </span>
                  )}
                  <h3 className="mt-1 text-base font-bold tracking-tight line-clamp-2 transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  /* ========================================================================
     STYLE 4: EDITORIAL SPLIT — Numbered magazine columns
     ======================================================================== */
  if (style === 'editorialSplit') {
    const [lead, ...rest] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)

    return (
      <section className="py-8" dir="rtl" lang="ar">
        <Header />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <article className="group lg:col-span-7">
            <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-3xl bg-muted">
              <Link
                href={`/posts/${lead.slug}`}
                className="absolute inset-0 z-10"
                aria-label={lead.title}
              />
              {leadImage ? (
                <Media
                  fill
                  resource={leadImage}
                  size="70vw"
                  imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <CategoryFallbackCover
                  category={lead.categories?.[0] as any}
                  title={lead.title}
                />
              )}
            </div>
            <div className="text-start">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <span className="text-sm font-bold text-[#6a0000] dark:text-red-400">{formatIndex(1)}</span>
                {showCategories && leadCategories[0] && (
                  <span className="text-xs font-semibold tracking-wide text-muted-foreground">
                    {leadCategories[0]}
                  </span>
                )}
              </div>
              <h3 className="text-3xl font-extrabold tracking-tight text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400 md:text-4xl">
                <Link href={`/posts/${lead.slug}`}>{lead.title}</Link>
              </h3>
              {lead.meta?.description && (
                <p className="mt-3 max-w-2xl text-muted-foreground line-clamp-3">
                  {lead.meta.description}
                </p>
              )}
              {showAuthor && (
                <p className="mt-4 text-sm font-medium text-foreground">{leadAuthor}</p>
              )}
            </div>
          </article>

          <div className="flex flex-col divide-y divide-border border-s-0 border-border ps-0 lg:col-span-5 lg:border-s lg:ps-10">
            {rest.slice(0, 4).map((post, index) => {
              const categories = getCategoryTitles(post)
              const date = formatDate(post.publishedAt || post.createdAt)
              const num = formatIndex(index + 2)

              return (
                <article key={post.id} className="group py-5 first:pt-0 last:pb-0">
                  <div className="mb-2 flex items-center gap-3">
                    <span className="text-sm font-bold text-[#6a0000] dark:text-red-400">{num}</span>
                    {showCategories && categories[0] && (
                      <span className="text-[11px] font-semibold tracking-wide text-muted-foreground">
                        {categories[0]}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>
                  {post.meta?.description && (
                    <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                      {post.meta.description}
                    </p>
                  )}
                  {date && <p className="mt-2 text-xs text-muted-foreground">{date}</p>}
                </article>
              )
            })}
          </div>
        </div>
      </section>
    )
  }

  /* ========================================================================
     STYLE 5: SPOTLIGHT RAIL — Center focus + side story rails
     ======================================================================== */
  const [lead, second, third, ...more] = posts
  const sideLeft = [second, ...more.slice(0, 1)].filter(Boolean) as Post[]
  const sideRight = [third, ...more.slice(1, 2)].filter(Boolean) as Post[]
  const leadImage = getPostImage(lead)
  const leadCategories = getCategoryTitles(lead)
  const leadAuthor = getAuthorName(lead)
  const leadDate = formatDate(lead.publishedAt || lead.createdAt)

  const RailCard = ({ post }: { post: Post }) => {
    const image = getPostImage(post)
    const categories = getCategoryTitles(post)
    const date = formatDate(post.publishedAt || post.createdAt)

    return (
      <article className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:border-[#6a0000]/40 hover:shadow-md">
        <div className="relative aspect-[16/11] overflow-hidden bg-muted">
          {image ? (
            <Media
              fill
              resource={image}
              size="25vw"
              imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <CategoryFallbackCover
              category={post.categories?.[0] as any}
              title={post.title}
            />
          )}
        </div>
        <div className="flex flex-1 flex-col p-4 text-start">
          {showCategories && categories[0] && (
            <span className="mb-1 text-[11px] font-semibold tracking-wide text-[#6a0000] dark:text-red-400">
              {categories[0]}
            </span>
          )}
          <h3 className="text-base font-bold tracking-tight line-clamp-3 transition-colors group-hover:text-[#6a0000] dark:group-hover:text-red-400">
            <Link href={`/posts/${post.slug}`}>{post.title}</Link>
          </h3>
          {date && <p className="mt-auto pt-3 text-xs text-muted-foreground">{date}</p>}
        </div>
      </article>
    )
  }

  return (
    <section className="py-8" dir="rtl" lang="ar">
      <Header />
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Start rail (right side in RTL) */}
        <div className="flex flex-col gap-5 lg:col-span-3">
          {sideLeft.map((post) => (
            <RailCard key={post.id} post={post} />
          ))}
        </div>

        {/* Center spotlight */}
        <article className="group relative overflow-hidden rounded-[2rem] border border-border bg-card lg:col-span-6">
          <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
          <div className="relative min-h-[420px] lg:min-h-full lg:h-full">
            {leadImage ? (
              <>
                <Media
                  fill
                  resource={leadImage}
                  size="60vw"
                  imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              </>
            ) : (
              <CategoryFallbackCover
                category={lead.categories?.[0] as any}
                title={lead.title}
              />
            )}
            <div className="absolute inset-x-0 bottom-0 z-[1] p-6 text-start text-white md:p-8">
              {showCategories && leadCategories[0] && (
                <span className="mb-3 inline-block rounded-full bg-[#6a0000] px-3.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-md">
                  {leadCategories[0]}
                </span>
              )}
              <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
                {lead.title}
              </h3>
              {lead.meta?.description && (
                <p className="mt-3 text-sm text-white/80 line-clamp-2 md:text-base">
                  {lead.meta.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/75">
                {showAuthor && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    {leadAuthor}
                  </span>
                )}
                {leadDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {leadDate}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-semibold text-white">
                  اقرأ
                  <ArrowUpRight className="h-3.5 w-3.5 scale-x-[-1]" />
                </span>
              </div>
            </div>
          </div>
        </article>

        {/* End rail (left side in RTL) */}
        <div className="flex flex-col gap-5 lg:col-span-3">
          {sideRight.map((post) => (
            <RailCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  )
}
