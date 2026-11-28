import React from 'react'
import type { CallToActionBlock as CTABlockProps } from '@/payload-types'
import RichText from '@/components/RichText'
import { CMSLink } from '@/components/Link'

export const CallToActionBlock: React.FC<CTABlockProps> = ({ links, richText }) => {
  return (
    <div className="container">
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-card via-card/95 to-primary/5 p-8 sm:p-12 shadow-2xl transition-all duration-300">
        {/* Background glow accents */}
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:justify-between lg:items-center">
          <div className="max-w-2xl space-y-4 text-right" dir="rtl">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wide">
              <span>ابقَ على تواصل ومعرفة</span>
            </div>
            {richText && (
              <RichText
                className="mb-0 prose-headings:font-bold prose-p:text-muted-foreground text-foreground"
                data={richText}
                enableGutter={false}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4" dir="rtl">
            {(links || []).map(({ link }, i) => {
              return (
                <div key={i} className="transition-transform duration-200 hover:scale-105 active:scale-95">
                  <CMSLink
                    size="lg"
                    {...link}
                    className="shadow-lg shadow-primary/20 px-8 py-3 rounded-xl font-bold"
                  />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

