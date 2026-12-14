import crypto from 'node:crypto'

export type PostSection =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'banner'; style: 'info' | 'warning' | 'error' | 'success'; text: string }
  | { type: 'code'; language: 'typescript' | 'javascript' | 'css'; code: string }
  | { type: 'media'; imageIndex: number }

export interface ArabicPostSpec {
  slug: string
  title: string
  categoryKey: 'payload' | 'nextjs' | 'fixes' | 'webapp' | 'reports'
  heroImageIndex: number
  metaTitle: string
  metaDescription: string
  daysAgo: number
  relatedSlugs?: string[]
  sections: PostSection[]
}

function makeTextNode(text: string, format = 0) {
  return {
    type: 'text',
    detail: 0,
    format,
    mode: 'normal',
    style: '',
    text,
    version: 1,
  }
}

/**
 * Parses inline markdown-like **bold** and `code` spans inside an Arabic paragraph
 * into proper Lexical text nodes so technical terms and highlights render cleanly.
 */
function parseInlineText(input: string) {
  const nodes: ReturnType<typeof makeTextNode>[] = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0

  for (const match of input.matchAll(regex)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      nodes.push(makeTextNode(input.slice(lastIndex, idx), 0))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(makeTextNode(token.slice(2, -2), 1))
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(makeTextNode(token.slice(1, -1), 16))
    }
    lastIndex = idx + token.length
  }

  if (lastIndex < input.length) {
    nodes.push(makeTextNode(input.slice(lastIndex), 0))
  }

  return nodes.length > 0 ? nodes : [makeTextNode(input, 0)]
}

function makeBannerRichText(text: string) {
  return {
    root: {
      type: 'root',
      direction: 'rtl' as const,
      format: '' as const,
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          direction: 'rtl' as const,
          format: '' as const,
          indent: 0,
          version: 1,
          children: parseInlineText(text),
        },
      ],
    },
  }
}

export function buildLexicalContent(
  sections: PostSection[],
  resolveMediaId: (imageIndex: number) => number | string,
) {
  const children: Record<string, unknown>[] = []

  for (const section of sections) {
    if (section.type === 'h2' || section.type === 'h3') {
      children.push({
        type: 'heading',
        tag: section.type,
        direction: 'rtl',
        format: '',
        indent: 0,
        version: 1,
        children: [makeTextNode(section.text, 0)],
      })
      continue
    }

    if (section.type === 'p') {
      children.push({
        type: 'paragraph',
        direction: 'rtl',
        format: '',
        indent: 0,
        version: 1,
        children: parseInlineText(section.text),
      })
      continue
    }

    if (section.type === 'quote') {
      children.push({
        type: 'quote',
        direction: 'rtl',
        format: '',
        indent: 0,
        version: 1,
        children: parseInlineText(section.text),
      })
      continue
    }

    if (section.type === 'list') {
      const ordered = Boolean(section.ordered)
      children.push({
        type: 'list',
        listType: ordered ? 'number' : 'bullet',
        start: 1,
        tag: ordered ? 'ol' : 'ul',
        direction: 'rtl',
        format: '',
        indent: 0,
        version: 1,
        children: section.items.map((item, idx) => ({
          type: 'listitem',
          value: idx + 1,
          direction: 'rtl',
          format: '',
          indent: 0,
          version: 1,
          children: parseInlineText(item),
        })),
      })
      continue
    }

    if (section.type === 'banner') {
      children.push({
        type: 'block',
        format: '',
        version: 2,
        fields: {
          id: crypto.randomUUID(),
          blockName: '',
          blockType: 'banner',
          style: section.style,
          content: makeBannerRichText(section.text),
        },
      })
      continue
    }

    if (section.type === 'code') {
      children.push({
        type: 'block',
        format: '',
        version: 2,
        fields: {
          id: crypto.randomUUID(),
          blockName: '',
          blockType: 'code',
          language: section.language,
          code: section.code,
        },
      })
      continue
    }

    if (section.type === 'media') {
      children.push({
        type: 'block',
        format: '',
        version: 2,
        fields: {
          id: crypto.randomUUID(),
          blockName: '',
          blockType: 'mediaBlock',
          media: resolveMediaId(section.imageIndex),
        },
      })
    }
  }

  return {
    root: {
      type: 'root',
      direction: 'rtl' as const,
      format: '' as const,
      indent: 0,
      version: 1,
      children,
    },
  }
}

