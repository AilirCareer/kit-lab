import 'dotenv/config'
import { getPayload } from 'payload'
import sharp from 'sharp'
import configPromise from '../src/payload.config'

const disableRevalidate = { disableRevalidate: true }

function makeRichText(paragraphs: string[]) {
  return {
    root: {
      type: 'root',
      direction: 'rtl' as const,
      format: '' as const,
      indent: 0,
      version: 1,
      children: paragraphs.map((text, idx) =>
        idx === 0
          ? {
              type: 'heading',
              tag: 'h2',
              version: 1,
              direction: 'rtl' as const,
              format: '',
              indent: 0,
              children: [{ type: 'text', text, version: 1 }],
            }
          : {
              type: 'paragraph',
              version: 1,
              direction: 'rtl' as const,
              format: '',
              indent: 0,
              children: [{ type: 'text', text, version: 1 }],
            },
      ),
    },
  }
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

async function createWebpImageBuffer(options: {
  width: number
  height: number
  bgStart: string
  bgEnd: string
  accent: string
  badge: string
  title: string
}): Promise<Buffer> {
  const { width, height, bgStart, bgEnd, accent, badge, title } = options
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}" />
        <stop offset="100%" stop-color="${bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)" />
    <circle cx="${Math.round(width * 0.82)}" cy="${Math.round(height * 0.22)}" r="${Math.round(Math.min(width, height) * 0.22)}" fill="${accent}" opacity="0.18" />
    <circle cx="${Math.round(width * 0.16)}" cy="${Math.round(height * 0.78)}" r="${Math.round(Math.min(width, height) * 0.28)}" fill="${accent}" opacity="0.12" />
    <rect x="${Math.round(width * 0.08)}" y="${Math.round(height * 0.12)}" width="${Math.round(width * 0.84)}" height="${Math.round(height * 0.76)}" rx="28" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" stroke-width="2" />
    <text x="50%" y="43%" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.028)}" font-weight="bold" fill="${accent}">${escapeXml(badge)}</text>
    <text x="50%" y="55%" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.042)}" font-weight="bold" fill="#ffffff">${escapeXml(title)}</text>
    <text x="50%" y="66%" text-anchor="middle" font-family="Arial, sans-serif" font-size="${Math.round(width * 0.02)}" fill="rgba(255,255,255,0.72)">Kit Lab — Payload CMS + Cloudflare D1 &amp; R2</text>
  </svg>`

  return sharp(Buffer.from(svg)).webp({ quality: 90 }).toBuffer()
}

function createSamplePdfBuffer(): Buffer {
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    '4 0 obj\n<< /Length 138 >>\nstream\nBT\n/F1 22 Tf\n72 700 Td\n(Kit Lab Reference Guide) Tj\n0 -36 Td\n/F1 13 Tf\n(Payload Reusable Kit - Cloudflare D1 & R2 Staging Lab) Tj\nET\nendstream\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'))
    pdf += obj
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  return Buffer.from(pdf, 'utf8')
}

function createSampleWavBuffer(durationSec = 2.5): Buffer {
  const sampleRate = 22050
  const numChannels = 1
  const bitsPerSample = 16
  const numSamples = Math.floor(sampleRate * durationSec)
  const dataSize = numSamples * numChannels * (bitsPerSample / 8)
  const buffer = Buffer.alloc(44 + dataSize)

  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataSize, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(numChannels, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28)
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32)
  buffer.writeUInt16LE(bitsPerSample, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataSize, 40)

  const freqs = [261.63, 329.63, 392.0]
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    const env = Math.min(1, t * 8) * Math.min(1, (durationSec - t) * 4)
    const sample =
      freqs.reduce((sum, f) => sum + Math.sin(2 * Math.PI * f * t), 0) / freqs.length
    const int16 = Math.max(-32767, Math.min(32767, Math.round(sample * env * 12000)))
    buffer.writeInt16LE(int16, 44 + i * 2)
  }

  return buffer
}

async function findOrCreateMedia(
  payload: any,
  filename: string,
  mimetype: string,
  data: Buffer,
  alt: string,
) {
  const existing = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) {
    console.log(`  [skip] media exists: ${filename}`)
    return existing.docs[0]
  }

  const doc = await payload.create({
    collection: 'media',
    data: { alt },
    file: {
      data,
      mimetype,
      name: filename,
      size: data.byteLength,
    },
    context: disableRevalidate,
    overrideAccess: true,
  })
  console.log(`  [created] media: ${filename} (id=${doc.id})`)
  return doc
}

async function findOrCreateCategory(payload: any, title: string, slug: string, parent?: number) {
  const existing = await payload.find({
    collection: 'categories',
    where: {
      or: [{ slug: { equals: slug } }, { title: { equals: title } }],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (existing.docs[0]) return existing.docs[0]

  return payload.create({
    collection: 'categories',
    data: {
      title,
      slug,
      ...(parent ? { parent } : {}),
    },
    context: disableRevalidate,
    overrideAccess: true,
  })
}

async function seed() {
  console.log('Starting Kit Lab seed...')
  const payload = await getPayload({ config: configPromise })

  // 1. Users
  let adminUser = (
    await payload.find({
      collection: 'users',
      where: { email: { equals: 'admin@kit-lab.dev' } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]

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
    console.log(`  [created] admin user: admin@kit-lab.dev (id=${adminUser.id})`)
  } else {
    console.log(`  [skip] admin user exists (id=${adminUser.id})`)
  }

  // 2. Media Fixtures
  const [hero1Buf, hero2Buf, gallery1Buf, gallery2Buf, bookCoverBuf, audioCoverBuf] =
    await Promise.all([
      createWebpImageBuffer({
        width: 1600,
        height: 900,
        bgStart: '#0f172a',
        bgEnd: '#1e3a8a',
        accent: '#38bdf8',
        badge: 'KIT LAB SHOWCASE',
        title: 'Cloudflare Edge CMS Lab',
      }),
      createWebpImageBuffer({
        width: 1600,
        height: 900,
        bgStart: '#064e3b',
        bgEnd: '#0f766e',
        accent: '#34d399',
        badge: 'PERFORMANCE & R2',
        title: 'D1 SQLite + R2 Media Pipeline',
      }),
      createWebpImageBuffer({
        width: 1200,
        height: 800,
        bgStart: '#312e81',
        bgEnd: '#4c1d95',
        accent: '#c084fc',
        badge: 'GALLERY 01',
        title: 'Visual Coverage Frame 1',
      }),
      createWebpImageBuffer({
        width: 1200,
        height: 800,
        bgStart: '#7c2d12',
        bgEnd: '#9a3412',
        accent: '#fb923c',
        badge: 'GALLERY 02',
        title: 'Visual Coverage Frame 2',
      }),
      createWebpImageBuffer({
        width: 600,
        height: 900,
        bgStart: '#18181b',
        bgEnd: '#27272a',
        accent: '#facc15',
        badge: 'LAB EDITION',
        title: 'Kit Architecture Guide',
      }),
      createWebpImageBuffer({
        width: 800,
        height: 800,
        bgStart: '#1e293b',
        bgEnd: '#0f172a',
        accent: '#22d3ee',
        badge: 'AUDIO STREAM',
        title: 'Kit Lab Audio Sample',
      }),
    ])

  const hero1Media = await findOrCreateMedia(
    payload,
    'lab-hero-1.webp',
    'image/webp',
    hero1Buf,
    'بانر مختبر التطوير الرئيسي',
  )
  const hero2Media = await findOrCreateMedia(
    payload,
    'lab-hero-2.webp',
    'image/webp',
    hero2Buf,
    'بانر اختبارات الأداء السحابي',
  )
  const gallery1Media = await findOrCreateMedia(
    payload,
    'lab-gallery-1.webp',
    'image/webp',
    gallery1Buf,
    'صورة تغطية مصورة ١',
  )
  const gallery2Media = await findOrCreateMedia(
    payload,
    'lab-gallery-2.webp',
    'image/webp',
    gallery2Buf,
    'صورة تغطية مصورة ٢',
  )
  const bookCoverMedia = await findOrCreateMedia(
    payload,
    'lab-book-cover.webp',
    'image/webp',
    bookCoverBuf,
    'غلاف دليل المختبر',
  )
  const audioCoverMedia = await findOrCreateMedia(
    payload,
    'lab-audio-cover.webp',
    'image/webp',
    audioCoverBuf,
    'غلاف التسجيل الصوتي التجريبي',
  )
  const bookPdfMedia = await findOrCreateMedia(
    payload,
    'kit-lab-guide.pdf',
    'application/pdf',
    createSamplePdfBuffer(),
    'ملف دليل مختبر القالب PDF',
  )
  const audioWavMedia = await findOrCreateMedia(
    payload,
    'kit-lab-sample.wav',
    'audio/wav',
    createSampleWavBuffer(),
    'مقطع صوتي تجريبي لاختبار المشغل',
  )

  // 3. Categories
  const catNews = await findOrCreateCategory(payload, 'أخبار المختبر', 'lab-news')
  const catUpdates = await findOrCreateCategory(
    payload,
    'تحديثات المنصة',
    'platform-updates',
    catNews.id,
  )
  const catReports = await findOrCreateCategory(payload, 'دراسات وتقارير', 'reports')
  const catPerf = await findOrCreateCategory(
    payload,
    'أداء السحابة',
    'cloud-performance',
    catReports.id,
  )

  // 4. Library Categories
  let libCat = (
    await payload.find({
      collection: 'libraryCategories',
      where: { title: { equals: 'أدلة تقنية' } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!libCat) {
    libCat = await payload.create({
      collection: 'libraryCategories',
      data: { title: 'أدلة تقنية' },
      context: disableRevalidate,
      overrideAccess: true,
    })
  }

  // 5. Content Bundle
  let showcaseBundle = (
    await payload.find({
      collection: 'content-bundles',
      where: { title: { equals: 'ملف إطلاق مختبر التطوير' } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!showcaseBundle) {
    showcaseBundle = await payload.create({
      collection: 'content-bundles',
      data: {
        title: 'ملف إطلاق مختبر التطوير',
        description: 'حزمة شاملة تربط المقالات والمرئيات والصوتيات والصور والكتب لاختبار الترابط في المنصة.',
        eventDate: new Date().toISOString(),
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
  }

  // 6. Posts
  const samplePosts = [
    {
      slug: 'welcome-to-kit-lab',
      title: 'افتتاح مختبر التطوير السحابي على Cloudflare Workers و D1',
      heroImage: hero1Media.id,
      categories: [catNews.id, catUpdates.id],
      paragraphs: [
        'بيئة اختبار متكاملة قبل اعتماد التغييرات في القالب الأساسي',
        'يمثل مشروع Kit Lab مساحة عمل مستقلة تتيح تجربة جميع موديولات Payload CMS v3 مع Next.js 16 على بيئة Cloudflare Workers الحقيقية.',
        'يمكن من خلال هذا المختبر التحقق من أداء استعلامات D1، وسرعة تحميل الصور من R2، وتوافق اللغتين العربية والإنجليزية في واجهة المستخدم ولوحة التحكم.',
      ],
    },
    {
      slug: 'r2-media-pipeline-benchmark',
      title: 'تجربة مسار الوسائط والرفع المباشر عبر Cloudflare R2',
      heroImage: hero2Media.id,
      categories: [catReports.id, catPerf.id],
      paragraphs: [
        'تخزين الوسائط وتوزيعها عالمياً بأقل زمن استجابة',
        'يرتبط المختبر بمساحة تخزين R2 معزولة مع تفعيل سياسات CORS ورابط CDN عام لاختبار الصور، الملفات الصوتية، والكتب الإلكترونية.',
        'تساعد هذه التجارب على اكتشاف أي اختناقات في الأحجام أو الترويسات قبل ترقية الميزات إلى payload-reusablekit.',
      ],
    },
    {
      slug: 'arabic-rtl-editorial-experience',
      title: 'اختبار تجربة التحرير العربية والتاريخ الهجري والبحث الصرفي',
      heroImage: gallery1Media.id,
      categories: [catNews.id],
      paragraphs: [
        'دعم أصيل لاتجاه RTL ومزايا النشر العربي',
        'تم تفعيل موديول التحرير العربي والبحث الصرفي في هذا المختبر لمحاكاة مواقع المحتوى الإخبارية والثقافية ذات الطابع العربي.',
      ],
    },
    {
      slug: 'modular-architecture-and-kit-sync',
      title: 'آلية المزامنة بين المختبر والمستودع الأم عبر kit:sync',
      heroImage: gallery2Media.id,
      categories: [catUpdates.id],
      paragraphs: [
        'تطوير آمن للميزات الجديدة ثم تعميمها',
        'عند نضوج أي ميزة داخل المختبر يتم استخراجها إلى src/core أو src/modules في القالب الرئيسي، ثم إطلاق نسخة جديدة ومزامنتها.',
      ],
    },
  ]

  const createdPosts: any[] = []
  for (const item of samplePosts) {
    const existing = await payload.find({
      collection: 'posts',
      where: {
        or: [{ slug: { equals: item.slug } }, { title: { equals: item.title } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      createdPosts.push(existing.docs[0])
      continue
    }
    const post = await payload.create({
      collection: 'posts',
      data: {
        title: item.title,
        slug: item.slug,
        heroImage: item.heroImage,
        categories: item.categories,
        authors: [adminUser.id],
        contentBundle: showcaseBundle.id,
        publishedAt: new Date().toISOString(),
        _status: 'published',
        content: makeRichText(item.paragraphs),
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    createdPosts.push(post)
    console.log(`  [created] post: ${item.slug}`)
  }

  // 7. Video Series + Videos
  let series = (
    await payload.find({
      collection: 'video-series',
      where: {
        or: [
          { slug: { equals: 'lab-video-experiments' } },
          { title: { equals: 'سلسلة تجارب المختبر المرئية' } },
        ],
      },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!series) {
    series = await payload.create({
      collection: 'video-series',
      data: {
        title: 'سلسلة تجارب المختبر المرئية',
        slug: 'lab-video-experiments',
        description: 'مقاطع مرئية لاختبار مشغل Vidstack وبث HLS على الواجهة.',
        coverImage: hero1Media.id,
        featured: true,
        _status: 'published',
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
  }

  const existingVideo = await payload.find({
    collection: 'videos',
    where: {
      or: [
        { slug: { equals: 'lab-hls-demo-stream' } },
        { title: { equals: 'عرض تجريبي لبث الفيديو HLS في المختبر' } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (!existingVideo.docs[0]) {
    await payload.create({
      collection: 'videos',
      data: {
        title: 'عرض تجريبي لبث الفيديو HLS في المختبر',
        slug: 'lab-hls-demo-stream',
        videoSourceType: 'hls',
        hlsStream: {
          masterUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
          maxQuality: '720p',
        },
        thumbnail: hero1Media.id,
        excerpt: 'اختبار تشغيل البث المتكيف HLS وتبديل الجودات في موديول المرئيات.',
        duration: 634,
        series: series.id,
        contentBundle: showcaseBundle.id,
        relatedPosts: createdPosts[0] ? [createdPosts[0].id] : [],
        publishedAt: new Date().toISOString(),
        _status: 'published',
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [created] video: lab-hls-demo-stream')
  }

  // 8. Audio
  const existingAudio = await payload.find({
    collection: 'audio',
    where: {
      or: [
        { slug: { equals: 'lab-audio-player-test' } },
        { title: { equals: 'نغمة اختبارية لمشغل الصوتيات السحابي' } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (!existingAudio.docs[0]) {
    await payload.create({
      collection: 'audio',
      data: {
        title: 'نغمة اختبارية لمشغل الصوتيات السحابي',
        slug: 'lab-audio-player-test',
        audioFile: audioWavMedia.id,
        coverImage: audioCoverMedia.id,
        excerpt: 'تسجيل صوتي تجريبي مرفوع على R2 لاختبار المشغل والفصول الزمنية.',
        duration: 3,
        chapters: [
          { timestamp: '00:00', title: 'مقدمة المقطع التجريبي' },
          { timestamp: '00:01', title: 'اختبار التردد التوافقي' },
        ],
        transcript: 'هذا نص تجريبي مرفق للتسجيل الصوتي من أجل اختبار البحث النصي في المكتبة الصوتية.',
        contentBundle: showcaseBundle.id,
        relatedPosts: createdPosts[0] ? [createdPosts[0].id] : [],
        publishedAt: new Date().toISOString(),
        _status: 'published',
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [created] audio: lab-audio-player-test')
  }

  // 9. Galleries
  const existingGallery = await payload.find({
    collection: 'galleries',
    where: {
      or: [
        { slug: { equals: 'lab-visual-coverage' } },
        { title: { equals: 'تغطية مصورة: جولة داخل مختبر التطوير' } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (!existingGallery.docs[0]) {
    await payload.create({
      collection: 'galleries',
      data: {
        title: 'تغطية مصورة: جولة داخل مختبر التطوير',
        slug: 'lab-visual-coverage',
        coverImage: gallery1Media.id,
        excerpt: 'معرض صور تجريبي لاختبار عارض الصور الكامل وتعدد الصور.',
        photos: [
          {
            image: gallery1Media.id,
            caption: 'اللقطة الأولى — واجهة التغطية المصورة',
            photographer: 'فريق المختبر',
          },
          {
            image: gallery2Media.id,
            caption: 'اللقطة الثانية — اختبار التباين والألوان',
            photographer: 'فريق المختبر',
          },
          {
            image: hero1Media.id,
            caption: 'اللقطة الثالثة — عرض عريض 16:9',
            photographer: 'فريق المختبر',
          },
        ],
        contentBundle: showcaseBundle.id,
        relatedPosts: createdPosts[2] ? [createdPosts[2].id] : [],
        publishedAt: new Date().toISOString(),
        _status: 'published',
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [created] gallery: lab-visual-coverage')
  }

  // 10. Books
  const existingBook = await payload.find({
    collection: 'books',
    where: {
      or: [
        { slug: { equals: 'kit-lab-architecture-guide' } },
        { title: { equals: 'الدليل الهندسي لمختبر Payload Reusable Kit' } },
      ],
    },
    limit: 1,
    overrideAccess: true,
  })
  if (!existingBook.docs[0]) {
    await payload.create({
      collection: 'books',
      data: {
        title: 'الدليل الهندسي لمختبر Payload Reusable Kit',
        slug: 'kit-lab-architecture-guide',
        description: 'إصدار تجريبي بصيغة PDF لاختبار قارئ الكتب والتحميل المباشر من Cloudflare R2.',
        coverImage: bookCoverMedia.id,
        bookFile: bookPdfMedia.id,
        libraryCategories: [libCat.id],
        contentBundle: showcaseBundle.id,
      },
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [created] book: kit-lab-architecture-guide')
  }

  // 11. Micro-posts (Tweets)
  const existingTweets = await payload.count({
    collection: 'tweets' as any,
    overrideAccess: true,
  })
  if (existingTweets.totalDocs === 0) {
    const tweetTexts = [
      'تم تشغيل بيئة مختبر التطوير Kit Lab على Cloudflare Workers وقاعدة بيانات D1 وتخزين R2 بنجاح.',
      'تجربة نشر التدوينات القصيرة (Micro-posts) مع الترتيب التنازلي والبحث الفوري.',
      'كل ميزة تنجح هنا في المختبر سيتم تعميمها وإضافتها إلى payload-reusablekit.',
    ]
    for (let i = 0; i < tweetTexts.length; i++) {
      await payload.create({
        collection: 'tweets' as any,
        data: {
          title: `تحديث مختبر #${i + 1}`,
          text: tweetTexts[i],
          publishedAt: new Date(Date.now() - i * 3600_000).toISOString(),
          _status: 'published',
        },
        context: disableRevalidate,
        overrideAccess: true,
      })
    }
    console.log('  [created] 3 micro-posts')
  }

  // 12. Home Page
  const existingHome = (
    await payload.find({
      collection: 'pages',
      where: { slug: { equals: 'home' } },
      limit: 1,
      overrideAccess: true,
    })
  ).docs[0]

  const homeData = {
    title: 'الرئيسية',
    slug: 'home',
    _status: 'published' as const,
    hero: {
      type: 'none' as const,
    },
    layout: [
      {
        blockType: 'tickerBlock' as const,
        badgeText: 'مختبر التطوير',
        autoFetchLatest: true,
        showAudioBrief: true,
      },
      {
        blockType: 'heroSlider' as const,
        style: 'heroOverlay' as const,
        showCategories: true,
        populateBy: 'collection' as const,
        limit: 4,
      },
      {
        blockType: 'featuredGrid' as const,
        style: 'portalSpeeches' as const,
        title: 'موضوعات المختبر المختارة',
        subtitle: 'معاينة حية لبلوكات البوابة مع الوسائط والتصنيفات',
        populateBy: 'collection' as const,
        limit: 5,
      },
      {
        blockType: 'postsBlock' as const,
        style: 'modernGrid' as const,
        columns: '3' as const,
        showHeader: true,
        eyebrow: 'تحديثات حية',
        title: 'أحدث مقالات وتجارب المختبر',
        subtitle: 'محتوى تجريبي لاختبار الأداء والبطاقات والصور',
        populateBy: 'all' as const,
        limit: 6,
      },
      {
        blockType: 'statsBlock' as const,
        title: 'المختبر بالأرقام',
        subtitle: 'مؤشرات تجريبية لاختبار بلوك الإحصائيات',
        stats: [
          { number: '7', suffix: '', label: 'موديولات مفعلة', description: 'جميع حزم القالب نشطة' },
          { number: '100', suffix: '%', label: 'جاهزية Edge', description: 'يعمل على Cloudflare Workers' },
          { number: 'D1', suffix: '', label: 'قاعدة البيانات', description: 'SQLite على الحافة' },
          { number: 'R2', suffix: '', label: 'تخزين الوسائط', description: 'توزيع عالمي بدون رسوم Egress' },
        ],
      },
    ],
  }

  if (existingHome) {
    await payload.update({
      collection: 'pages',
      id: existingHome.id,
      data: homeData,
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [updated] home page')
  } else {
    await payload.create({
      collection: 'pages',
      data: homeData,
      context: disableRevalidate,
      overrideAccess: true,
    })
    console.log('  [created] home page')
  }

  // 13. Header & Footer Globals
  await payload.updateGlobal({
    slug: 'header',
    data: {
      logo: audioCoverMedia.id,
      logoTitle: 'Kit Lab',
      logoSubtitle: 'مختبر تطوير وتجربة Reusable Kit',
      showDate: true,
      showTopBar: true,
      showSearch: true,
      showThemeToggle: true,
      showHomeTab: true,
      homeLabel: 'الرئيسية',
      stickyNav: true,
      navItems: [
        { type: 'category', category: catNews.id, subcategoriesMode: 'auto' },
        { type: 'category', category: catReports.id, subcategoriesMode: 'auto' },
        { type: 'custom', label: 'المرئيات', customUrl: '/videos' },
        { type: 'custom', label: 'الصوتيات', customUrl: '/audio' },
        { type: 'custom', label: 'التغطيات', customUrl: '/galleries' },
        { type: 'custom', label: 'المكتبة', customUrl: '/books' },
        { type: 'custom', label: 'التدوينات', customUrl: '/tweets' },
      ],
    },
    context: disableRevalidate,
    overrideAccess: true,
  })

  await payload.updateGlobal({
    slug: 'footer',
    data: {
      navItems: [
        { link: { type: 'custom', label: 'المقالات', url: '/posts' } },
        { link: { type: 'custom', label: 'المرئيات', url: '/videos' } },
        { link: { type: 'custom', label: 'الصوتيات', url: '/audio' } },
        { link: { type: 'custom', label: 'الكتب', url: '/books' } },
        { link: { type: 'custom', label: 'البحث', url: '/search' } },
        { link: { type: 'custom', label: 'لوحة التحكم', url: '/admin' } },
      ],
    },
    context: disableRevalidate,
    overrideAccess: true,
  })
  console.log('  [updated] header & footer globals')
  console.log('Kit Lab seed completed successfully!')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
