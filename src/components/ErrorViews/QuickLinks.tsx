import React from 'react'
import Link from 'next/link'
import { Home, FileText, BookOpen, Search, ChevronRight } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { cn } from '@/core/utilities/ui'

interface QuickLinkItem {
  title: string
  description: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface QuickLinksProps {
  className?: string
  title?: string
}

export const QuickLinks: React.FC<QuickLinksProps> = ({
  className,
  title,
}) => {
  const items: QuickLinkItem[] = [
    {
      title: tLabel('Home', 'الرئيسية'),
      description: tLabel('Return to the main landing page', 'العودة إلى الصفحة الرئيسية'),
      href: '/',
      icon: Home,
    },
    {
      title: tLabel('Posts', 'المقالات'),
      description: tLabel('Browse published articles and updates', 'تصفح أحدث المقالات والإصدارات'),
      href: '/posts',
      icon: FileText,
    },
    {
      title: tLabel('Books', 'الكتب'),
      description: tLabel('Explore the digital publications library', 'تصفح المكتبة الرقمية'),
      href: '/books',
      icon: BookOpen,
    },
    {
      title: tLabel('Search', 'البحث'),
      description: tLabel('Search across all site content', 'البحث في كامل محتوى الموقع'),
      href: '/search',
      icon: Search,
    },
  ]

  const heading = title || tLabel('Quick links', 'روابط سريعة')

  return (
    <div className={cn('mx-auto w-full max-w-2xl', className)}>
      {heading && (
        <h2 className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:text-start">
          {heading}
        </h2>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href + item.title}
              href={item.href}
              className="group flex min-h-[56px] items-center justify-between rounded-lg border border-border bg-card p-3.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 text-start">
                  <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </div>

              <ChevronRight className="ms-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