export const ARABIC_TECHNICAL_POSTS: ArabicPostSpec[] = [
  // =========================================================================
  // 1. Payload CMS Guides (6 posts)
  // =========================================================================
  {
    slug: 'payload-v3-nextjs-native-architecture',
    title: 'دليل معمارية Payload CMS v3: كيف يعمل داخل Next.js App Router بدون خادم منفصل',
    categoryKey: 'payload',
    heroImageIndex: 0,
    metaTitle: 'معمارية Payload CMS v3 داخل Next.js App Router',
    metaDescription:
      'شرح عملي لكيفية عمل Payload CMS v3 أصلياً داخل Next.js 16 باستخدام Route Groups و Local API على بيئة Cloudflare Workers.',
    daysAgo: 1,
    relatedSlugs: ['payload-collections-globals-relations', 'nextjs-server-vs-client-components'],
    sections: [
      { type: 'h2', text: 'التحول الجذري في Payload v3' },
      {
        type: 'p',
        text: 'على عكس الإصدارات السابقة التي كانت تتطلب تشغيل خادم Express منفصل، يعمل **Payload CMS v3** مباشرة داخل مشروع **Next.js 16 App Router**. هذا يعني أن لوحة التحكم `/admin` ونقاط النهاية `/api` وواجهة الموقع الأمامية تعيش جميعها في حزمة واحدة متكاملة.',
      },
      {
        type: 'banner',
        style: 'info',
        text: 'في مشروعنا نستخدم مجلدي `(frontend)` و `(payload)` داخل `src/app` لفصل تخطيط الموقع العام عن تخطيط لوحة التحكم دون التأثير على مسارات URL.',
      },
      { type: 'h2', text: 'الاستعلام المباشر عبر Local API بدون HTTP Overhead' },
      {
        type: 'p',
        text: 'أكبر ميزة معمارية هي استخدام `getPayload({ config })` داخل Server Components أو Server Actions. بدلاً من إرسال طلب `fetch` إلى REST أو GraphQL API، يتصل الكود مباشرة بطبقة قاعدة البيانات (D1 SQLite) في نفس السياق التنفيذي.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `import { getPayload } from 'payload'
import configPromise from '@payload-config'

export async function getLatestPosts(limit = 6) {
  const payload = await getPayload({ config: configPromise })
  return payload.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    sort: '-publishedAt',
    limit,
    depth: 1,
  })
}`,
      },
      { type: 'media', imageIndex: 1 },
      { type: 'h3', text: 'لماذا هذا مهم على Cloudflare Workers؟' },
      {
        type: 'list',
        items: [
          'تجنب الاستدعاءات الشبكية الذاتية (Self-fetch) التي تستهلك زمن الاستجابة وحدود Subrequests.',
          'مشاركة نفس مثيل `cloudflare.env.D1` و `cloudflare.env.R2` مباشرة من سياق الـ Worker.',
          'توليد أنواع TypeScript صارمة تلقائياً في `src/payload-types.ts` عبر `pnpm generate:types`.',
        ],
      },
    ],
  },
  {
    slug: 'payload-collections-globals-relations',
    title: 'تصميم المجموعات والحقول في Payload: من Collections و Globals إلى التبويبات والعلاقات',
    categoryKey: 'payload',
    heroImageIndex: 2,
    metaTitle: 'تصميم Collections و Globals والعلاقات في Payload CMS',
    metaDescription:
      'كيف نبني مخططات البيانات في Payload CMS باستخدام Tabs و Relationships و Join Fields و defaultPopulate لتحسين الأداء.',
    daysAgo: 2,
    relatedSlugs: ['payload-v3-nextjs-native-architecture', 'payload-rbac-access-control'],
    sections: [
      { type: 'h2', text: 'الفرق بين Collections و Globals' },
      {
        type: 'p',
        text: 'تُستخدم **Collections** للكيانات المتعددة مثل `posts` و `pages` و `media` و `categories`، بينما تُخصص **Globals** للإعدادات المفردة على مستوى الموقع بالكامل مثل `header` و `footer` في مجلد `src/globals`.',
      },
      { type: 'h2', text: 'تحسين الاستعلامات عبر defaultPopulate و join' },
      {
        type: 'p',
        text: 'عند ربط مقال بتصنيف أو سلسلة مرئية، قد يؤدي تحميل الكائن المرتبط بالكامل إلى تضخم استجابة D1. لذلك نحدد `defaultPopulate` في `Posts` لجلب الحقول الضرورية فقط مثل `title` و `slug` و `heroImage`.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `defaultPopulate: {
  title: true,
  slug: true,
  publishedAt: true,
  categories: true,
  heroImage: true,
  meta: { image: true, description: true },
}`,
      },
      { type: 'media', imageIndex: 3 },
      { type: 'h3', text: 'حقول الانضمام العكسية (Join Fields)' },
      {
        type: 'p',
        text: 'في تبويب **المحتوى المرتبط** داخل المقال، نستخدم حقول `type: "join"` لربط الفيديوهات والصوتيات والتغطيات المصورة تلقائياً دون تخزين مصفوفات مكررة في قاعدة البيانات.',
      },
      {
        type: 'banner',
        style: 'success',
        text: 'قاعدة ذهبية: بعد أي تعديل على الحقول أو المجموعات، شغّل `pnpm generate:types` ثم `pnpm generate:importmap` عند إضافة مكون Admin جديد.',
      },
    ],
  },
  {
    slug: 'payload-rbac-access-control',
    title: 'نظام الصلاحيات والأمان (RBAC) في Payload: حماية البيانات على مستوى المستند والحقل',
    categoryKey: 'payload',
    heroImageIndex: 4,
    metaTitle: 'نظام الصلاحيات والأمان RBAC في Payload CMS',
    metaDescription:
      'تطبيق أدوار admin و editor و author في Payload مع حماية الحقول الحساسة ومنع تصعيد الصلاحيات عبر saveToJWT.',
    daysAgo: 3,
    relatedSlugs: ['payload-collections-globals-relations', 'payload-hooks-lifecycle-safety'],
    sections: [
      { type: 'h2', text: 'نموذج الأدوار الثلاثي في src/collections/Users' },
      {
        type: 'p',
        text: 'يعتمد نظام المستخدمين لدينا على ثلاثة أدوار واضحة: `admin` (صلاحيات كاملة)، `editor` (إدارة المحتوى والنشر)، و `author` (كتابة المسودات ورفع الوسائط). يتم تخزين حقل `role` داخل رمز المصادقة عبر `saveToJWT: true` لتفادي استعلام قاعدة البيانات في كل فحص صلاحية.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `export const isAdminOrEditor: Access = ({ req: { user } }) => {
  const role = (user as { role?: string } | null)?.role
  return role === 'admin' || role === 'editor'
}

// في حقل role نفسه لمنع تصعيد الصلاحيات:
access: {
  update: isAdminFieldLevel,
}`,
      },
      { type: 'media', imageIndex: 5 },
      { type: 'h2', text: 'تأمين المسودات ونقاط النهاية المخصصة' },
      {
        type: 'list',
        items: [
          'استخدم `authenticatedOrPublished` في `read` حتى لا تتسرب المسودات للزوار غير المسجلين.',
          'تأكد في كل Endpoint مخصص (مثل `/api/posts/stats` و `/api/media/bulk-delete`) من فحص `req.user` ودور المستخدم صراحةً.',
          'تجنب تمرير `overrideAccess: true` إلا في سكربتات البذر أو العمليات الداخلية الموثوقة بعد التحقق من الصلاحيات.',
        ],
      },
      {
        type: 'banner',
        style: 'warning',
        text: 'في واجهات API الخارجية أو Server Actions، استخدام `overrideAccess: false` مع تمرير `user` يضمن التزام Local API بنفس قواعد الأمان.',
      },
    ],
  },
  {
    slug: 'payload-lexical-custom-blocks',
    title: 'محرر Lexical المخصص والبلوكات البرمجية: بناء محتوى غني وقابل للتوسيع',
    categoryKey: 'payload',
    heroImageIndex: 6,
    metaTitle: 'محرر Lexical والبلوكات المخصصة في Payload CMS',
    metaDescription:
      'كيفية توسيع محرر Lexical ببلوكات Banner و Code و MediaBlock وتخصيص JSX Converters لعرضها على الواجهة.',
    daysAgo: 4,
    relatedSlugs: ['arabic-editorial-toc-footnotes', 'payload-search-plugin-beforesync'],
    sections: [
      { type: 'h2', text: 'دمج البلوكات داخل النصوص الغنية' },
      {
        type: 'p',
        text: 'يمكّننا `BlocksFeature` في محرر Lexical من إدراج بلوكات منظمة مثل `Banner` و `Code` و `MediaBlock` مباشرة وسط فقرات المقال، مع الحفاظ على بنية JSON نظيفة وسهلة التحويل في React.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `editor: lexicalEditor({
  features: ({ rootFeatures }) => [
    ...rootFeatures,
    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
    BlocksFeature({ blocks: [Banner, Code, MediaBlock] }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
    HorizontalRuleFeature(),
  ],
})`,
      },
      { type: 'media', imageIndex: 7 },
      { type: 'h2', text: 'تجميع الصور المتتالية تلقائياً (ArticleGallery)' },
      {
        type: 'p',
        text: 'في مكون `RichText` (`src/components/RichText/index.tsx`) نمرر شجرة Lexical عبر دالة `groupConsecutiveMediaBlocks` التي تكتشف وجود صورتي `mediaBlock` أو أكثر متتاليتين وتجمعهما تلقائياً في معرض أفقي أنيق مع دعم Lightbox.',
      },
      {
        type: 'quote',
        text: 'فصل تخزين العقد في Lexical عن طبقة العرض في JSX Converters يمنحنا مرونة كاملة لتطوير واجهة القراءة مستقبلاً دون تعديل بيانات المقالات المخزنة.',
      },
    ],
  },
  {
    slug: 'payload-hooks-lifecycle-safety',
    title: 'دورة حياة المستندات عبر Hooks في Payload: كيف نمنع الحلقات اللانهائية عند التحديث',
    categoryKey: 'payload',
    heroImageIndex: 8,
    metaTitle: 'إدارة Hooks ومنع الحلقات اللانهائية في Payload CMS',
    metaDescription:
      'استخدام req.context لحماية afterChange و beforeChange ومنع إعادة التوليد المتكررة عند استدعاء payload.update.',
    daysAgo: 5,
    relatedSlugs: ['smart-post-slugs-legacy-redirects', 'nextjs-isr-revalidate-strategy'],
    sections: [
      { type: 'h2', text: 'متى تنشأ الحلقات اللانهائية في afterChange؟' },
      {
        type: 'p',
        text: 'عند إنشاء مقال جديد بأسلوب `date-id`، لا يكون رقم `id` متاحاً في `beforeChange`، لذا نضطر لاستدعاء `payload.update` داخل `afterChange` لتثبيت الرابط النهائي `YYYY/MM/DD/{id}`. استدعاء `update` بدون علامة حراسة سيعيد تشغيل `afterChange` إلى ما لا نهاية!',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `if (req.context?.skipPostPathNormalize) return doc

await req.payload.update({
  collection: 'posts',
  id: doc.id,
  data: { slug: next },
  context: {
    ...req.context,
    skipPostPathNormalize: true,
    disableRevalidate: true,
  },
  req, // تمرير req يحافظ على نفس المعاملة
})`,
      },
      { type: 'media', imageIndex: 9 },
      { type: 'h2', text: 'أعلام السياق (Context Flags) التي نعتمدها' },
      {
        type: 'list',
        items: [
          '`disableRevalidate: true`: لتخطي استدعاءات `revalidatePath` أثناء سكربتات البذر أو الترحيل خارج سياق Next.js.',
          '`skipPostPathNormalize: true`: لمنع إعادة تشغيل خطاف تحديث الرابط بعد التعديل الداخلي.',
          '`skipCloudStorage: true`: لتسجيل ملفات الوسائط المرفوعة مباشرة إلى R2 دون إعادة تحميلها في الذاكرة.',
        ],
      },
    ],
  },
  {
    slug: 'payload-search-plugin-beforesync',
    title: 'فهرسة البحث التلقائية عبر Search Plugin وخطاف beforeSync للنصوص العربية',
    categoryKey: 'payload',
    heroImageIndex: 10,
    metaTitle: 'فهرسة البحث التلقائية via Search Plugin و beforeSync',
    metaDescription:
      'كيف يستخرج beforeSyncWithSearch النصوص من شجرة Lexical والبلوكات ويطبعها للبحث العربي السريع في D1.',
    daysAgo: 6,
    relatedSlugs: ['arabic-morphological-search-boundaries', 'd1-100-bound-parameter-limit'],
    sections: [
      { type: 'h2', text: 'تحويل شجرة Lexical إلى نص مفهرس' },
      {
        type: 'p',
        text: 'تُخزن المقالات في قاعدة البيانات بصيغة JSON متداخلة، ما يجعل البحث النصي المباشر فيها عبر SQL صعباً وبطيئاً. لذلك نستخدم `@payloadcms/plugin-search` مع خطاف `beforeSyncWithSearch` في `src/core/search/beforeSync.ts` لاستخراج النص الخام وتوحيد الحروف العربية.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// في src/core/plugins/index.ts
skipSync: ({ collectionSlug, doc }) => {
  if (doc?._status && doc._status !== 'published') return true
  if (collectionSlug === 'pages' && doc?.slug === 'home') return true
  return false
},
syncDrafts: false,
deleteDrafts: true,`,
      },
      { type: 'media', imageIndex: 11 },
      { type: 'h3', text: 'فصل النص الأصلي عن النص المطبّع' },
      {
        type: 'p',
        text: 'يجمع `beforeSyncWithSearch` النص الأصلي أولاً ثم يلحق به النسخة المطبّعة بعد فاصل `\\n\\n` مع حد أقصى `18000` حرفاً لتجنب تضخم جداول D1 وضمان دقة عدّ التطابقات واستخراج المقتطفات.',
      },
    ],
  },

  // =========================================================================
  // 2. Next.js 16 & React 19 (5 posts)
  // =========================================================================
  {
    slug: 'nextjs-isr-revalidate-strategy',
    title: 'استراتيجيات التحديث الفوري ISR في Next.js 16: متى نستخدم revalidatePath و revalidateTag',
    categoryKey: 'nextjs',
    heroImageIndex: 40,
    metaTitle: 'التحديث الفوري ISR في Next.js 16 مع Payload',
    metaDescription:
      'آلية إبطال الكاش الانتقائي في Next.js 16 عند نشر المقالات أو تعديل التصنيفات عبر revalidatePath و revalidateTag.',
    daysAgo: 7,
    relatedSlugs: ['payload-hooks-lifecycle-safety', 'nextjs-seo-sitemap-opengraph'],
    sections: [
      { type: 'h2', text: 'لماذا نجمع بين الكاش الثابت والتحديث عند الطلب؟' },
      {
        type: 'p',
        text: 'تمنح صفحات Next.js المخبأة (Cached) استجابة شبه فورية للزوار وتخفف الضغط عن قاعدة بيانات Cloudflare D1. ومع ذلك، يتوقع المحرر أن يظهر المقال الجديد فور ضغط زر النشر، وهنا يأتي دور **On-Demand Revalidation**.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `if (doc._status === 'published') {
  const path = \`/posts/\${doc.slug}\`
  revalidatePath(path)
  revalidateTag('posts-sitemap', 'max')
  revalidateTag('categories', 'max')
  await revalidateRelatedCategories(payload, doc.categories)
}`,
      },
      { type: 'media', imageIndex: 41 },
      { type: 'h2', text: 'التعامل الآمن خارج سياق طلب Next.js' },
      {
        type: 'p',
        text: 'عند تشغيل سكربتات CLI أو البذر أو الاختبارات، لا يكون مخزن كاش Next.js مهيأً؛ لذلك نحيط استدعاءات `revalidatePath` و `revalidateTag` بكتلة `try/catch` بالإضافة إلى احترام علامة `context.disableRevalidate`.',
      },
      {
        type: 'banner',
        style: 'info',
        text: 'عند تغيير تصنيف مقال منشور من قسم إلى آخر، يجب إبطال كاش التصنيفات السابقة `previousDoc.categories` والجديدة `doc.categories` معاً.',
      },
    ],
  },
  {
    slug: 'nextjs-server-vs-client-components',
    title: 'موازنة Server Components و Client Components في Next.js 16 مع React 19',
    categoryKey: 'nextjs',
    heroImageIndex: 42,
    metaTitle: 'Server vs Client Components في Next.js 16 و React 19',
    metaDescription:
      'أفضل الممارسات لفصل منطق الخادم والاستعلامات عن مكونات التفاعل في المتصفح وتقليل حجم حزمة JavaScript.',
    daysAgo: 8,
    relatedSlugs: ['payload-v3-nextjs-native-architecture', 'nextjs-r2-image-optimization'],
    sections: [
      { type: 'h2', text: 'قاعدة الدفع نحو الأطراف (Push Client Boundaries Down)' },
      {
        type: 'p',
        text: 'في تطبيقنا تبقى الصفحات الرئيسية وصفحات المقالات (`src/app/(frontend)/posts/[slug]/page.tsx`) مكونات خادم **Server Components** بالكامل. لا نضع توجيه `\'use client\'` إلا على المكونات التفاعلية الصرفة مثل مشغل الفيديو `VideoPlayer` أو أداة اختيار السمات أو `MediaGrid`.',
      },
      { type: 'media', imageIndex: 43 },
      { type: 'h3', text: 'مكاسب هذا الفصل في بيئة Edge' },
      {
        type: 'list',
        items: [
          'بقاء مفاتيح البيئة والاستعلامات الثقيلة على الخادم فقط دون تسريبها لحزمة المتصفح.',
          'تقليص حجم JavaScript المُرسل للزائر مما يرفع درجات Core Web Vitals و LCP.',
          'تجنب أخطاء Hydration عبر إبقاء تنسيق التواريخ الهجرية والأرقام متسقاً بين الخادم والعميل.',
        ],
      },
      {
        type: 'banner',
        style: 'warning',
        text: 'لا تستورد أبداً وحدات Node أو `sharp` أو `fs` داخل ملف قد يُستورد بطريقة غير مباشرة من Client Component أو Worker bundle.',
      },
    ],
  },
  {
    slug: 'nextjs-r2-image-optimization',
    title: 'تحسين الصور على السحابة: لماذا عطلنا مُحسِّن Next.js الافتراضي لصالح R2 CDN',
    categoryKey: 'nextjs',
    heroImageIndex: 44,
    metaTitle: 'تحسين الصور عبر Cloudflare R2 و ImageMedia في Next.js',
    metaDescription:
      'لماذا نستخدم unoptimized لروابط R2 في NextImage وكيف نفعّل Cloudflare Image Transformations عند الحاجة.',
    daysAgo: 9,
    relatedSlugs: ['r2-dual-storage-modes-cfenv', 'nextjs-server-vs-client-components'],
    sections: [
      { type: 'h2', text: 'مشكلة اختناق `/_next/image` مع الروابط الخارجية' },
      {
        type: 'p',
        text: 'عندما يستقبل مكون `next/image` رابطاً من `https://pub-...r2.dev` بدون `unoptimized`، يحاول خادم Next.js جلب الصورة عبر الشبكة وإعادة ضغطها أثناء الطلب. تحت الأحمال المتزامنة أو داخل Workers يؤدي ذلك إلى خطأ `upstream image response timed out`.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// من src/components/Media/ImageMedia/index.tsx
const unoptimized =
  typeof src === 'string' &&
  (src.startsWith('http://') || src.startsWith('https://'))`,
      },
      { type: 'media', imageIndex: 45 },
      { type: 'h2', text: 'التكامل الاختياري مع Cloudflare Image Transformations' },
      {
        type: 'p',
        text: 'عبر دالة `getMediaUrl` في `src/core/storage/getMediaUrl.ts` نوفر طبقة ذكية: إذا تم تفعيل `NEXT_PUBLIC_ENABLE_CF_TRANSFORMS=true` مع نطاق مخصص، تُحوّل الروابط تلقائياً إلى `/cdn-cgi/image/format=auto,width=...` لتحويل الصور إلى AVIF/WebP على الحافة دون استهلاك موارد الـ Worker.',
      },
    ],
  },
  {
    slug: 'nextjs-live-preview-draft-mode',
    title: 'بناء نظام المعاينة الحية (Live Preview) والمسودات في Next.js و Payload',
    categoryKey: 'nextjs',
    heroImageIndex: 46,
    metaTitle: 'نظام المعاينة الحية Live Preview والمسودات',
    metaDescription:
      'شرح آلية عمل draftMode و PREVIEW_SECRET و نقاط التوقف breakpoints داخل لوحة تحكم Payload.',
    daysAgo: 10,
    relatedSlugs: ['payload-v3-nextjs-native-architecture', 'nextjs-isr-revalidate-strategy'],
    sections: [
      { type: 'h2', text: 'كيف يرى المحرر التعديلات قبل النشر؟' },
      {
        type: 'p',
        text: 'فعّلنا في مجموعة `Posts` خاصية `versions.drafts` مع حفظ تلقائي (`autosave`) كل 100ms وميزة الجدولة الزمنية للنشر `schedulePublish`. وعند فتح المعاينة، يستدعي Payload مسار `/next/preview` المحمي بـ `PREVIEW_SECRET` لتفعيل `draftMode()` في Next.js.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `livePreview: {
  breakpoints: [
    { label: 'Mobile', name: 'mobile', width: 375, height: 667 },
    { label: 'Tablet', name: 'tablet', width: 768, height: 1024 },
    { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
  ],
}`,
      },
      { type: 'media', imageIndex: 47 },
      {
        type: 'p',
        text: 'بهذه الطريقة يمكن للكاتب اختبار تخطيط المقال العربي واتجاه RTL وتجاوب الجداول والصور على شاشات الجوال والحاسوب قبل اعتماد النشر النهائي.',
      },
    ],
  },
  {
    slug: 'nextjs-seo-sitemap-opengraph',
    title: 'تحسين محركات البحث (SEO) و OpenGraph وخرائط الموقع الديناميكية في Next.js',
    categoryKey: 'nextjs',
    heroImageIndex: 48,
    metaTitle: 'تحسين SEO وخرائط الموقع الديناميكية في Next.js و Payload',
    metaDescription:
      'إعداد plugin-seo مع تنظيف أوصاف الميتا وصور المشاركة الاجتماعية وتوليد خرائط الموقع التلقائية.',
    daysAgo: 11,
    relatedSlugs: ['smart-post-slugs-legacy-redirects', 'nextjs-isr-revalidate-strategy'],
    sections: [
      { type: 'h2', text: 'توحيد حقول SEO ومعاينتها قبل النشر' },
      {
        type: 'p',
        text: 'تحتوي كل من الصفحات والمقالات والتصنيفات على تبويب **محركات البحث والمشاركة** المدعوم بـ `@payloadcms/plugin-seo` مع مكون `SeoLivePreview` المخصص الذي يعرض شكل النتيجة في جوجل بشكل لحظي.',
      },
      { type: 'media', imageIndex: 49 },
      { type: 'h3', text: 'تنظيف الأوصاف وتفادي النصوص المشفرة' },
      {
        type: 'p',
        text: 'أضفنا خطافي `sanitizeMetaDescriptionBeforeChange` و `sanitizeMetaDescriptionAfterRead` لضمان خلو حقل `meta.description` من وسوم HTML أو المسافات الزائدة، مع تعبئة تلقائية من أول 240 حرفاً من المحتوى عند غياب الوصف اليدوي.',
      },
    ],
  },

  // =========================================================================
  // 3. Real Production Issues Solved Across Apps (8 posts)
  // =========================================================================
  {
    slug: 'd1-100-bound-parameter-limit',
    title: 'حل مشكلة حد الـ 100 معامل في Cloudflare D1 (SQLite Bound-Parameter Limit)',
    categoryKey: 'fixes',
    heroImageIndex: 120,
    metaTitle: 'حل حد الـ 100 معامل في Cloudflare D1 مع Payload',
    metaDescription:
      'كيف تغلبنا على خطأ D1_ERROR عند الاستعلام عن أكثر من 100 سجل عبر d1SafeQuery و chunkArray وتقليص معاملات البحث.',
    daysAgo: 12,
    relatedSlugs: ['arabic-morphological-search-boundaries', 'd1-drizzle-migrations-no-oninit'],
    sections: [
      { type: 'h2', text: 'تشخيص المشكلة في الإنتاج' },
      {
        type: 'p',
        text: 'تفرض قاعدة بيانات **Cloudflare D1** (المبنية على SQLite) حداً صارماً قدره **100 معامل ربط (Bound Parameters)** في الاستعلام الواحد. ولأن Payload ينفذ استعلامات `find` داخلياً عبر `WHERE id IN (?, ?, ...)`، فإن أي استعلام يعيد أكثر من 100 معرف أو فلتر `in` كبير ينهار فوراً في الإنتاج.',
      },
      {
        type: 'banner',
        style: 'error',
        text: 'رسالة الخطأ الشائعة: `D1_ERROR: too many SQL variables` عند جلب أكثر من 100 سجل أو عند البحث بعبارات عربية طويلة تولّد عشرات الصيغ الصرفية.',
      },
      { type: 'h2', text: 'الحل الهندسي في src/core/search/d1SafeQuery.ts' },
      {
        type: 'p',
        text: 'صممنا وحدة مساعدة متكاملة تحد كل دفعة استعلام بـ `D1_SAFE_BATCH_SIZE = 80`، مع دالة `findInBatches` للترقيم التسلسلي الآمن و `findByFieldInChunks` لتقسيم مصفوفات `in` الكبيرة إلى استعلامات متتالية.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `export const D1_SAFE_BATCH_SIZE = 80

export async function findByFieldInChunks<T>(
  payload: Payload,
  { collection, field, values, chunkSize = D1_SAFE_BATCH_SIZE }: FindByFieldInChunksArgs,
): Promise<T[]> {
  const chunks = chunkArray(Array.from(new Set(values)), Math.min(chunkSize, D1_SAFE_BATCH_SIZE))
  const collected: T[] = []
  for (const chunk of chunks) {
    const res = await payload.find({
      collection,
      where: { [field]: { in: chunk } },
      limit: chunk.length,
      pagination: false,
    })
    if (res?.docs?.length) collected.push(...(res.docs as T[]))
  }
  return collected
}`,
      },
      { type: 'media', imageIndex: 121 },
      { type: 'h3', text: 'تقييد استعلامات البحث متعدد الكلمات' },
      {
        type: 'p',
        text: 'في `buildSearchQueryWhere` قمنا أيضاً بتحديد حد أقصى 4 كلمات محتوى في استعلام SQL مع تقليص متغيرات التصريف لكل كلمة (`3` إلى `6` بدائل) بحيث لا يتجاوز الاستعلام 60-80 معاملاً أبداً.',
      },
    ],
  },
  {
    slug: 'keep-sharp-out-of-workers-and-cli-detection',
    title: 'إبقاء مكتبة sharp خارج حزمة Cloudflare Workers وحل تعارض CLI مع WORKERS_CI',
    categoryKey: 'fixes',
    heroImageIndex: 122,
    metaTitle: 'عزل مكتبة sharp عن Workers وحل تعارض WORKERS_CI',
    metaDescription:
      'كيف منعنا انهيار OpenNext بسبب المكتبات الأصلية لـ sharp وأصلحنا تعارض أوامر payload migrate تحت WORKERS_CI=1.',
    daysAgo: 13,
    relatedSlugs: ['opennext-windows-build-and-asset-strip', 'r2-dual-storage-modes-cfenv'],
    sections: [
      { type: 'h2', text: 'لماذا ينفجر البناء عند استيراد sharp؟' },
      {
        type: 'p',
        text: 'تعتمد مكتبة `sharp` لمعالجة الصور على ملفات ثنائية أصلية (Native C++ Binaries) لا يمكن تشغيلها داخل بيئة V8 Isolates في Cloudflare Workers. إذا ظهر `import "sharp"` في المستوى الأعلى لأي ملف يصل إلى حزمة الـ Worker، سيفشل البناء أو التشغيل.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// في src/payload.config.ts
const sharp = isCloudflareWorkers()
  ? undefined
  : (await import('./core/runtime/loadSharp.node')).default

// وفي src/core/runtime/isCloudflareWorkers.ts
export const isCloudflareWorkers = (): boolean => {
  if (process.env.WORKERS_CI === '1' || process.env.OPEN_NEXT_BUILD === '1') return true
  return globalThis.navigator?.userAgent === 'Cloudflare-Workers'
}`,
      },
      { type: 'media', imageIndex: 123 },
      { type: 'h2', text: 'مشكلة WORKERS_CI=1 مع أوامر Payload CLI (إصلاح v2.0.2)' },
      {
        type: 'p',
        text: 'أثناء النشر التلقائي في Cloudflare Workers CI، يكون المتغير `WORKERS_CI=1` مضبوطاً عند تشغيل `pnpm payload migrate`. كان النظام يظن أننا داخل Worker حقيقي فيختار مسار `getCloudflareContext` بدلاً من `getCloudflareContextFromWrangler`!',
      },
      {
        type: 'banner',
        style: 'success',
        text: 'الحل كان فحص `navigator.userAgent !== "Cloudflare-Workers"` إلى جانب مطابقة مسار `payload/bin.js` وأوامر `generate`/`migrate` لتمييز Node CLI بدقة تحت `WORKERS_CI=1`.',
      },
    ],
  },
  {
    slug: 'direct-to-r2-multipart-upload-25mb-fix',
    title: 'الرفع المباشر إلى Cloudflare R2 للملفات الكبيرة وتجاوز حد الذاكرة 25MB في Workers',
    categoryKey: 'fixes',
    heroImageIndex: 124,
    metaTitle: 'الرفع المباشر Multipart إلى Cloudflare R2 وتجاوز حد 25MB',
    metaDescription:
      'تفاصيل معمارية الرفع المجزأ مباشرة من المتصفح إلى R2 عبر روابط موقعة لتجنب حدود ذاكرة Cloudflare Workers.',
    daysAgo: 14,
    relatedSlugs: ['r2-dual-storage-modes-cfenv', 'hls-adaptive-streaming-and-remux-worker'],
    sections: [
      { type: 'h2', text: 'عنق الزجاجة عند تمرير الملفات عبر الخادم' },
      {
        type: 'p',
        text: 'الرفع التقليدي يمرر الملف من المتصفح إلى خادم Next.js/Worker ثم إلى R2، ما يصطدم بحدود حجم الطلب والذاكرة في Workers (25 ميجابايت للمرفقات الممررة). أما الفيديوهات والكتب الكبيرة فقد تصل إلى عدة جيجابايت.',
      },
      { type: 'h2', text: 'آلية الرفع المباشر المجزأ (S3 Multipart Presigned URLs)' },
      {
        type: 'list',
        ordered: true,
        items: [
          'يطلب المتصفح بدء الرفع عبر `/api/media/multipart/initiate` فينشئ الخادم `uploadId` على R2.',
          'يطلب أجزاء الرفع الموقعة من `/api/media/multipart/sign-parts` ويرفع الأجزاء بالتوازي مباشرة إلى R2.',
          'بعد الإتمام عبر `/api/media/multipart/complete`، يسجل المستند في Payload مع `context: { skipCloudStorage: true }`.',
        ],
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// قاعدة هامة في تسجيل الملفات المرفوعة مباشرة:
await req.payload.create({
  collection: 'media',
  data: { filename, mimeType, filesize, alt }, // بدون تمرير url
  context: { skipCloudStorage: true },
})`,
      },
      { type: 'media', imageIndex: 125 },
      {
        type: 'banner',
        style: 'warning',
        text: 'تأكد من تشغيل `pnpm configure:r2-cors` لتعريض ترويسات `ETag` و `Content-Length` و `Content-Range` لمتصفح المحرر أثناء الرفع المباشر.',
      },
    ],
  },
  {
    slug: 'r2-dual-storage-modes-cfenv',
    title: 'حل مشكلة روابط الوسائط في الإنتاج: دعم Dual R2 Modes وقراءة cfEnv في runtime',
    categoryKey: 'fixes',
    heroImageIndex: 126,
    metaTitle: 'حل روابط الوسائط ودعم Dual R2 Modes في الإنتاج',
    metaDescription:
      'تفاصيل إصلاح v2.0.4 لضمان تسجيل s3Storage في الإنتاج وقراءة R2_PUBLIC_URL من cfEnv.',
    daysAgo: 15,
    relatedSlugs: ['direct-to-r2-multipart-upload-25mb-fix', 'nextjs-r2-image-optimization'],
    sections: [
      { type: 'h2', text: 'لماذا اختفت روابط R2 في بعض بيئات الإنتاج؟' },
      {
        type: 'p',
        text: 'في الإصدار `v2.0.4` اكتشفنا حالتين دقيقتين: الأولى أن `process.env` قد لا يحتوي على متغيرات Wrangler أثناء وقت البناء مقارنة بـ `cfEnv` وقت التشغيل؛ والثانية أن عدم تسجيل إضافة التخزين عند غياب متغير في وقت البناء يغير سلوك توليد الروابط.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// دعم الوضعين في src/core/plugins/index.ts
const storageMode = storageCfg?.mode ?? 's3-presigned'
// 1) r2-binding عبر @payloadcms/storage-r2 مع cfEnv.R2
// 2) s3-presigned عبر @payloadcms/storage-s3 مع generateFileURL`,
      },
      { type: 'media', imageIndex: 127 },
      { type: 'h3', text: 'توحيد مصدر الرابط العام عبر getR2PublicBaseUrl' },
      {
        type: 'p',
        text: 'أصبح `getR2PublicBaseUrl(cfEnv)` يقرأ القيمة من `process.env` ثم يراجع `cfEnv` احتياطياً، وتقوم دالة `getMediaUrl` بإعادة كتابة أي مسار `/api/media/file/...` أو `/media/...` إلى رابط `r2.dev` العام أو النطاق المخصص بسلاسة.',
      },
    ],
  },
  {
    slug: 'arabic-morphological-search-boundaries',
    title: 'تطوير البحث الصرفي العربي ومنع التطابق العشوائي داخل الكلمات (Word-Boundary Scoring)',
    categoryKey: 'fixes',
    heroImageIndex: 128,
    metaTitle: 'تطوير البحث الصرفي العربي وتقييم الملاءمة بـ 5 مستويات',
    metaDescription:
      'كيف حللنا مشكلة التطابقات الوهمية داخل الكلمات وبنينا خوارزمية تقييم من 5 مستويات مع قص ذكي للمقتطفات.',
    daysAgo: 16,
    relatedSlugs: ['payload-search-plugin-beforesync', 'd1-100-bound-parameter-limit'],
    sections: [
      { type: 'h2', text: 'مشكلة البحث السطحي بـ LIKE' },
      {
        type: 'p',
        text: 'الاعتماد على `LIKE %word%` فقط في العربية يعطي نتائج مضللة؛ فالبحث عن كلمة قصيرة قد يطابق منتصف كلمة أخرى لا علاقة لها بالمعنى، كما أن تجاهل السوابق واللواحق (`الـ`، `و`، `بـ`، `ة`/`ه`) يفوّت نتائج صحيحة.',
      },
      { type: 'h2', text: 'نظام التصفية والتقييم الخماسي في searchUtils.ts' },
      {
        type: 'list',
        ordered: true,
        items: [
          'بوابة التحقق الصارمة (`buildArabicWordBoundaryRegex`): ترفض أي تطابق يحدث في منتصف الكلمة.',
          'المستوى الأول: مكافأة ضخمة لتطابق العبارة الكاملة في العنوان أو الوصف أو المتن.',
          'المستوى الثاني (`computeMinimumTokenSpan`): حساب أقصر مسافة حرفية تجمع كل كلمات البحث في جملة واحدة.',
          'المستوى الثالث والرابع: أوزان الحقول (العنوان +65، التصنيف +30، المتن +20) ونسبة تغطية الكلمات.',
          'المستوى الخامس: عدّ التطابقات الدقيق وتلفيق مقتطف متمركز (`getContentSnippet`) يقفز إلى أقرب مسافة بيضاء حتى لا تُقطع الكلمات العربية.',
        ],
      },
      { type: 'media', imageIndex: 129 },
      {
        type: 'code',
        language: 'typescript',
        code: `export function formatMatchCountLabel(count: number): string {
  if (count === 1) return 'تطابق واحد'
  if (count === 2) return 'تطابقان'
  if (count >= 3 && count <= 10) return \`\${count} تطابقات\`
  return \`\${count} تطابقاً\`
}`,
      },
    ],
  },
  {
    slug: 'smart-post-slugs-legacy-redirects',
    title: 'حماية الروابط القديمة عند التحول إلى مسار التاريخ والرقم (YYYY/MM/DD/{id})',
    categoryKey: 'fixes',
    heroImageIndex: 130,
    metaTitle: 'مسارات التاريخ والرقم للمقالات وحماية الروابط القديمة',
    metaDescription:
      'كيف يعمل نظام postSlugStrategy المرن مع legacySlug والإنشاء التلقائي للتحويلات في Payload Redirects.',
    daysAgo: 17,
    relatedSlugs: ['payload-hooks-lifecycle-safety', 'nextjs-seo-sitemap-opengraph'],
    sections: [
      { type: 'h2', text: 'استراتيجيتا الروابط في site.config.ts' },
      {
        type: 'p',
        text: 'تفضل المواقع الإخبارية روابط قصيرة ثابتة بصيغة `YYYY/MM/DD/{id}` (عبر `date-id`) لتجنب مشاكل ترميز الحروف العربية في الروابط، بينما تفضل المواقع التقنية `title-slug`. لذلك جعلنا الخيار قابلاً للتبديل من `siteConfig.features.postSlugStrategy`.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `// في ensurePostNumericPathAfterChange:
if (previousSlug && previousSlug !== next && docWithLegacy.legacySlug) {
  await req.payload.create({
    collection: 'redirects',
    data: {
      from: \`/posts/\${previousSlug}\`,
      to: { type: 'custom', url: \`/posts/\${next}\` },
    },
    context: { ...req.context, disableRevalidate: true },
  })
}`,
      },
      { type: 'media', imageIndex: 131 },
      {
        type: 'p',
        text: 'بفضل حفظ `legacySlug` وتسجيل تحويلة 301/307 تلقائياً في مجموعة `redirects` عند تغير تاريخ النشر أو الرابط، لا يفقد الموقع أي زائر قادم من محركات البحث أو الروابط المشاركة قديماً.',
      },
    ],
  },
  {
    slug: 'opennext-windows-build-and-asset-strip',
    title: 'مشكلة حزم OpenNext على Windows وتضمين libsql وتجريد الوسائط المحلية من الأصول',
    categoryKey: 'fixes',
    heroImageIndex: 132,
    metaTitle: 'حلول بناء OpenNext Cloudflare على Windows وتضمين libsql',
    metaDescription:
      'شرح السكربتات الثلاثة التي تعالج مسارات Windows وتجريد public/media وتتبع @libsql في OpenNext.',
    daysAgo: 18,
    relatedSlugs: ['keep-sharp-out-of-workers-and-cli-detection', 'd1-drizzle-migrations-no-oninit'],
    sections: [
      { type: 'h2', text: 'ثلاث عقبات واجهتنا عند النشر على Cloudflare' },
      {
        type: 'list',
        items: [
          '**حد أصول Workers (Assets):** مجلد `public/media` التجريبي قد يضخم حزمة `.open-next/assets`، لذا يقوم `strip-local-media-from-cf-assets.mjs` بتجريده لأن الوسائط الفعلية تُخدم من R2.',
          '**مسارات Windows المطلقة في OpenNext:** كان البناء على Windows يكتب مسارات جهاز المطور أحياناً، لذا يعيد `patch-cf-windows-handler.mjs` بناء الجذر ديناميكياً عبر `path.resolve(".")`.',
          '**اختفاء تبعيات libsql في Trace:** يضمن `include-libsql-in-next-trace.mjs` بقاء حزم `@libsql/client` المطلوبة في أثر البناء.',
        ],
      },
      { type: 'media', imageIndex: 133 },
      {
        type: 'banner',
        style: 'info',
        text: 'تُشغّل هذه السكربتات تلقائياً داخل أوامر `pnpm build` و `pnpm preview` و `pnpm deploy` في `package.json` دون تدخل يدوي.',
      },
    ],
  },
  {
    slug: 'd1-drizzle-migrations-no-oninit',
    title: 'استبدال حيل SQL داخل onInit بترحيلات Drizzle الآمنة في قاعدة بيانات D1',
    categoryKey: 'fixes',
    heroImageIndex: 134,
    metaTitle: 'ترحيلات Drizzle الآمنة لقاعدة Cloudflare D1 بدلاً من onInit',
    metaDescription:
      'لماذا نمنع تنفيذ CREATE TABLE أو ALTER TABLE داخل onInit ونعتمد دورة payload migrate:create و wrangler d1 migrations apply.',
    daysAgo: 19,
    relatedSlugs: ['d1-100-bound-parameter-limit', 'opennext-windows-build-and-asset-strip'],
    sections: [
      { type: 'h2', text: 'خطورة تعديل المخطط أثناء التشغيل (Cold Start)' },
      {
        type: 'p',
        text: 'وضع استعلامات `CREATE TABLE IF NOT EXISTS` أو `ALTER TABLE` داخل `onInit` في `payload.config.ts` يبطئ كل بداية تشغيل باردة (Cold Start) للـ Worker، وقد يسبب تضارباً عند تزامن عدة طلبات أو اختلافات صامتة مع Drizzle Schema.',
      },
      { type: 'h2', text: 'سير العمل المعتمد في الترحيلات' },
      {
        type: 'code',
        language: 'javascript',
        code: `// 1. توليد ملف الترحيل بعد تعديل أي Collection:
// pnpm payload migrate:create

// 2. تطبيقه محلياً أو على السحابة:
// npx wrangler d1 migrations apply kit-lab-db --local
// npx wrangler d1 migrations apply kit-lab-db --remote`,
      },
      { type: 'media', imageIndex: 135 },
      {
        type: 'quote',
        text: 'الالتزام بترحيلات Drizzle الرسمية يحافظ على تطابق السكيمة 100% بين بيئة التطوير المحلية وبيئة الإنتاج السحابية.',
      },
    ],
  },

  // =========================================================================
  // 4. Our Webapp Architecture (5 posts)
  // =========================================================================
  {
    slug: 'webapp-site-config-and-modules-registry',
    title: 'تشريح منصة payload-reusablekit: كيف يدير site.config.ts و modules.registry.ts كل شيء',
    categoryKey: 'webapp',
    heroImageIndex: 160,
    metaTitle: 'بنية payload-reusablekit عبر site.config.ts و modules.registry.ts',
    metaDescription:
      'كيف صممنا نواة قابلة لإعادة الاستخدام تفصل الهوية والإعدادات والموديولات الاختيارية عن البنية الأساسية.',
    daysAgo: 20,
    relatedSlugs: ['kit-sync-three-zone-workflow', 'content-bundles-and-media-modules'],
    sections: [
      { type: 'h2', text: 'فلسفة المصدر الواحد للحقيقة (Single Source of Truth)' },
      {
        type: 'p',
        text: 'بدلاً من نسخ الكود وتعديل النصوص والألوان داخل عشرات الملفات، يجمع `src/config/site.config.ts` كل إعدادات الموقع: الهوية، اللغة واتجاه RTL/LTR، تفعيل التاريخ الهجري، استراتيجية روابط المقالات، وضع تخزين R2، وتبديل الموديولات السبعة.',
      },
      {
        type: 'code',
        language: 'typescript',
        code: `features: {
  modules: {
    videos: true,
    audio: true,
    galleries: true,
    books: true,
    contentBundles: true,
    microPosts: true,
    arabicEditorial: true,
  },
  postSlugStrategy: 'title-slug',
}`,
      },
      { type: 'media', imageIndex: 161 },
      { type: 'h2', text: 'التسجيل الديناميكي للموديولات' },
      {
        type: 'p',
        text: 'يقرأ `src/config/modules.registry.ts` تلك الإعدادات فيحقن تلقائياً مجموعات الموديولات النشطة ونقاط النهاية (Endpoints) وبلوكات Page Builder داخل `payload.config.ts` ومجموعة `Pages` دون أي تعديل يدوي في النواة.',
      },
    ],
  },
  {
    slug: 'hls-adaptive-streaming-and-remux-worker',
    title: 'بث الفيديو المتكيف HLS ومطابقة المجلدات تلقائياً مع Worker التحويل إلى MP4',
    categoryKey: 'webapp',
    heroImageIndex: 162,
    metaTitle: 'نظام البث المتكيف HLS ومطابقة المجلدات و MP4 Remux Worker',
    metaDescription:
      'كيف يعمل موديول المرئيات مع Vidstack و hls.js والرفع المجمع و Worker تحويل البث إلى MP4 للتحميل.',
    daysAgo: 21,
    relatedSlugs: ['direct-to-r2-multipart-upload-25mb-fix', 'content-bundles-and-media-modules'],
    sections: [
      { type: 'h2', text: 'رفع حزم HLS المنظمة إلى R2' },
      {
        type: 'p',
        text: 'يدعم موديول المرئيات (`src/modules/videos`) تشغيل بث HLS متعدد الجودات عبر **Vidstack** و **hls.js**. وعند رفع مجلد HLS، نستخدم مفتاحاً حتمياً بصيغة `hls/video-{id}` بحيث يمكن استئناف الرفع المتقطع أو مطابقة الفيديوهات تلقائياً عبر `videoHlsMatcher.ts`.',
      },
      { type: 'media', imageIndex: 163 },
      { type: 'h2', text: 'تنزيل البث كملف MP4 عبر workers/mp4-remux' },
      {
        type: 'p',
        text: 'لتقديم زر تحميل مباشر بصيغة MP4 للمشاهد حتى عندما يكون الفيديو مخزناً بصيغة HLS، يوفر المشروع عاملاً مستقلاً `workers/mp4-remux` يعيد تجميع التدفق مع ضبط ترويسة `Content-Disposition: attachment` واسم ملف نظيف بالعربية.',
      },
      {
        type: 'banner',
        style: 'success',
        text: 'يمكن للمحرر سحب وإفلات مجلد كامل يحتوي على `master.m3u8` ومقاطع الجودة ليقوم مكون `VideoBulkUpload` بربطه ورفعه دفعة واحدة.',
      },
    ],
  },
  {
    slug: 'arabic-editorial-toc-footnotes',
    title: 'موديول التحرير العربي: استخراج جدول المحتويات تلقائياً وتنسيق الآيات والهوامش التفاعلية',
    categoryKey: 'webapp',
    heroImageIndex: 164,
    metaTitle: 'موديول التحرير العربي: جدول المحتويات والآيات والهوامش',
    metaDescription:
      'كيف يحول enhanceArabicTypography مقالات Payload إلى تجربة قراءة عربية متكاملة مع فهرس جانبي وهوامش ثنائية الاتجاه.',
    daysAgo: 22,
    relatedSlugs: ['payload-lexical-custom-blocks', 'webapp-site-config-and-modules-registry'],
    sections: [
      { type: 'h2', text: 'معالجة ذكية دون المساس بالنص الأصلي' },
      {
        type: 'p',
        text: 'يقوم `enhanceArabicTypography` في `src/modules/arabic-editorial/lib/enhanceArabicTypography.ts` بتحليل شجرة Lexical أثناء العرض وتوليد `tocItems` تلقائياً من عناوين `h2` و `h3` مع الحفاظ على 100% من كلمات النص الأصلية.',
      },
      { type: 'h3', text: 'القدرات التحريرية المدمجة' },
      {
        type: 'list',
        items: [
          'تمييز الآيات القرآنية تلقائياً داخل `{...}` أو `﴿...﴾` أو بالرسم العثماني وعرضها بخط `font-quran` (Amiri).',
          'تحويل روابط الحواشي `#_ftnN` و `#_ftnrefN` إلى مراجع تفاعلية ثنائية الاتجاه مع قسم هوامش منظم في نهاية المقال.',
          'بناء جدول محتويات تفاعلي (`TocEditor`) يسهل القفز بين محاور المقال الطويل بسلاسة.',
        ],
      },
      { type: 'media', imageIndex: 165 },
    ],
  },
  {
    slug: 'content-bundles-and-media-modules',
    title: 'حزم المحتوى المترابطة (Content Bundles) ومكتبة الكتب والصوتيات والتغطيات المصورة',
    categoryKey: 'webapp',
    heroImageIndex: 166,
    metaTitle: 'حزم المحتوى المترابطة وموديولات الوسائط في المنصة',
    metaDescription:
      'كيف تربط Content Bundles المقالات والفيديوهات والصوتيات والكتب ومعارض الصور في تجربة تصفح موحدة.',
    daysAgo: 23,
    relatedSlugs: ['webapp-site-config-and-modules-registry', 'hls-adaptive-streaming-and-remux-worker'],
    sections: [
      { type: 'h2', text: 'منظومة نشر متعددة الوسائط' },
      {
        type: 'p',
        text: 'في كثير من الفعاليات أو الملفات الصحفية، ينتج الفريق مقالاً مكتوباً وفيديو وتغطية مصورة وتسجيلاً صوتياً وكتيباً بصيغة PDF. يربط موديول `content-bundles` كل هذه الأنواع داخل حزمة واحدة تظهر للمحرر عبر لوحة `LinkedContentPanel` وللقارئ كملف متكامل.',
      },
      { type: 'media', imageIndex: 167 },
      { type: 'h3', text: 'نظرة سريعة على الموديولات السبعة' },
      {
        type: 'list',
        items: [
          '`videos` و `video-series`: سلاسل وحلقات مرئية مع مشغل متقدم وسجل مشاهدة.',
          '`audio`: تسجيلات صوتية مع فصول زمنية ونصوص مفرغة قابلة للبحث.',
          '`galleries`: معارض وتغطيات مصورة مع عارض ملء الشاشة وبيانات المصور.',
          '`books`: مكتبة إلكترونية لملفات PDF مع تصنيفات مكتبية مستقلة.',
          '`micro-posts` (`tweets`): تدوينات سريعة بتدفق زمني تنازلي.',
        ],
      },
    ],
  },
  {
    slug: 'kit-sync-three-zone-workflow',
    title: 'استراتيجية المزامنة الثلاثية (kit:sync) بين القالب الأم والمواقع الفرعية ومختبر التطوير',
    categoryKey: 'webapp',
    heroImageIndex: 168,
    metaTitle: 'سير عمل kit:sync ثلاثي المناطق بين Kit Lab والقالب الأم',
    metaDescription:
      'كيف نطور الميزات ونختبرها في Kit Lab ثم نعممها إلى payload-reusablekit والمواقع المستفيدة عبر kit:sync.',
    daysAgo: 24,
    relatedSlugs: ['webapp-site-config-and-modules-registry', 'opennext-windows-build-and-asset-strip'],
    sections: [
      { type: 'h2', text: 'تنظيم الملكية عبر 3 مناطق واضحة' },
      {
        type: 'p',
        text: 'للحفاظ على قابلية التحديث في عشرات المشاريع المبنية على نفس النواة، يقسم ملف `.kit-sync.json` وسكربت `scripts/kit-sync.mjs` المستودع إلى ثلاث مناطق: النواة المشتركة (`src/core` و `src/modules`) التي تتحدث آلياً، وملفات الهوية والتكوين (`site.config.ts`) التي تبقى مملوكة للموقع، والإضافات الخاصة بكل مشروع.',
      },
      {
        type: 'code',
        language: 'javascript',
        code: `// فحص حالة المزامنة وتطبيق التحديثات في أي موقع فرعي:
// pnpm kit:status
// pnpm kit:diff
// pnpm kit:sync`,
      },
      { type: 'media', imageIndex: 169 },
      {
        type: 'banner',
        style: 'info',
        text: 'هذا المختبر (`kit-lab`) يعمل كبيئة اختبار متكاملة لكل الموديولات الـ 7 قبل اعتماد أي ترقية رسمية في المستودع الأم.',
      },
    ],
  },
]
