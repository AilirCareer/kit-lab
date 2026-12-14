import 'dotenv/config'
import promiseLimit from 'promise-limit'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'

import configPromise from '../src/payload.config'
import type { Media, Post } from '../src/payload-types'
import { findInBatches } from '../src/core/search/d1SafeQuery'
import { ARABIC_TECHNICAL_POSTS, buildLexicalContent } from './data/arabic-posts'
import { REPORTS_ARABIC_POSTS } from './data/reports-posts'

const ALL_ARABIC_POSTS = [...ARABIC_TECHNICAL_POSTS, ...REPORTS_ARABIC_POSTS]

const disableRevalidate = { disableRevalidate: true }

interface ThemeConfig {
  key: string
  folderName: string
  prefix: string
  badge: string
  englishLabel: string
  arabicTopic: string
  palettes: Array<{ bgStart: string; bgEnd: string; accent: string; secondary: string }>
  subtopics: string[]
}

const IMAGE_THEMES: ThemeConfig[] = [
  {
    key: 'payload',
    folderName: 'بنية Payload CMS',
    prefix: 'payload-arch',
    badge: 'PAYLOAD CMS v3',
    englishLabel: 'Collections · Hooks · RBAC · Lexical',
    arabicTopic: 'معمارية Payload CMS وإدارة المحتوى',
    palettes: [
      { bgStart: '#09090b', bgEnd: '#18181b', accent: '#38bdf8', secondary: '#818cf8' },
      { bgStart: '#0f172a', bgEnd: '#1e1b4b', accent: '#60a5fa', secondary: '#c084fc' },
      { bgStart: '#111827', bgEnd: '#1f2937', accent: '#22d3ee', secondary: '#34d399' },
      { bgStart: '#171717', bgEnd: '#262626', accent: '#f472b6', secondary: '#38bdf8' },
    ],
    subtopics: [
      'Collections Schema',
      'Lexical RichText AST',
      'Access Control RBAC',
      'Local API Zero-Hop',
      'Hooks & Context Flags',
      'Search Plugin Sync',
      'Globals & Navigation',
      'Drafts & Versions',
    ],
  },
  {
    key: 'nextjs',
    folderName: 'تطوير Next.js 16',
    prefix: 'nextjs-guide',
    badge: 'NEXT.JS 16 + REACT 19',
    englishLabel: 'App Router · Server Components · ISR',
    arabicTopic: 'تطوير واجهات Next.js 16 والأداء السحابي',
    palettes: [
      { bgStart: '#020617', bgEnd: '#0f172a', accent: '#e2e8f0', secondary: '#38bdf8' },
      { bgStart: '#0c0a09', bgEnd: '#1c1917', accent: '#f59e0b', secondary: '#fbbf24' },
      { bgStart: '#042f2e', bgEnd: '#134e4a', accent: '#2dd4bf', secondary: '#5eead4' },
      { bgStart: '#1e1b4b', bgEnd: '#312e81', accent: '#a5b4fc', secondary: '#38bdf8' },
    ],
    subtopics: [
      'Server vs Client',
      'On-Demand ISR',
      'Metadata & SEO',
      'Live Preview Mode',
      'R2 Image Pipeline',
      'Streaming Suspense',
      'Route Groups Layout',
      'Dynamic Sitemaps',
    ],
  },
  {
    key: 'cloudflare',
    folderName: 'سحابة Cloudflare D1 و R2',
    prefix: 'cloudflare-edge',
    badge: 'CLOUDFLARE D1 & R2',
    englishLabel: 'Edge SQLite · Object Storage · Workers',
    arabicTopic: 'البنية السحابية على Cloudflare D1 و R2',
    palettes: [
      { bgStart: '#431407', bgEnd: '#7c2d12', accent: '#fb923c', secondary: '#fde047' },
      { bgStart: '#0f172a', bgEnd: '#0c4a6e', accent: '#38bdf8', secondary: '#fb923c' },
      { bgStart: '#18181b', bgEnd: '#451a03', accent: '#f59e0b', secondary: '#34d399' },
      { bgStart: '#052e16', bgEnd: '#14532d', accent: '#4ade80', secondary: '#38bdf8' },
    ],
    subtopics: [
      'D1 SQLite Edge',
      'R2 Zero-Egress CDN',
      'Presigned Multipart',
      'HLS Stream Storage',
      'Drizzle Migrations',
      'Workers Runtime',
      'CORS & Cache Headers',
      'OpenNext Deployment',
    ],
  },
  {
    key: 'fixes',
    folderName: 'حلول مشاكل الإنتاج',
    prefix: 'issue-fix',
    badge: 'PRODUCTION FIXES',
    englishLabel: 'D1 Limits · Sharp Isolation · Redirects',
    arabicTopic: 'حلول وتجارب مشاكل الإنتاج الفعلية',
    palettes: [
      { bgStart: '#450a0a', bgEnd: '#7f1d1d', accent: '#f87171', secondary: '#fbbf24' },
      { bgStart: '#1e1b4b', bgEnd: '#4c1d95', accent: '#c084fc', secondary: '#34d399' },
      { bgStart: '#064e3b', bgEnd: '#065f46', accent: '#34d399', secondary: '#60a5fa' },
      { bgStart: '#2e1065', bgEnd: '#581c87', accent: '#e879f9', secondary: '#38bdf8' },
    ],
    subtopics: [
      'D1 100-Param Chunking',
      'Sharp Worker Shim',
      'WORKERS_CI CLI Fix',
      '25MB Direct R2 Bypass',
      'cfEnv Production URLs',
      'Arabic Word-Boundary',
      'Legacy Slug Redirects',
      'Windows OpenNext Patch',
    ],
  },
  {
    key: 'ui',
    folderName: 'تصميم وواجهات المنصة',
    prefix: 'ui-showcase',
    badge: 'KIT LAB DESIGN',
    englishLabel: 'RTL Typography · Page Builder · Modules',
    arabicTopic: 'تصميم الواجهات العربية وموديولات المنصة',
    palettes: [
      { bgStart: '#0f172a', bgEnd: '#334155', accent: '#38bdf8', secondary: '#f472b6' },
      { bgStart: '#3b0764', bgEnd: '#6b21a8', accent: '#d8b4fe', secondary: '#22d3ee' },
      { bgStart: '#172554', bgEnd: '#1d4ed8', accent: '#93c5fd', secondary: '#fde047' },
      { bgStart: '#134e4a', bgEnd: '#0f766e', accent: '#5eead4', secondary: '#f472b6' },
    ],
    subtopics: [
      'RTL Editorial UI',
      'Quranic Amiri Font',
      'Bidirectional Footnotes',
      'Vidstack HLS Player',
      'Media Library Grid',
      'Content Bundles Hub',
      'Portal Hero Slider',
      'Tailwind v4 Tokens',
    ],
  },
]

