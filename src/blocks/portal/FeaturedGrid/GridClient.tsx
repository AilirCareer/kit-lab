import React from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Calendar, Clock, User } from 'lucide-react'
import type { Post } from '@/payload-types'
import { Media } from '@/components/Media'
import { PortalSectionHeader } from '@/components/PortalSectionHeader'
import { CategoryFallbackCover } from '@/components/CategoryFallbackCover'
import { siteConfig } from '@/config/site.config'
import { tLabel } from '@/core/i18n'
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

  const localeCode = siteConfig.locale.defaultLanguage === 'ar' ? 'ar' : 'en-US'

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return null
    return new Date(dateStr).toLocaleDateString(localeCode, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatIndex = (n: number) => String(n).padStart(2, '0')

  const getCategoryTitles = (post: Post) => {
    if (!post.categories || !Array.isArray(post.categories)) return []
    return post.categories
      .map((cat) => (typeof cat === 'object' ? cat.title : null))
      .filter(Boolean) as string[]
  }

  const getAuthorName = (post: Post) => {
    if (post.populatedAuthors && post.populatedAuthors.length > 0) {
      return post.populatedAuthors[0]?.name || tLabel('Editorial', 'فريق التحرير')
    }
    return tLabel('Editorial', 'فريق التحرير')
  }

  const Header = () =>
    title || subtitle ? (
      <div className="mb-8 max-w-3xl">
        {title && (
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
        )}
        {subtitle && <p className="mt-2 text-sm text-muted-foreground sm:text-base">{subtitle}</p>}
      </div>
    ) : null

  if (style === 'portalSpeeches') {
    const [lead, ...aside] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)
    const categoryBadge = leadCategories[0] || tLabel('Featured', 'مختارات')

    return (
      <section className="py-6">
        <PortalSectionHeader
          title={title || tLabel('Featured Stories', 'مختارات')}
          subtitle={subtitle || undefined}
        />

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card p-4 transition-colors hover:border-foreground/25 sm:p-5 lg:col-span-5">
            <div>
              <div className="relative mb-4 aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-muted">
                <Link
                  href={`/posts/${lead.slug}`}
                  className="block h-full w-full"
                  aria-label={lead.title}
                >
                  {leadImage ? (
                    <Media
                      fill
                      resource={leadImage}
                      size="45vw"
                      imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <CategoryFallbackCover
                      category={
                        lead.categories?.[0] && typeof lead.categories[0] === 'object'
                          ? lead.categories[0]
                          : null
                      }
                      title={lead.title}
                    />
                  )}
                </Link>

                {leadImage && showCategories !== false && (
                  <div className="pointer-events-none absolute bottom-3 start-3 z-10">
                    <span className="rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground">
                      {categoryBadge}
                    </span>
                  </div>
                )}
              </div>

              <div>
                {leadDate && (
                  <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{leadDate}</span>
                  </div>
                )}
                <h3 className="mb-2.5 line-clamp-3 text-lg font-bold leading-snug text-foreground group-hover:underline underline-offset-4 lg:text-xl">
                  <Link href={`/posts/${lead.slug}`}>{lead.title}</Link>
                </h3>
                {lead.meta?.description && (
                  <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {lead.meta.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <Link
                href={`/posts/${lead.slug}`}
                className="group/btn inline-flex min-h-[40px] items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{tLabel('Read more', 'أكمل القراءة')}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5 rtl:rotate-180 rtl:group-hover/btn:-translate-x-0.5" />
              </Link>
            </div>
          </article>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {aside.slice(0, 4).map((post) => {
              const image = getPostImage(post)
              const postDate = formatDate(post.publishedAt || post.createdAt)

              return (
                <article
                  key={post.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-foreground/25"
                >
                  <Link
                    href={`/posts/${post.slug}`}
                    className="relative mb-3 block aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-muted"
                    aria-label={post.title}
                  >
                    {image ? (
                      <Media
                        fill
                        resource={image}
                        size="25vw"
                        imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={
                          post.categories?.[0] && typeof post.categories[0] === 'object'
                            ? post.categories[0]
                            : null
                        }
                        title={post.title}
                      />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      {postDate && (
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{postDate}</span>
                        </div>
                      )}
                      <h4 className="line-clamp-3 text-sm font-semibold leading-snug text-foreground group-hover:underline underline-offset-4">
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

  if (style === 'leadAside') {
    const [lead, ...aside] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)

    return (
      <section className="py-8">
        <Header />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <article className="group relative overflow-hidden rounded-2xl border border-border bg-card lg:col-span-7">
            <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
            <div className="relative aspect-[16/11] w-full overflow-hidden bg-muted lg:aspect-auto lg:min-h-[460px]">
              {leadImage ? (
                <>
                  <Media
                    fill
                    resource={leadImage}
                    size="70vw"
                    imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                </>
              ) : (
                <CategoryFallbackCover
                  category={
                    lead.categories?.[0] && typeof lead.categories[0] === 'object'
                      ? lead.categories[0]
                      : null
                  }
                  title={lead.title}
                />
              )}
              <div className="absolute inset-x-0 bottom-0 z-[1] p-6 text-start text-white md:p-8">
                {showCategories && leadCategories[0] && (
                  <span className="mb-3 inline-block rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white">
                    {leadCategories[0]}
                  </span>
                )}
                <h3 className="max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">
                  {lead.title}
                </h3>
                {lead.meta?.description && (
                  <p className="mt-2.5 max-w-xl line-clamp-2 text-sm text-white/80 md:text-base">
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

          <div className="flex flex-col gap-4 lg:col-span-5">
            {aside.slice(0, 4).map((post) => {
              const image = getPostImage(post)
              const categories = getCategoryTitles(post)
              const date = formatDate(post.publishedAt || post.createdAt)

              return (
                <article
                  key={post.id}
                  className="group flex min-h-[108px] flex-row gap-4 overflow-hidden rounded-xl border border-border bg-card p-3 transition-colors hover:border-foreground/25"
                >
                  <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:w-28">
                    {image ? (
                      <Media
                        fill
                        resource={image}
                        size="20vw"
                        imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <CategoryFallbackCover
                        category={
                          post.categories?.[0] && typeof post.categories[0] === 'object'
                            ? post.categories[0]
                            : null
                        }
                        title={post.title}
                      />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-center text-start">
                    {showCategories && categories[0] && (
                      <span className="mb-1 text-xs font-medium text-muted-foreground">
                        {categories[0]}
                      </span>
                    )}
                    <h3 className="line-clamp-2 text-base font-semibold tracking-tight text-foreground group-hover:underline underline-offset-4">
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

  if (style === 'bentoMosaic') {
    const items = posts.slice(0, 5)

    return (
      <section className="py-8">
        <Header />
        <div className="grid auto-rows-[180px] grid-cols-1 gap-4 sm:grid-cols-2 lg:auto-rows-[200px] lg:grid-cols-6">
          {items.map((post, index) => {
            const image = getPostImage(post)
            const categories = getCategoryTitles(post)
            const author = getAuthorName(post)

            const spanClass =
              index === 0
                ? 'sm:col-span-2 lg:col-span-3 lg:row-span-2'
                : index === 1
                  ? 'lg:col-span-3 lg:row-span-1'
                  : 'lg:col-span-2 lg:row-span-1'

            return (
              <article
                key={post.id}
                className={`group relative overflow-hidden rounded-2xl border border-border bg-card ${spanClass}`}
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
                        imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    </>
                  ) : (
                    <CategoryFallbackCover
                      category={
                        post.categories?.[0] && typeof post.categories[0] === 'object'
                          ? post.categories[0]
                          : null
                      }
                      title={post.title}
                    />
                  )}
                </div>
                <div className={`absolute inset-x-0 bottom-0 z-[1] p-5 text-start ${image ? 'text-white' : 'text-foreground'}`}>
                  {showCategories && categories[0] && (
                    <span className="mb-2 inline-block rounded border border-border bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {categories[0]}
                    </span>
                  )}
                  <h3
                    className={`font-bold tracking-tight ${
                      index === 0 ? 'line-clamp-3 text-xl md:text-2xl' : 'line-clamp-2 text-base'
                    }`}
                  >
                    {post.title}
                  </h3>
                  {index === 0 && showAuthor && (
                    <p className={`mt-1.5 text-xs ${image ? 'text-white/75' : 'text-muted-foreground'}`}>
                      {author}
                    </p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  if (style === 'coverStack') {
    const [lead, ...rest] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)
    const leadDate = formatDate(lead.publishedAt || lead.createdAt)

    return (
      <section className="py-8">
        <Header />

        <article className="group relative mb-6 overflow-hidden rounded-2xl border border-border bg-zinc-950 text-white">
          <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
          <div className="relative min-h-[360px] md:min-h-[440px]">
            {leadImage ? (
              <>
                <Media
                  fill
                  resource={leadImage}
                  size="100vw"
                  imgClassName="object-cover opacity-75 transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
              </>
            ) : (
              <CategoryFallbackCover
                category={
                  lead.categories?.[0] && typeof lead.categories[0] === 'object'
                    ? lead.categories[0]
                    : null
                }
                title={lead.title}
              />
            )}
            <div className="relative z-[1] flex min-h-[360px] flex-col justify-end p-6 md:min-h-[440px] md:p-10">
              {showCategories && leadCategories[0] && (
                <span className="mb-3 w-fit rounded-md bg-white/15 px-3 py-1 text-xs font-medium text-white">
                  {leadCategories[0]}
                </span>
              )}
              <h3 className="max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                {lead.title}
              </h3>
              {lead.meta?.description && (
                <p className="mt-3 max-w-2xl line-clamp-2 text-sm text-white/80 md:text-base">
                  {lead.meta.description}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-white/80">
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
                <span className="inline-flex items-center gap-1 font-medium text-white">
                  {tLabel('Read story', 'اقرأ القصة')}
                  <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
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
                className="group overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/25"
              >
                <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted">
                  {image ? (
                    <Media
                      fill
                      resource={image}
                      size="25vw"
                      imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <CategoryFallbackCover
                      category={
                        post.categories?.[0] && typeof post.categories[0] === 'object'
                          ? post.categories[0]
                          : null
                      }
                      title={post.title}
                    />
                  )}
                </div>
                <div className="p-4 text-start">
                  {showCategories && categories[0] && (
                    <span className="text-xs font-medium text-muted-foreground">
                      {categories[0]}
                    </span>
                  )}
                  <h3 className="mt-1 line-clamp-2 text-base font-semibold tracking-tight text-foreground group-hover:underline underline-offset-4">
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

  if (style === 'editorialSplit') {
    const [lead, ...rest] = posts
    const leadImage = getPostImage(lead)
    const leadCategories = getCategoryTitles(lead)
    const leadAuthor = getAuthorName(lead)

    return (
      <section className="py-8">
        <Header />
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <article className="group lg:col-span-7">
            <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted">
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
                  imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <CategoryFallbackCover
                  category={
                    lead.categories?.[0] && typeof lead.categories[0] === 'object'
                      ? lead.categories[0]
                      : null
                  }
                  title={lead.title}
                />
              )}
            </div>
            <div className="text-start">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <span className="font-mono text-sm font-semibold text-foreground">{formatIndex(1)}</span>
                {showCategories && leadCategories[0] && (
                  <span className="text-xs font-medium text-muted-foreground">
                    {leadCategories[0]}
                  </span>
                )}
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-foreground group-hover:underline underline-offset-4 md:text-3xl">
                <Link href={`/posts/${lead.slug}`}>{lead.title}</Link>
              </h3>
              {lead.meta?.description && (
                <p className="mt-3 max-w-2xl line-clamp-3 text-muted-foreground">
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
                    <span className="font-mono text-sm font-semibold text-foreground">{num}</span>
                    {showCategories && categories[0] && (
                      <span className="text-xs font-medium text-muted-foreground">
                        {categories[0]}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-foreground group-hover:underline underline-offset-4">
                    <Link href={`/posts/${post.slug}`}>{post.title}</Link>
                  </h3>
                  {post.meta?.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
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
      <article className="group flex flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/25">
        <div className="relative aspect-[16/11] overflow-hidden border-b border-border bg-muted">
          {image ? (
            <Media
              fill
              resource={image}
              size="25vw"
              imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <CategoryFallbackCover
              category={
                post.categories?.[0] && typeof post.categories[0] === 'object'
                  ? post.categories[0]
                  : null
              }
              title={post.title}
            />
          )}
        </div>
        <div className="flex flex-1 flex-col p-4 text-start">
          {showCategories && categories[0] && (
            <span className="mb-1 text-xs font-medium text-muted-foreground">
              {categories[0]}
            </span>
          )}
          <h3 className="line-clamp-3 text-base font-semibold tracking-tight text-foreground group-hover:underline underline-offset-4">
            <Link href={`/posts/${post.slug}`}>{post.title}</Link>
          </h3>
          {date && <p className="mt-auto pt-3 text-xs text-muted-foreground">{date}</p>}
        </div>
      </article>
    )
  }

  return (
    <section className="py-8">
      <Header />
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-3">
          {sideLeft.map((post) => (
            <RailCard key={post.id} post={post} />
          ))}
        </div>

        <article className="group relative overflow-hidden rounded-2xl border border-border bg-card lg:col-span-6">
          <Link href={`/posts/${lead.slug}`} className="absolute inset-0 z-10" aria-label={lead.title} />
          <div className="relative min-h-[420px] lg:h-full lg:min-h-full">
            {leadImage ? (
              <>
                <Media
                  fill
                  resource={leadImage}
                  size="60vw"
                  imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              </>
            ) : (
              <CategoryFallbackCover
                category={
                  lead.categories?.[0] && typeof lead.categories[0] === 'object'
                    ? lead.categories[0]
                    : null
                }
                title={lead.title}
              />
            )}
            <div className="absolute inset-x-0 bottom-0 z-[1] p-6 text-start text-white md:p-8">
              {showCategories && leadCategories[0] && (
                <span className="mb-3 inline-block rounded-md bg-white/15 px-3 py-1 text-xs font-medium text-white">
                  {leadCategories[0]}
                </span>
              )}
              <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {lead.title}
              </h3>
              {lead.meta?.description && (
                <p className="mt-2.5 line-clamp-2 text-sm text-white/80 md:text-base">
                  {lead.meta.description}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/80">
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
                <span className="inline-flex items-center gap-1 font-medium text-white">
                  {tLabel('Read', 'اقرأ')}
                  <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                </span>
              </div>
            </div>
          </div>
        </article>

        <div className="flex flex-col gap-5 lg:col-span-3">
          {sideRight.map((post) => (
            <RailCard key={post.id} post={post} />
          ))}
        </div>
      </div>
    </section>
  )
}
