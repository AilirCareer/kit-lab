import React from 'react'
import { MediaBlock } from '@/blocks/core/MediaBlock/Component'
import {
  DefaultNodeTypes,
  SerializedBlockNode,
  SerializedLinkNode,
  type DefaultTypedEditorState,
} from '@payloadcms/richtext-lexical'
import {
  JSXConvertersFunction,
  LinkJSXConverter,
  RichText as ConvertRichText,
} from '@payloadcms/richtext-lexical/react'

import { CodeBlock, CodeBlockProps } from '@/blocks/core/Code/Component'

import type {
  BannerBlock as BannerBlockProps,
  CallToActionBlock as CTABlockProps,
  MediaBlock as MediaBlockProps,
} from '@/payload-types'
import { BannerBlock } from '@/blocks/core/Banner/Component'
import { CallToActionBlock } from '@/blocks/core/CallToAction/Component'
import { ArticleGallery } from '@/modules/galleries/components/ArticleGallery'
import { cn } from '@/core/utilities/ui'
import {
  groupConsecutiveMediaBlocks,
  type ArticleGalleryFields,
} from '@/core/utilities/groupMediaBlocks'
import { enhanceArabicTypography } from '@/modules/arabic-editorial/lib/enhanceArabicTypography'
import { FootnoteLink } from './FootnoteLink'

type NodeTypes =
  | DefaultNodeTypes
  | SerializedBlockNode<
      CTABlockProps | MediaBlockProps | BannerBlockProps | CodeBlockProps | ArticleGalleryFields
    >

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
  const { value, relationTo } = linkNode.fields.doc!
  if (typeof value !== 'object') {
    throw new Error('Expected value to be an object')
  }
  const slug = value.slug
  if (relationTo === 'posts') return `/posts/${slug}`
  if (relationTo === 'books') return `/books/${slug}`
  return `/${slug}`
}

const jsxConverters: JSXConvertersFunction<NodeTypes> = ({ defaultConverters }) => {
  const linkConverters = LinkJSXConverter({ internalDocToHref })

  return {
    ...defaultConverters,
    ...linkConverters,
    text: (args) => {
      const { node } = args
      const defaultRendered =
        typeof defaultConverters.text === 'function' ? defaultConverters.text(args) : node.text

      if ((node as any).quranVerse) {
        return (
          <span className="font-quran text-[1.2em] leading-[2.25] text-foreground">
            {defaultRendered}
          </span>
        )
      }

      return defaultRendered
    },
    link: (args) => {
      const { node, nodesToJSX } = args
      const anyNode = node as any

      if (anyNode.isFootnoteRef) {
        return (
          <FootnoteLink
            id={anyNode.footnoteRefId}
            targetId={anyNode.footnoteTargetId}
            isBacklink={false}
          >
            {nodesToJSX({ nodes: node.children })}
          </FootnoteLink>
        )
      }

      if (anyNode.isFootnoteBacklink) {
        return (
          <FootnoteLink
            id={anyNode.footnoteId}
            targetId={anyNode.footnoteTargetId}
            isBacklink={true}
          >
            {nodesToJSX({ nodes: node.children })}
          </FootnoteLink>
        )
      }

      if (typeof linkConverters.link === 'function') {
        return linkConverters.link(args)
      }
      return <a href={node.fields?.url}>{nodesToJSX({ nodes: node.children })}</a>
    },
    heading: ({ node, nodesToJSX }) => {
      const Tag = (node.tag || 'h2') as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
      const id = (node as any).id
      const styleType = (node as any).styleType

      if (styleType === 'footnotes-heading') {
        return (
          <Tag
            id={id}
            className="scroll-mt-28 text-xl sm:text-2xl font-bold text-foreground mt-14 mb-4 pt-6 border-t border-border"
          >
            {nodesToJSX({ nodes: node.children })}
          </Tag>
        )
      }

      return (
        <Tag
          id={id}
          className={cn(
            'scroll-mt-28 transition-colors',
            Tag === 'h2' &&
              'text-2xl sm:text-[1.65rem] font-bold text-foreground mt-12 mb-5 pb-2.5 border-b border-border/80',
            Tag === 'h3' &&
              'text-lg sm:text-xl font-bold text-foreground mt-8 mb-3',
          )}
        >
          {nodesToJSX({ nodes: node.children })}
        </Tag>
      )
    },
    quote: ({ node, nodesToJSX }) => {
      return (
        <blockquote className="my-5 border-r-2 border-border pr-4 not-italic">
          {nodesToJSX({ nodes: node.children })}
        </blockquote>
      )
    },
    paragraph: ({ node, nodesToJSX }) => {
      const anyNode = node as any
      const styleType = anyNode.styleType
      const children = nodesToJSX({ nodes: node.children })
      if (!children?.length) {
        return null
      }

      if (styleType === 'footnote-item') {
        return (
          <div
            data-footnote-row
            className={cn(
              'text-sm text-muted-foreground leading-[1.9] pt-2 px-2 transition-colors',
              anyNode.isLastInFootnote ? 'pb-2 border-b border-border/40 last:border-0' : 'pb-0.5',
            )}
          >
            {children}
          </div>
        )
      }

      if (styleType === 'footnote-continuation') {
        return (
          <div
            className={cn(
              'text-sm text-muted-foreground leading-[1.9] pr-6 px-2',
              anyNode.isLastInFootnote ? 'pb-2 border-b border-border/40 last:border-0' : 'pb-0.5',
            )}
          >
            {children}
          </div>
        )
      }

      if (styleType === 'sermon-summary') {
        return (
          <p className="leading-[2] my-1.5 text-foreground/85 font-medium">
            {children}
          </p>
        )
      }

      return <p className="leading-[2.15] my-4 text-justify font-normal">{children}</p>
    },
    blocks: {
      banner: ({ node }) => <BannerBlock className="col-start-2 mb-4" {...node.fields} />,
      mediaBlock: ({ node }) => (
        <MediaBlock
          className="col-start-1 col-span-3"
          imgClassName="m-0"
          {...node.fields}
          captionClassName="mx-auto max-w-[48rem]"
          enableGutter={false}
          disableInnerContainer={true}
        />
      ),
      articleGallery: ({ node }) => <ArticleGallery items={node.fields.items} />,
      code: ({ node }) => <CodeBlock className="col-start-2" {...node.fields} />,
      cta: ({ node }) => <CallToActionBlock {...node.fields} />,
    },
  }
}

type Props = {
  data: DefaultTypedEditorState
  enableGutter?: boolean
  enableProse?: boolean
} & React.HTMLAttributes<HTMLDivElement>

export default function RichText(props: Props) {
  const { className, enableProse = true, enableGutter = true, data, ...rest } = props
  const { enhancedData } = enhanceArabicTypography(data)
  const groupedData = enhancedData ? groupConsecutiveMediaBlocks(enhancedData) : enhancedData
  return (
    <ConvertRichText
      converters={jsxConverters}
      className={cn(
        'payload-richtext',
        {
          container: enableGutter,
          'max-w-none': !enableGutter,
          'mx-auto prose md:prose-md dark:prose-invert': enableProse,
        },
        className,
      )}
      data={groupedData}
      {...rest}
    />
  )
}
