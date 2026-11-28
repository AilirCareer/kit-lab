import React from 'react'
import { TrendingUp, FileText, BookOpen, Video, Users, Award } from 'lucide-react'
import { StatsGridClient } from './StatsGridClient'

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

const defaultStats: (StatItem & { icon: React.ElementType })[] = [
  {
    number: '١٥,٠٠٠',
    suffix: '+',
    label: 'تقرير ودراسة منشورة',
    description: 'تغطيات ميدانية وأبحاث استراتيجية',
    icon: FileText,
  },
  {
    number: '٣٥٠',
    suffix: '+',
    label: 'كتاب وإصدار رقمي',
    description: 'متاح للتحميل والاطلاع المجاني',
    icon: BookOpen,
  },
  {
    number: '١,٢٠٠',
    suffix: ' ساعة',
    label: 'بث وثائقي ومرئي',
    description: 'استوديو إنتاج بجودة سينمائية 4K',
    icon: Video,
  },
  {
    number: '٢.٥',
    suffix: ' مليون',
    label: 'قارئ ومتابع شهرياً',
    description: 'عبر مختلف المنصات والشبكات',
    icon: Users,
  },
]

export const StatsBlock: React.FC<StatsBlockProps> = (props) => {
  const {
    id,
    title = 'المنصة في أرقام وحقائق',
    subtitle = 'أرقام قياسية ونمو متواصل في خدمة الحقيقة ونشر المعرفة الاستراتيجية الرصينة',
    stats: customStats,
  } = props

  const statsToRender =
    customStats && customStats.length > 0
      ? customStats.map((st, idx) => ({
          ...st,
          icon: defaultStats[idx % defaultStats.length]?.icon || Award,
        }))
      : defaultStats

  return (
    <div className="container my-14" id={id ? `block-${id}` : undefined}>
      <div className="relative overflow-hidden rounded-3xl border border-[#6a0000]/20 bg-linear-to-br from-card via-card/90 to-red-950/10 p-8 md:p-12 shadow-xl">
        {/* Background decorative glow */}
        <div className="pointer-events-none absolute top-0 right-0 h-64 w-64 rounded-full bg-[#6a0000]/8 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-amber-500/8 blur-3xl" />

        <div className="relative z-10">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#6a0000]/30 bg-[#6a0000]/10 px-3 py-1 text-xs font-bold text-[#6a0000] dark:text-red-400 mb-3">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>مؤشرات الإنجاز والتأثير</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Animated Stats Grid (client component) */}
          <StatsGridClient stats={statsToRender} />
        </div>
      </div>
    </div>
  )
}