const DIMENSIONS = [
  { width: 1200, height: 675 },
  { width: 1200, height: 800 },
  { width: 1000, height: 1000 },
  { width: 1200, height: 630 },
]

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function buildPatternSvg(patternIdx: number, width: number, height: number, accent: string, secondary: string): string {
  switch (patternIdx % 6) {
    case 0:
      // Concentric orbital rings
      return `
        <circle cx="${Math.round(width * 0.82)}" cy="${Math.round(height * 0.24)}" r="${Math.round(height * 0.34)}" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="2" />
        <circle cx="${Math.round(width * 0.82)}" cy="${Math.round(height * 0.24)}" r="${Math.round(height * 0.22)}" fill="${accent}" fill-opacity="0.08" />
        <circle cx="${Math.round(width * 0.16)}" cy="${Math.round(height * 0.78)}" r="${Math.round(height * 0.26)}" fill="none" stroke="${secondary}" stroke-opacity="0.2" stroke-width="2" stroke-dasharray="10 8" />
      `
    case 1:
      // Diagonal architectural bars
      return `
        <g opacity="0.16" stroke="${accent}" stroke-width="2">
          <line x1="0" y1="${height}" x2="${Math.round(width * 0.45)}" y2="0" />
          <line x1="${Math.round(width * 0.12)}" y1="${height}" x2="${Math.round(width * 0.57)}" y2="0" />
          <line x1="${Math.round(width * 0.55)}" y1="${height}" x2="${width}" y2="0" stroke="${secondary}" />
          <line x1="${Math.round(width * 0.68)}" y1="${height}" x2="${width}" y2="${Math.round(height * 0.22)}" stroke="${secondary}" />
        </g>
      `
    case 2:
      // Isometric cards / blocks
      return `
        <rect x="${Math.round(width * 0.08)}" y="${Math.round(height * 0.15)}" width="${Math.round(width * 0.24)}" height="${Math.round(height * 0.28)}" rx="18" fill="${accent}" fill-opacity="0.1" stroke="${accent}" stroke-opacity="0.3" />
        <rect x="${Math.round(width * 0.68)}" y="${Math.round(height * 0.56)}" width="${Math.round(width * 0.24)}" height="${Math.round(height * 0.28)}" rx="18" fill="${secondary}" fill-opacity="0.1" stroke="${secondary}" stroke-opacity="0.3" />
      `
    case 3:
      // Circuit nodes
      return `
        <path d="M ${Math.round(width * 0.1)} ${Math.round(height * 0.25)} H ${Math.round(width * 0.3)} L ${Math.round(width * 0.38)} ${Math.round(height * 0.38)} H ${Math.round(width * 0.6)}" fill="none" stroke="${accent}" stroke-opacity="0.25" stroke-width="3" />
        <path d="M ${Math.round(width * 0.9)} ${Math.round(height * 0.75)} H ${Math.round(width * 0.7)} L ${Math.round(width * 0.62)} ${Math.round(height * 0.62)}" fill="none" stroke="${secondary}" stroke-opacity="0.25" stroke-width="3" />
        <circle cx="${Math.round(width * 0.1)}" cy="${Math.round(height * 0.25)}" r="6" fill="${accent}" opacity="0.6" />
        <circle cx="${Math.round(width * 0.9)}" cy="${Math.round(height * 0.75)}" r="6" fill="${secondary}" opacity="0.6" />
      `
    case 4:
      // Smooth wave horizon
      return `
        <path d="M 0 ${Math.round(height * 0.72)} Q ${Math.round(width * 0.25)} ${Math.round(height * 0.58)} ${Math.round(width * 0.5)} ${Math.round(height * 0.72)} T ${width} ${Math.round(height * 0.68)} V ${height} H 0 Z" fill="${accent}" fill-opacity="0.09" />
        <path d="M 0 ${Math.round(height * 0.8)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.92)} ${Math.round(width * 0.68)} ${Math.round(height * 0.78)} T ${width} ${Math.round(height * 0.84)} V ${height} H 0 Z" fill="${secondary}" fill-opacity="0.08" />
      `
    default:
      // Terminal window accents
      return `
        <circle cx="${Math.round(width * 0.12)}" cy="${Math.round(height * 0.18)}" r="7" fill="#ef4444" opacity="0.7" />
        <circle cx="${Math.round(width * 0.15)}" cy="${Math.round(height * 0.18)}" r="7" fill="#f59e0b" opacity="0.7" />
        <circle cx="${Math.round(width * 0.18)}" cy="${Math.round(height * 0.18)}" r="7" fill="#22c55e" opacity="0.7" />
        <rect x="${Math.round(width * 0.11)}" y="${Math.round(height * 0.76)}" width="${Math.round(width * 0.32)}" height="10" rx="5" fill="${accent}" opacity="0.25" />
        <rect x="${Math.round(width * 0.11)}" y="${Math.round(height * 0.8)}" width="${Math.round(width * 0.2)}" height="10" rx="5" fill="${secondary}" opacity="0.2" />
      `
  }
}

