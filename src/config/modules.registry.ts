import type { Block, CollectionConfig, Endpoint } from 'payload'
import { siteConfig } from '@/config/site.config'
import type { StarterModule } from '@/modules/types'
import { videosModule } from '@/modules/videos'
import { audioModule } from '@/modules/audio'
import { galleriesModule } from '@/modules/galleries'
import { booksModule } from '@/modules/books'
import { contentBundlesModule } from '@/modules/content-bundles'
import { microPostsModule } from '@/modules/micro-posts'
import { arabicEditorialModule } from '@/modules/arabic-editorial'

const ALL_MODULES: StarterModule[] = [
  videosModule,
  audioModule,
  galleriesModule,
  booksModule,
  contentBundlesModule,
  microPostsModule,
  arabicEditorialModule,
]

export function getActiveModules(): StarterModule[] {
  return ALL_MODULES.filter((mod) => Boolean(siteConfig.features.modules[mod.key]))
}

export function getActiveModuleCollections(): CollectionConfig[] {
  return getActiveModules().flatMap((mod) => mod.collections)
}

export function getActiveModuleEndpoints(): Endpoint[] {
  return getActiveModules().flatMap((mod) => mod.endpoints ?? [])
}

export function getActiveModuleLayoutBlocks(): Block[] {
  return getActiveModules().flatMap((mod) => mod.blocks ?? [])
}
