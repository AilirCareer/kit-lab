import React from 'react'
import type { CallToActionBlock as CTABlockProps } from '@/payload-types'
import RichText from '@/components/RichText'
import { CMSLink } from '@/components/Link'

export const CallToActionBlock: React.FC<CTABlockProps> = ({ links, richText }) => {
  return (
    <div className="container">
      <div className="rounded-2xl border border-border bg-card p-8 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3 text-start">
            {richText && (
              <RichText
                className="mb-0 text-foreground prose-headings:font-bold prose-p:text-muted-foreground"
                data={richText}
                enableGutter={false}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {(links || []).map(({ link }, i) => (
              <CMSLink
                key={i}
                size="lg"
                {...link}
                className="min-h-[44px] rounded-md px-6 font-medium"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
