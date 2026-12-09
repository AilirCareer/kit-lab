import type { StarterModule } from '@/modules/types'
import { videosModule } from '@/modules/videos'
import { audioModule } from '@/modules/audio'
import { galleriesModule } from '@/modules/galleries'
import { booksModule } from '@/modules/books'
import { contentBundlesModule } from '@/modules/content-bundles'
import { microPostsModule } from '@/modules/micro-posts'
import { arabicEditorialModule } from '@/modules/arabic-editorial'

export const ACTIVE_MODULE_CANDIDATES: StarterModule[] = [
  videosModule,
  audioModule,
  galleriesModule,
  booksModule,
  contentBundlesModule,
  microPostsModule,
  arabicEditorialModule,
]