async function createThemedWebpBuffer(index: number): Promise<{
  buffer: Buffer
  filename: string
  alt: string
  caption: string
  theme: ThemeConfig
}> {
  const themeIdx = Math.floor(index / 40) % IMAGE_THEMES.length
  const localIdx = (index % 40) + 1
  const theme = IMAGE_THEMES[themeIdx]
  const palette = theme.palettes[index % theme.palettes.length]
  const dim = DIMENSIONS[index % DIMENSIONS.length]
  const subtopic = theme.subtopics[index % theme.subtopics.length]
  const serial = String(localIdx).padStart(3, '0')
  const globalSerial = String(index + 1).padStart(3, '0')
  const filename = `${theme.prefix}-${serial}.webp`

  const { width, height } = dim
  const pattern = buildPatternSvg(index, width, height, palette.accent, palette.secondary)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${palette.bgStart}" />
        <stop offset="100%" stop-color="${palette.bgEnd}" />
      </linearGradient>
      <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1" />
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)" />
    <rect width="${width}" height="${height}" fill="url(#grid)" />
    ${pattern}
    <rect x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.09)}" width="${Math.round(width * 0.88)}" height="${Math.round(height * 0.82)}" rx="26" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.14)" stroke-width="1.5" />
    <rect x="${Math.round(width * 0.5 - 140)}" y="${Math.round(height * 0.25)}" width="280" height="36" rx="18" fill="${palette.accent}" fill-opacity="0.18" stroke="${palette.accent}" stroke-opacity="0.45" />
    <text x="50%" y="${Math.round(height * 0.25 + 24)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" letter-spacing="1.5" fill="${palette.accent}">${escapeXml(theme.badge)} #${globalSerial}</text>
    <text x="50%" y="50%" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(Math.min(width, height) * 0.068)}" font-weight="bold" fill="#ffffff">${escapeXml(subtopic)}</text>
    <text x="50%" y="62%" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(Math.min(width, height) * 0.032)}" fill="rgba(255,255,255,0.72)">${escapeXml(theme.englishLabel)}</text>
    <text x="50%" y="79%" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" fill="rgba(255,255,255,0.48)">kit-lab.ailircareer.workers.dev · Cloudflare R2 Asset ${globalSerial}/200</text>
  </svg>`

  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 86 }).toBuffer()

  return {
    buffer,
    filename,
    alt: `${theme.arabicTopic} — ${subtopic} (#${globalSerial})`,
    caption: `صورة توضيحية رقم ${globalSerial} ضمن محور ${theme.folderName}: ${subtopic}.`,
    theme,
  }
}

