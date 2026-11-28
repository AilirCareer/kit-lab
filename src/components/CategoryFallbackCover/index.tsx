import React from 'react'
import { siteConfig } from '@/config/site.config'
import {
  BookOpen,
  FileText,
  Mic,
  Newspaper,
  Quote,
  Radio,
  Volume2,
  Image as ImageIcon,
  Compass,
  Globe,
  Scroll,
} from 'lucide-react'

export interface CategoryFallbackCoverProps {
  category?: string | { title?: string | null; slug?: string | null } | null
  title?: string | null
  relationTo?: 'posts' | 'books' | string | null
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

type CategoryTheme = {
  bgGradient: string
  accentColor: string
  badgeBg: string
  badgeText: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  sublabel: string
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  // بيانات ومواقف
  bayanat: {
    bgGradient: 'from-[#240000] via-[#150505] to-[#0c0d10]',
    accentColor: '#0f4c81',
    badgeBg: 'bg-primary/25 border-primary/40',
    badgeText: 'text-blue-200',
    label: 'مواقف وبيانات',
    sublabel: 'بيان رسمي',
    icon: Scroll,
  },
  pol: {
    bgGradient: 'from-[#240000] via-[#150505] to-[#0c0d10]',
    accentColor: '#0f4c81',
    badgeBg: 'bg-primary/25 border-primary/40',
    badgeText: 'text-blue-200',
    label: 'مواقف وبيانات',
    sublabel: 'بيان رسمي',
    icon: Scroll,
  },
  // الكلمات والمشاركات
  mo: {
    bgGradient: 'from-[#1e1308] via-[#18110b] to-[#0d0e12]',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-900/30 border-amber-600/40',
    badgeText: 'text-amber-200',
    label: 'الكلمات والمشاركات',
    sublabel: 'مشاركة وكلمة',
    icon: Mic,
  },
  pmo: {
    bgGradient: 'from-[#1e1308] via-[#18110b] to-[#0d0e12]',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-900/30 border-amber-600/40',
    badgeText: 'text-amber-200',
    label: 'الكلمات والأنشطة',
    sublabel: 'أنشطة وكلمات',
    icon: Mic,
  },
  // خطب الجمعة
  fp: {
    bgGradient: 'from-[#06241a] via-[#0b1713] to-[#090b0e]',
    accentColor: '#059669',
    badgeBg: 'bg-emerald-950/40 border-emerald-500/40',
    badgeText: 'text-emerald-200',
    label: 'خطب الجمعة',
    sublabel: 'منبر الجمعة',
    icon: Compass,
  },
  // سلسلة الدروس والمحاضرات
  dros: {
    bgGradient: 'from-[#0e172e] via-[#0d1222] to-[#0a0c10]',
    accentColor: '#3b82f6',
    badgeBg: 'bg-blue-950/40 border-blue-500/40',
    badgeText: 'text-blue-200',
    label: 'سلسلة الدروس',
    sublabel: 'دروس ومحاضرات',
    icon: BookOpen,
  },
  lectures: {
    bgGradient: 'from-[#0e172e] via-[#0d1222] to-[#0a0c10]',
    accentColor: '#3b82f6',
    badgeBg: 'bg-blue-950/40 border-blue-500/40',
    badgeText: 'text-blue-200',
    label: 'المحاضرات',
    sublabel: 'محاضرة علمية',
    icon: Scroll,
  },
  // دار النشر والمكتبة
  dar: {
    bgGradient: 'from-[#231508] via-[#191008] to-[#0c0d10]',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-950/50 border-amber-600/40',
    badgeText: 'text-amber-200',
    label: 'دار النشر والمطبوعات',
    sublabel: 'إصدار مطبوع',
    icon: BookOpen,
  },
  aldar: {
    bgGradient: 'from-[#231508] via-[#191008] to-[#0c0d10]',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-950/50 border-amber-600/40',
    badgeText: 'text-amber-200',
    label: 'دار النشر والمطبوعات',
    sublabel: 'إصدار مطبوع',
    icon: BookOpen,
  },
  books: {
    bgGradient: 'from-[#231508] via-[#191008] to-[#0c0d10]',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-950/50 border-amber-600/40',
    badgeText: 'text-amber-200',
    label: 'المكتبة الرقمية',
    sublabel: 'كتاب وإصدار',
    icon: BookOpen,
  },
  // أخبار
  act: {
    bgGradient: 'from-[#081726] via-[#09111c] to-[#0a0c0e]',
    accentColor: '#0284c7',
    badgeBg: 'bg-sky-950/40 border-sky-500/40',
    badgeText: 'text-sky-200',
    label: 'أخبار',
    sublabel: 'تغطية إخبارية',
    icon: Newspaper,
  },
  news: {
    bgGradient: 'from-[#081726] via-[#09111c] to-[#0a0c0e]',
    accentColor: '#0284c7',
    badgeBg: 'bg-sky-950/40 border-sky-500/40',
    badgeText: 'text-sky-200',
    label: 'أخبار',
    sublabel: 'تغطية إخبارية',
    icon: Newspaper,
  },
  // قالوا
  sy: {
    bgGradient: 'from-[#1c0d24] via-[#130b1b] to-[#0c0d10]',
    accentColor: '#a855f7',
    badgeBg: 'bg-purple-950/40 border-purple-500/40',
    badgeText: 'text-purple-200',
    label: 'قالوا',
    sublabel: 'شهادات وآراء',
    icon: Quote,
  },
  // فارسي
  fa: {
    bgGradient: 'from-[#041d24] via-[#06141a] to-[#090b0e]',
    accentColor: '#06b6d4',
    badgeBg: 'bg-cyan-950/40 border-cyan-500/40',
    badgeText: 'text-cyan-200',
    label: 'فارسى',
    sublabel: 'بخش فارسی',
    icon: Globe,
  },
  // صوتيات ووسائط
  sound: {
    bgGradient: 'from-[#181126] via-[#110d1a] to-[#0c0d10]',
    accentColor: '#8b5cf6',
    badgeBg: 'bg-violet-950/40 border-violet-500/40',
    badgeText: 'text-violet-200',
    label: 'صوتيات',
    sublabel: 'تسجيل صوتي',
    icon: Volume2,
  },
  media: {
    bgGradient: 'from-[#1a0808] via-[#120505] to-[#0c0d10]',
    accentColor: '#0f4c81',
    badgeBg: 'bg-primary/25 border-primary/40',
    badgeText: 'text-blue-200',
    label: 'في الإعلام',
    sublabel: 'تغطية إعلامية',
    icon: Radio,
  },
  pic: {
    bgGradient: 'from-[#0d1e1f] via-[#091516] to-[#0a0c0e]',
    accentColor: '#14b8a6',
    badgeBg: 'bg-teal-950/40 border-teal-500/40',
    badgeText: 'text-teal-200',
    label: 'صور',
    sublabel: 'ألبوم صور',
    icon: ImageIcon,
  },
  // نشرة الطليعة
  altaliaa: {
    bgGradient: 'from-[#221008] via-[#160c07] to-[#0c0d10]',
    accentColor: '#ea580c',
    badgeBg: 'bg-orange-950/40 border-orange-500/40',
    badgeText: 'text-orange-200',
    label: 'نشرة الطليعة',
    sublabel: 'إصدار دوري',
    icon: FileText,
  },
  // إنجليزي / English
  english: {
    bgGradient: 'from-[#0b1b36] via-[#0c1526] to-[#080d16]',
    accentColor: '#2563eb',
    badgeBg: 'bg-blue-950/50 border-blue-500/40',
    badgeText: 'text-blue-200',
    label: 'English',
    sublabel: 'English Section',
    icon: Globe,
  },
  en: {
    bgGradient: 'from-[#0b1b36] via-[#0c1526] to-[#080d16]',
    accentColor: '#2563eb',
    badgeBg: 'bg-blue-950/50 border-blue-500/40',
    badgeText: 'text-blue-200',
    label: 'English',
    sublabel: 'English Section',
    icon: Globe,
  },
}

const DEFAULT_THEME: CategoryTheme = {
  bgGradient: 'from-slate-900 via-slate-950 to-black',
  accentColor: siteConfig.branding.primaryColor,
  badgeBg: 'bg-white/10 border-white/20',
  badgeText: 'text-white',
  label: siteConfig.identity.shortName,
  sublabel: siteConfig.identity.tagline,
  icon: Scroll,
}

function resolveTheme(
  category?: string | { title?: string | null; slug?: string | null } | null,
  relationTo?: string | null,
): CategoryTheme {
  if (relationTo === 'books') return CATEGORY_THEMES.books

  if (!category) return DEFAULT_THEME

  let key = ''
  if (typeof category === 'string') {
    key = category.toLowerCase().trim()
  } else if (typeof category === 'object') {
    key = (category.slug || category.title || '').toLowerCase().trim()
  }

  // Direct slug match
  if (CATEGORY_THEMES[key]) return CATEGORY_THEMES[key]

  // Title keyword matching
  if (key.includes('english') || key === 'en' || key.startsWith('en-')) return CATEGORY_THEMES.english
  if (key.includes('بيان') || key.includes('موقف') || key.includes('برق')) return CATEGORY_THEMES.bayanat
  if (key.includes('كلم') || key.includes('نطاق') || key.includes('أنشط')) return CATEGORY_THEMES.mo
  if (key.includes('جمع') || key.includes('خطب')) return CATEGORY_THEMES.fp
  if (key.includes('درس') || key.includes('محاضر')) return CATEGORY_THEMES.dros
  if (key.includes('نشر') || key.includes('كتاب') || key.includes('مكتب')) return CATEGORY_THEMES.dar
  if (key.includes('خبر') || key.includes('أخبار')) return CATEGORY_THEMES.act
  if (key.includes('قال') || key.includes('رأي')) return CATEGORY_THEMES.sy
  if (key.includes('فارس') || key.includes('fa')) return CATEGORY_THEMES.fa
  if (key.includes('صوت') || key.includes('تسجيل')) return CATEGORY_THEMES.sound
  if (key.includes('طليع')) return CATEGORY_THEMES.altaliaa

  return DEFAULT_THEME
}

export const CategoryFallbackCover: React.FC<CategoryFallbackCoverProps> = ({
  category,
  title,
  relationTo,
  className = '',
  size = 'md',
}) => {
  const theme = resolveTheme(category, relationTo)
  const Icon = theme.icon
  const isEnglish = theme === CATEGORY_THEMES.english || theme === CATEGORY_THEMES.en

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${theme.bgGradient} flex flex-col justify-between p-4 sm:p-5 select-none ${className}`}
      dir={isEnglish ? 'ltr' : 'rtl'}
    >
      {/* Background Decorative Islamic Geometric Watermark */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04] dark:opacity-[0.06] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />

      {/* Subtle Ambient Radial Glow */}
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full blur-2xl opacity-40"
        style={{ backgroundColor: theme.accentColor }}
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full blur-2xl opacity-25"
        style={{ backgroundColor: theme.accentColor }}
      />

      {/* Top Header: Badge & Corner Logo */}
      <div className="relative z-10 flex items-center justify-between">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md shadow-xs ${theme.badgeBg} ${theme.badgeText}`}
        >
          <Icon className="h-3 w-3" />
          <span>{theme.label}</span>
        </span>

        <span className="text-[10px] font-medium text-white/30 tracking-wider">
          {siteConfig.identity.shortName}
        </span>
      </div>

      {/* Centerpiece: Clean Minimal Icon Badge with Ambient Halo */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center py-2">
        <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/10 shadow-lg backdrop-blur-md mb-2">
          <Icon className="h-7 w-7 sm:h-8 sm:w-8 text-white/80" />
          <div
            className="absolute inset-0 rounded-2xl opacity-20"
            style={{ backgroundColor: theme.accentColor }}
          />
        </div>

        <span className="text-[11px] font-semibold text-white/60">
          {theme.sublabel}
        </span>
      </div>

      {/* Bottom Bar: Subtitle & Watermark */}
      <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/5">
        <span className="text-[10px] text-white/40 truncate max-w-[80%]">
          {title ? title : siteConfig.identity.name}
        </span>
        <div className="h-1.5 w-1.5 rounded-full bg-white/30" />
      </div>
    </div>
  )
}

