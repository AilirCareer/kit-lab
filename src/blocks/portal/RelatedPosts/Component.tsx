import clsx from 'clsx'
import React from 'react'
import RichText from '@/components/RichText'

import type { Post } from '@/payload-types'
import { Card } from '../../../components/Card'
import { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

export type RelatedPostsProps = {
  className?: string
  gridClassName?: string
  docs?: Post[]
  introContent?: DefaultTypedEditorState
  isEnglish?: boolean
}

export const RelatedPosts: React.FC<RelatedPostsProps> = (props) => {
  const { className, gridClassName, docs, introContent, isEnglish } = props

  if (!docs || docs.length === 0) return null

  return (
    <div className={clsx('w-full', className)}>
      {introContent && (
        <div className="mb-6">
          <RichText data={introContent} enableGutter={false} />
        </div>
      )}

      <div
        className={clsx(
          'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch',
          gridClassName,
        )}
      >
        {docs.map((doc, index) => {
          if (!doc || typeof doc === 'string') return null

          return (
            <Card
              key={doc.id || doc.slug || index}
              doc={doc}
              isEnglish={isEnglish}
              relationTo="posts"
              showCategories
            />
          )
        })}
      </div>
    </div>
  )
}


