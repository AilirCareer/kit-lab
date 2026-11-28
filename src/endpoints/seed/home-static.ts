import type { RequiredDataFromCollectionSlug } from 'payload'
import { siteConfig } from '@/config/site.config'

export const homeStatic: RequiredDataFromCollectionSlug<'pages'> = {
  slug: 'home',
  _status: 'published',
  hero: {
    type: 'lowImpact',
    richText: {
      root: {
        type: 'root',
        children: [
          {
            type: 'heading',
            tag: 'h1',
            version: 1,
            children: [
              {
                type: 'text',
                text: siteConfig.identity.name,
                version: 1,
              },
            ],
          },
          {
            type: 'paragraph',
            version: 1,
            children: [
              {
                type: 'text',
                text: siteConfig.identity.defaultDescription,
                version: 1,
              },
            ],
          },
        ],
        direction: siteConfig.locale.direction,
        format: '',
        indent: 0,
        version: 1,
      },
    },
  },
  meta: {
    title: siteConfig.identity.name,
    description: siteConfig.identity.defaultDescription,
  },
  title: 'Home',
  layout: [
    {
      blockName: 'Latest Posts',
      blockType: 'archive',
      populateBy: 'collection',
      relationTo: 'posts',
      limit: 6,
    },
  ],
}
