import type { PostSliderBlock as PostSliderBlockProps } from '@/payload-types'
import React from 'react'
import { fetchBlockPosts } from '@/blocks/portal/shared/fetchBlockPosts'
import { SliderClient } from './SliderClient'

export const PostSliderBlock: React.FC<
  PostSliderBlockProps & {
    id?: string
  }
> = async (props) => {
  const {
    id,
    style = 'carousel',
    showHeader,
    eyebrow,
    title,
    subtitle,
    titleAlign,
    titleSize,
    headerLinkLabel,
    headerLinkUrl,
    showNavControls,
    showCategories,
    showAuthor: _showAuthorProp,
    showDate,
    showExcerpt,
    showReadCta,
    excerptLines,
    dateStyle,
    ctaLabel,
    fallbackAuthor,
    limit,
    sort,
    populateBy,
    categories,
    selectedDocs,
  } = (props as PostSliderBlockProps & { sort?: string })

  const posts = await fetchBlockPosts({
    populateBy,
    categories,
    selectedDocs,
    limit,
    sort,
  })

  if (!posts.length) return null

  return (
    <div className="my-12 container" id={id ? `block-${id}` : undefined}>
      <SliderClient
        style={style}
        posts={posts}
        showHeader={showHeader}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        titleAlign={titleAlign}
        titleSize={titleSize}
        headerLinkLabel={headerLinkLabel}
        headerLinkUrl={headerLinkUrl}
        showNavControls={showNavControls}
        showCategories={showCategories}
        // Authors are not used on this site; never render the byline on cards
        showAuthor={false}
        showDate={showDate}
        showExcerpt={showExcerpt}
        showReadCta={showReadCta}
        excerptLines={excerptLines}
        dateStyle={dateStyle}
        ctaLabel={ctaLabel}
        fallbackAuthor={fallbackAuthor}
      />
    </div>
  )
}
