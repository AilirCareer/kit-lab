import React from 'react'
import { TrendingUp } from 'lucide-react'
import { tLabel } from '@/core/i18n'
import { StatsGridClient, type StatIconName } from './StatsGridClient'

type StatItem = {
  number: string
  suffix?: string
  label: string
  description?: string
}

type StatsBlockProps = {
  id?: string
  title?: string
  subtitle?: string
  stats?: StatItem[]
}

const defaultStats: (StatItem & { iconName: StatIconName })[] = [
  {
    number: '15,000',
    suffix: '+',
    label: tLabel('Published Articles', 'تقرير ومقال منشور'),
    description: tLabel('In-depth essays and coverage', 'مقالات وتغطيات معرفية'),
    iconName: 'fileText',
  },
  {
    number: '350',
    suffix: '+',
    label: tLabel('Digital Books', 'كتاب وإصدار رقمي'),
    description: tLabel('Available for online reading', 'متاح للقراءة والتحميل'),
    iconName: 'bookOpen',
  },
  {
    number: '1,200',
    suffix: 'h',
    label: tLabel('Video Archive', 'ساعة مرئية'),
    description: tLabel('High-definition streaming library', 'مكتبة مرئية عالية الجودة'),
    iconName: 'video',
  },
  {
    number: '2.5M',
    suffix: '+',
    label: tLabel('Monthly Readers', 'قارئ شهرياً'),
    description: tLabel('Across web and mobile devices', 'عبر مختلف المنصات'),
    iconName: 'users',
  },
]

export const StatsBlock: React.FC<StatsBlockProps> = (props) => {
  const {
    id,
    title = tLabel('Platform by the numbers', 'المنصة بالأرقام'),
    subtitle = tLabel(
      'Key metrics across our published articles, media archive, and digital library.',
      'مؤشرات النمو والمحتوى عبر المقالات والأرشيف المرئي والمكتبة الرقمية.',
    ),
    stats: customStats,
  } = props

  const statsToRender =
    customStats && customStats.length > 0
      ? customStats.map((st, idx) => ({
          ...st,
          iconName: defaultStats[idx % defaultStats.length]?.iconName || 'award',
        }))
      : defaultStats

  return (
    <div className="container my-12" id={id ? `block-${id}` : undefined}>
      <div className="rounded-2xl border border-border bg-card p-8 md:p-10">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>{tLabel('Overview', 'مؤشرات عامة')}</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <StatsGridClient stats={statsToRender} />
      </div>
    </div>
  )
}
