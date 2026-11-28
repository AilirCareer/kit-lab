import type { Book, Media, Post } from '@/payload-types'
import type { NormalizedVideo } from '@/modules/videos/blocks/VideoSection/shared/types'
import type { NormalizedGalleryItem } from '@/modules/galleries/blocks/GalleryBlock/shared/types'

export function createMockMedia(id: number, url: string, alt: string): Media {
  return {
    id,
    alt,
    url,
    filename: `mock-${id}.webp`,
    mimeType: 'image/webp',
    filesize: 120000,
    width: 1200,
    height: 800,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export const mockImages = {
  hero1: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1600&q=80',
  hero2: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1600&q=80',
  hero3: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
  news1: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=1000&q=80',
  news2: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1000&q=80',
  news3: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=1000&q=80',
  book1: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  book2: 'https://images.unsplash.com/photo-1532012164546-f432f2e37272?auto=format&fit=crop&w=800&q=80',
  gallery1: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1000&q=80',
  gallery2: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80',
}

function createLexicalContent(text: string) {
  return {
    root: {
      type: 'root',
      children: [
        {
          type: 'paragraph',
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
          direction: 'ltr' as const,
          format: '' as const,
          indent: 0,
          version: 1,
        },
      ],
      direction: 'ltr' as const,
      format: '' as const,
      indent: 0,
      version: 1,
    },
  }
}

export const mockFallbackPosts: Post[] = [
  {
    id: 9901,
    title: 'Getting Started with Modular Content Architecture',
    slug: 'modular-content-architecture',
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    _status: 'published',
    content: createLexicalContent(
      'An overview of how to organize reusable CMS collections, decoupled blocks, and branded frontend components.',
    ),
    meta: {
      title: 'Getting Started with Modular Content Architecture',
      description: 'How to organize reusable CMS collections and independent Next.js frontends.',
      image: createMockMedia(901, mockImages.hero1, 'Editorial cover'),
    },
    heroImage: createMockMedia(901, mockImages.hero1, 'Editorial cover'),
    categories: [
      {
        id: 101,
        title: 'Engineering',
        slug: 'engineering',
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
    ],
    populatedAuthors: [{ id: '501', name: 'Editorial Team' }],
  },
  {
    id: 9902,
    title: 'Deploying Edge-Ready Media Pipelines with D1 and R2',
    slug: 'edge-ready-media-pipelines',
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    _status: 'published',
    content: createLexicalContent(
      'Best practices for pairing Cloudflare D1 SQLite storage with R2 object storage and signed upload URLs.',
    ),
    meta: {
      title: 'Deploying Edge-Ready Media Pipelines with D1 and R2',
      description: 'Pairing Cloudflare D1 SQLite storage with R2 object storage.',
      image: createMockMedia(902, mockImages.news1, 'Media infrastructure'),
    },
    heroImage: createMockMedia(902, mockImages.news1, 'Media infrastructure'),
    categories: [
      {
        id: 102,
        title: 'Infrastructure',
        slug: 'infrastructure',
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
    ],
    populatedAuthors: [{ id: '502', name: 'Platform Team' }],
  },
]

export const mockFallbackBooks: Book[] = [
  {
    id: 8801,
    title: 'Modern Editorial Systems Handbook',
    slug: 'modern-editorial-systems-handbook',
    description: 'A practical reference covering content modeling, structured search, and publishing workflows.',
    coverImage: createMockMedia(801, mockImages.book1, 'Book cover 1'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 8802,
    title: 'Building Edge-Native Web Platforms',
    slug: 'building-edge-native-web-platforms',
    description: 'Architectural patterns for resilient multi-tenant and single-tenant Next.js applications.',
    coverImage: createMockMedia(802, mockImages.book2, 'Book cover 2'),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

export const mockFallbackVideos: NormalizedVideo[] = [
  {
    id: 'vid-01',
    title: 'Platform Architecture Walkthrough',
    description: 'Overview of the modular Payload CMS and Next.js App Router foundation.',
    sourceType: 'youtube',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnailUrl: mockImages.hero1,
    duration: '12:30',
    categoryBadge: 'Overview',
    isFeatured: true,
  },
  {
    id: 'vid-02',
    title: 'Customizing Brand Tokens and Layouts',
    description: 'Step-by-step guide to adapting typography, color palettes, and block layouts.',
    sourceType: 'youtube',
    youtubeId: 'L_LUpnjgPso',
    thumbnailUrl: mockImages.news2,
    duration: '18:45',
    categoryBadge: 'Theming',
    isFeatured: false,
  },
]

export const mockFallbackGallery: NormalizedGalleryItem[] = [
  {
    id: 'gal-01',
    title: 'Studio Exhibition Preview',
    image: createMockMedia(601, mockImages.gallery1, 'Gallery image 1'),
    caption: 'Sample gallery item demonstrating responsive lightbox support.',
    href: '/posts',
  },
  {
    id: 'gal-02',
    title: 'Architectural Detail Study',
    image: createMockMedia(602, mockImages.gallery2, 'Gallery image 2'),
    caption: 'High-resolution photography delivered via configured media storage.',
    href: '/posts',
  },
]
