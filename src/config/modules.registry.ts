import type { Block, CollectionConfig, Endpoint } from 'payload'
import { ACTIVE_MODULE_CANDIDATES } from '@/config/modules.active'
import { siteConfig } from '@/config/site.config'
import type { StarterModule } from '@/modules/types'

export function getActiveModules(): StarterModule[] {
  return ACTIVE_MODULE_CANDIDATES.filter((mod) => Boolean(siteConfig.features.modules[mod.key]))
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