function makeSimpleRichText(text: string) {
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
          children: [
            {
              type: 'text',
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text,
              version: 1,
            },
          ],
        },
      ],
    },
  }
}

async function withRetry<T>(fn: () => Promise<T>, label: string, retries = 3): Promise<T> {
  let lastErr: unknown
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      if (attempt < retries) {
        const delayMs = 400 * attempt
        await new Promise((r) => setTimeout(r, delayMs))
      }
    }
  }
  throw new Error(`${label} failed after ${retries} attempts: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`)
}

async function ensureFolder(payload: Payload, name: string): Promise<number> {
  const existing = await payload.find({
    collection: 'payload-folders',
    where: { name: { equals: name } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    return existing.docs[0].id
  }
  const created = await payload.create({
    collection: 'payload-folders',
    data: { name, folder: null },
    overrideAccess: true,
  })
  console.log(`  [created] folder: ${name} (id=${created.id})`)
  return created.id
}

async function ensureCategory(
  payload: Payload,
  args: { title: string; slug: string; description: string; heroImage?: number },
) {
  const existing = await payload.find({
    collection: 'categories',
    where: {
      or: [{ slug: { equals: args.slug } }, { title: { equals: args.title } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    return existing.docs[0]
  }
  const created = await payload.create({
    collection: 'categories',
    data: {
      title: args.title,
      slug: args.slug,
      description: args.description,
      layout: 'magazine',
      showSubcategories: true,
      ...(args.heroImage ? { heroImage: args.heroImage } : {}),
    },
    context: disableRevalidate,
    overrideAccess: true,
  })
  console.log(`  [created] category: ${args.title} (${args.slug})`)
  return created
}

async function main() {
  const totalImagesArg = process.argv.find((a) => a.startsWith('--images='))
  const totalImages = totalImagesArg ? Math.max(1, Number(totalImagesArg.split('=')[1])) : 200
  const concurrencyArg = process.argv.find((a) => a.startsWith('--concurrency='))
  const concurrency = concurrencyArg ? Math.max(1, Number(concurrencyArg.split('=')[1])) : 3

  console.log(`Starting bulk seed (${totalImages} R2 images + ${ALL_ARABIC_POSTS.length} Arabic posts, concurrency=${concurrency})...`)
  const payload = await getPayload({ config: configPromise })

  // 1. Ensure admin user
  const adminRes = await payload.find({
    collection: 'users',
    where: { role: { equals: 'admin' } },
    limit: 1,
    overrideAccess: true,
  })
  let adminUser = adminRes.docs[0]
  if (!adminUser) {
    adminUser = await payload.create({
      collection: 'users',
      data: {
        email: 'admin@kit-lab.dev',
        username: 'admin',
        name: 'مدير مختبر التطوير',
        role: 'admin',
        password: 'KitLabAdmin!2026',
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log(`  [created] admin user (id=${adminUser.id})`)
  }

  // 2. Ensure 5 Media Folders
  const folderIdsByKey = new Map<string, number>()
  for (const theme of IMAGE_THEMES) {
    const id = await ensureFolder(payload, theme.folderName)
    folderIdsByKey.set(theme.key, id)
  }

  // 3. Load existing media filenames via D1-safe batched pagination
  const existingMediaDocs = await findInBatches<{ id: number; filename?: string }>(payload, {
    collection: 'media',
    depth: 0,
    overrideAccess: true,
    select: { filename: true },
    maxDocs: 2000,
  })
  const mediaIdByFilename = new Map<string, number>()
  for (const doc of existingMediaDocs) {
    if (doc.filename) {
      mediaIdByFilename.set(doc.filename, doc.id)
    }
  }
  console.log(`  Found ${mediaIdByFilename.size} existing media docs in DB.`)

  // 4. Generate & upload 200 images to R2 + Media collection
  const uploadedMediaIds: number[] = new Array(totalImages)
  let createdCount = 0
  let skippedCount = 0
  const limit = promiseLimit(concurrency)

  await Promise.all(
    Array.from({ length: totalImages }, (_, idx) =>
      limit(async () => {
        const spec = await createThemedWebpBuffer(idx)
        const existingId = mediaIdByFilename.get(spec.filename)
        if (existingId != null) {
          uploadedMediaIds[idx] = existingId
          skippedCount++
          return
        }

        const folderId = folderIdsByKey.get(spec.theme.key)
        const doc = await withRetry(
          () =>
            payload.create({
              collection: 'media',
              data: {
                alt: spec.alt,
                caption: makeSimpleRichText(spec.caption) as unknown as Media['caption'],
                ...(folderId ? { folder: folderId } : {}),
              },
              file: {
                data: spec.buffer,
                mimetype: 'image/webp',
                name: spec.filename,
                size: spec.buffer.byteLength,
              },
              context: disableRevalidate,
              overrideAccess: true,
            }),
          `Upload ${spec.filename}`,
        )

        uploadedMediaIds[idx] = doc.id
        mediaIdByFilename.set(spec.filename, doc.id)
        createdCount++
        const done = createdCount + skippedCount
        if (done % 20 === 0 || done === totalImages) {
          console.log(`  [media] ${done}/${totalImages} processed (created=${createdCount}, skipped=${skippedCount})`)
        }
      }),
    ),
  )

  const resolveMediaId = (index: number): number => {
    const safeIdx = ((index % uploadedMediaIds.length) + uploadedMediaIds.length) % uploadedMediaIds.length
    return uploadedMediaIds[safeIdx]
  }

  // 5. Ensure Arabic Technical Categories
  const categoriesByKey = {
    payload: await ensureCategory(payload, {
      title: 'شروحات Payload CMS',
      slug: 'payload-cms',
      description:
        'دروس هندسية وتطبيقية تشرح بنية Payload CMS v3 من المجموعات والحقول والصلاحيات إلى Lexical و Hooks وفهرسة البحث.',
      heroImage: resolveMediaId(0),
    }),
    nextjs: await ensureCategory(payload, {
      title: 'تطوير Next.js 16',
      slug: 'nextjs-react',
      description:
        'مقالات متقدمة حول Next.js 16 App Router و React 19 وإبطال الكاش ISR وتحسين الصور والمعاينة الحية و SEO.',
      heroImage: resolveMediaId(40),
    }),
    fixes: await ensureCategory(payload, {
      title: 'حلول مشاكل الإنتاج',
      slug: 'production-fixes',
      description:
        'توثيق عملي لأبرز المشكلات التقنية التي واجهناها وحللناها في تطبيقاتنا على Cloudflare D1 و R2 و OpenNext و Windows.',
      heroImage: resolveMediaId(120),
    }),
    webapp: await ensureCategory(payload, {
      title: 'بنية المنصة والويب آب',
      slug: 'webapp-architecture',
      description:
        'شرح متكامل لمعمارية payload-reusablekit والموديولات السبعة والبث التكيفي HLS والتحرير العربي والمزامنة kit:sync.',
      heroImage: resolveMediaId(160),
    }),
    reports: await ensureCategory(payload, {
      title: 'دراسات وتقارير',
      slug: 'reports',
      description:
        'دراسات بحثية وتقارير تحليلية معمّقة حول البنية السحابية وأداء المنصات الرقمية وتجربة النشر العربي.',
      heroImage: resolveMediaId(80),
    }),
  }

  // 6. Create/Verify Rich Arabic Posts (24 technical + 40 studies & reports)
  const postBySlug = new Map<string, Post>()
  let postsCreated = 0
  let postsSkipped = 0

  for (const postSpec of ALL_ARABIC_POSTS) {
    const existing = await payload.find({
      collection: 'posts',
      where: { slug: { equals: postSpec.slug } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs[0]) {
      postBySlug.set(postSpec.slug, existing.docs[0])
      postsSkipped++
      continue
    }

    const heroMediaId = resolveMediaId(postSpec.heroImageIndex)
    const categoryDoc = categoriesByKey[postSpec.categoryKey]
    const publishedAt = new Date(Date.now() - postSpec.daysAgo * 24 * 3600_000).toISOString()

    const created = await withRetry(
      () =>
        payload.create({
          collection: 'posts',
          data: {
            title: postSpec.title,
            slug: postSpec.slug,
            heroImage: heroMediaId,
            categories: [categoryDoc.id],
            authors: [adminUser.id],
            publishedAt,
            _status: 'published',
            content: buildLexicalContent(postSpec.sections, resolveMediaId) as unknown as Post['content'],
            meta: {
              title: postSpec.metaTitle,
              description: postSpec.metaDescription,
              image: heroMediaId,
            },
          },
          context: disableRevalidate,
          overrideAccess: true,
        }),
      `Create post ${postSpec.slug}`,
    )

    postBySlug.set(postSpec.slug, created)
    postsCreated++
    console.log(`  [created] post (${postsCreated}/${ALL_ARABIC_POSTS.length}): ${postSpec.slug}`)
  }

  // 7. Wire relatedPosts links
  let relatedUpdated = 0
  for (const postSpec of ALL_ARABIC_POSTS) {
    if (!postSpec.relatedSlugs?.length) continue
    const doc = postBySlug.get(postSpec.slug)
    if (!doc) continue
    if (Array.isArray(doc.relatedPosts) && doc.relatedPosts.length > 0) continue

    const relatedIds = postSpec.relatedSlugs
      .map((s) => postBySlug.get(s)?.id)
      .filter((id): id is number => id != null && id !== doc.id)

    if (relatedIds.length === 0) continue

    await withRetry(
      () =>
        payload.update({
          collection: 'posts',
          id: doc.id,
          data: { relatedPosts: relatedIds },
          context: { ...disableRevalidate, skipPostPathNormalize: true },
          overrideAccess: true,
        }),
      `Link related posts for ${postSpec.slug}`,
    )
    relatedUpdated++
  }

  console.log('Bulk seed completed successfully!')
  console.log({
    mediaCreated: createdCount,
    mediaSkipped: skippedCount,
    postsCreated,
    postsSkipped,
    relatedUpdated,
  })
  process.exit(0)
}

main().catch((err) => {
  console.error('Bulk seed failed:', err)
  process.exit(1)
})
