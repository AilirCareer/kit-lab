import React from 'react'
import Link from 'next/link'
import { Home, FileText, Mic, BookOpen, Search, ChevronLeft } from 'lucide-react'
import { cn } from '@/core/utilities/ui'

interface QuickLinkItem {
  title: string
  description: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

const DEFAULT_QUICK_LINKS: QuickLinkItem[] = [
  {
    title: 'الرئيسية',
    description: 'الأخبار والمستجدات وأحدث الإصدارات',
    href: '/',
    icon: Home,
  },
  {
    title: 'البيانات والمواقف',
    description: 'المواقف الشرعية والسياسية الرسمية',
    href: '/posts',
    icon: FileText,
  },
  {
    title: 'خطب الجمعة',
    description: 'الأرشيف المكتوب والمسموع لخطب الجمعة',
    href: '/posts',
    icon: Mic,
  },
  {
    title: 'المكتبة الرقمية',
    description: 'تصفح الكتب والإصدارات الرقمية',
    href: '/books',
    icon: BookOpen,
  },
  {
    title: 'البحث الشامل',
    description: 'البحث في كامل الأرشيف والمحتوى',
    href: '/search',
    icon: Search,
  },
]

interface QuickLinksProps {
  className?: string
  title?: string
}

/**
 * QuickLinks presents an authentic, structured directory of core portal sections.
 * Following Impeccable principles:
 * - Clear hierarchy with distinct titles and descriptions
 * - No redundant card-in-card nesting
 * - Smooth, subtle hover and focus states
 * - RTL logical direction with left-chevron guidance
 */
export const QuickLinks: React.FC<QuickLinksProps> = ({
  className,
  title = 'أقسام مقترحة قد تهمك',
}) => {
  return (
    <div className={cn('w-full max-w-2xl mx-auto', className)} dir="rtl">
      {title && (
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 text-center sm:text-start">
          {title}
        </h3>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {DEFAULT_QUICK_LINKS.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href + item.title}
              href={item.href}
              className={cn(
                'group relative flex items-center justify-between p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-xs',
                'hover:bg-accent/70 hover:border-[#6a0000]/30 dark:hover:border-red-400/30 transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/20 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 text-start">
                  <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {item.description}
                  </p>
                </div>
              </div>

              <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground/60 group-hover:text-primary group-hover:-translate-x-0.5 transition-all ms-2" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
