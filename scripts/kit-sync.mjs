#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const CONFIG_PATH = path.join(ROOT, '.kit-sync.json')

const MODULE_MAP = {
  videos: {
    dir: 'src/modules/videos',
    importName: 'videosModule',
    importPath: '@/modules/videos',
  },
  audio: {
    dir: 'src/modules/audio',
    importName: 'audioModule',
    importPath: '@/modules/audio',
  },
  galleries: {
    dir: 'src/modules/galleries',
    importName: 'galleriesModule',
    importPath: '@/modules/galleries',
  },
  books: {
    dir: 'src/modules/books',
    importName: 'booksModule',
    importPath: '@/modules/books',
  },
  contentBundles: {
    dir: 'src/modules/content-bundles',
    importName: 'contentBundlesModule',
    importPath: '@/modules/content-bundles',
  },
  microPosts: {
    dir: 'src/modules/micro-posts',
    importName: 'microPostsModule',
    importPath: '@/modules/micro-posts',
  },
  arabicEditorial: {
    dir: 'src/modules/arabic-editorial',
    importName: 'arabicEditorialModule',
    importPath: '@/modules/arabic-editorial',
  },
}

const CORE_LOCKED_PACKAGES = new Set([
  'payload',
  'next',
  'eslint-config-next',
  '@opennextjs/cloudflare',
  'react',
  'react-dom',
  '@types/react',
  '@types/react-dom',
  '@aws-sdk/client-s3',
  '@aws-sdk/s3-request-presigner',
  'sharp',
  'wrangler',
  'js-base64',
  'promise-limit',
])

const VIDEO_MODULE_PACKAGES = ['@vidstack/react', 'hls.js']
const BOOK_MODULE_PACKAGES = [
  '@dnd-kit/core',
  '@dnd-kit/modifiers',
  '@dnd-kit/sortable',
  '@dnd-kit/utilities',
]

function parseCliArgs(argv) {
  const args = argv.slice(2)
  let subcommand = 'status'
  let requestedRef = ''
  let localDir = ''
  let inPlace = false

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--local') {
      localDir = args[++i] || ''
    } else if (arg.startsWith('--local=')) {
      localDir = arg.slice('--local='.length)
    } else if (arg === '--in-place') {
      inPlace = true
    } else if (subcommand === 'status' && ['status', 'diff', 'sync'].includes(arg)) {
      subcommand = arg
    } else if (!arg.startsWith('--') && !requestedRef) {
      if (['status', 'diff', 'sync'].includes(arg)) {
        subcommand = arg
      } else {
        requestedRef = arg
      }
    }
  }

  return { subcommand, requestedRef, localDir, inPlace }
}

function runGit(args, options = {}) {
  const { allowFail = false, stdio = 'pipe' } = options
  try {
    const output = execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio,
    })
    return { ok: true, output: (output || '').trim() }
  } catch (err) {
    if (allowFail) {
      return {
        ok: false,
        output: ((err.stdout || '') + '\n' + (err.stderr || '')).trim(),
      }
    }
    throw err
  }
}

function loadConfig() {
  if (!existsSync(CONFIG_PATH)) {
    console.error('Missing .kit-sync.json in repository root.')
    process.exit(1)
  }
  return JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
}

function isKitRepository(config) {
  const origin = runGit(['remote', 'get-url', 'origin'], { allowFail: true })
  return origin.ok && config.upstreamRepo && origin.output.includes(config.upstreamRepo)
}

function getLatestTag(remoteName = 'upstream') {
  const remoteTags = runGit(['ls-remote', '--tags', '--sort=-v:refname', remoteName, 'v*'], {
    allowFail: true,
  })
  if (remoteTags.ok && remoteTags.output) {
    const line = remoteTags.output
      .split(/\r?\n/)
      .find((entry) => entry && !entry.endsWith('^{}'))
    if (line) {
      const ref = line.split(/\s+/)[1] || ''
      return ref.replace('refs/tags/', '')
    }
  }
  const tags = runGit(['tag', '--sort=-v:refname'], { allowFail: true })
  if (tags.ok && tags.output) {
    const first = tags.output.split(/\r?\n/).find((t) => /^v\d+/.test(t.trim()))
    if (first) return first.trim()
  }
  return null
}

function resolveUpstreamSource(config, requestedRef, localDir) {
  if (localDir) {
    const absLocal = path.resolve(ROOT, localDir)
    if (!existsSync(absLocal)) {
      console.error(`Local kit directory not found: ${absLocal}`)
      process.exit(1)
    }
    const refToFetch = requestedRef || 'HEAD'
    console.log(`Fetching ${refToFetch} from local kit (${absLocal})...`)
    runGit(['fetch', absLocal, refToFetch])
    const sha = runGit(['rev-parse', 'FETCH_HEAD']).output
    const shortSha = runGit(['rev-parse', '--short', sha]).output
    return {
      targetRef: requestedRef || shortSha,
      targetCommit: sha,
      shortSha,
    }
  }

  let remoteName = 'upstream'
  const hasKitUpstream = runGit(['remote', 'get-url', 'kit-upstream'], { allowFail: true })
  const hasUpstream = runGit(['remote', 'get-url', 'upstream'], { allowFail: true })

  if (hasKitUpstream.ok) {
    remoteName = 'kit-upstream'
  } else if (!hasUpstream.ok) {
    if (!config.upstreamUrl) {
      console.error(`Remote 'upstream' is not configured and upstreamUrl is missing.`)
      process.exit(1)
    }
    console.log(`Adding remote 'upstream' -> ${config.upstreamUrl}`)
    runGit(['remote', 'add', 'upstream', config.upstreamUrl])
  }

  console.log(`Fetching ${remoteName} (${config.upstreamBranch || 'main'} + tags)...`)
  runGit(['fetch', remoteName, config.upstreamBranch || 'main', '--tags'])

  const branchRef = `${remoteName}/${config.upstreamBranch || 'main'}`
  const targetRef = requestedRef || getLatestTag(remoteName) || branchRef
  const shaRes = runGit(['rev-parse', targetRef], { allowFail: true })
  const targetCommit = shaRes.ok ? shaRes.output : runGit(['rev-parse', branchRef]).output
  const shortSha = runGit(['rev-parse', '--short', targetCommit]).output

  return { targetRef, targetCommit, shortSha }
}

function getUpstreamConfig(targetCommit, fallbackConfig) {
  const show = runGit(['show', `${targetCommit}:.kit-sync.json`], { allowFail: true })
  if (show.ok && show.output) {
    try {
      return JSON.parse(show.output)
    } catch {
      return fallbackConfig
    }
  }
  return fallbackConfig
}

function getSyncPaths(upstreamConfig, localConfig) {
  const enabledModules = Array.isArray(localConfig.enabledModules)
    ? localConfig.enabledModules
    : []
  const kitOwned = Array.isArray(upstreamConfig.kitOwnedPaths)
    ? upstreamConfig.kitOwnedPaths
    : Array.isArray(localConfig.kitOwnedPaths)
      ? localConfig.kitOwnedPaths
      : []

  const syncModules = localConfig.syncModules !== false
  const moduleDirs = syncModules
    ? enabledModules.map((key) => MODULE_MAP[key]?.dir).filter(Boolean)
    : []

  return {
    kitPaths: Array.from(new Set([...kitOwned, ...moduleDirs])),
    seedIfMissingPaths: Array.isArray(upstreamConfig.seedIfMissingPaths)
      ? upstreamConfig.seedIfMissingPaths
      : Array.isArray(localConfig.seedIfMissingPaths)
        ? localConfig.seedIfMissingPaths
        : [],
    enabledModules,
  }
}

function gitObjectType(commit, relPath) {
  const res = runGit(['cat-file', '-t', `${commit}:${relPath}`], { allowFail: true })
  return res.ok ? res.output : null
}

function generateModulesActiveFile(enabledModules) {
  const validKeys = enabledModules.filter((key) => Boolean(MODULE_MAP[key]))
  const imports = validKeys.map(
    (key) => `import { ${MODULE_MAP[key].importName} } from '${MODULE_MAP[key].importPath}'`,
  )
  const listItems = validKeys.map((key) => `  ${MODULE_MAP[key].importName},`)

  const lines = [
    "import type { StarterModule } from '@/modules/types'",
    ...imports,
    '',
    'export const ACTIVE_MODULE_CANDIDATES: StarterModule[] = [',
    ...listItems,
    ']',
    '',
  ]

  const outPath = path.join(ROOT, 'src/config/modules.active.ts')
  mkdirSync(path.dirname(outPath), { recursive: true })
  writeFileSync(outPath, lines.join('\n'), 'utf8')
  runGit(['add', 'src/config/modules.active.ts'])
}

function sortRecord(obj) {
  if (!obj || typeof obj !== 'object') return obj
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)))
}

function smartMergePackageJson(targetCommit, enabledModules) {
  const upstreamPkgRes = runGit(['show', `${targetCommit}:package.json`], { allowFail: true })
  const localPkgPath = path.join(ROOT, 'package.json')
  if (!upstreamPkgRes.ok || !existsSync(localPkgPath)) return

  const upstreamPkg = JSON.parse(upstreamPkgRes.output)
  const localPkg = JSON.parse(readFileSync(localPkgPath, 'utf8'))

  localPkg.dependencies = { ...(localPkg.dependencies || {}) }
  localPkg.devDependencies = { ...(localPkg.devDependencies || {}) }
  localPkg.scripts = { ...(localPkg.scripts || {}) }
  if (upstreamPkg.packageManager) {
    localPkg.packageManager = upstreamPkg.packageManager
  }

  // 1. Align all @payloadcms/* and core locked packages in dependencies & devDependencies
  const upstreamPayloadVer = upstreamPkg.dependencies?.payload
  for (const [pkg, ver] of Object.entries(upstreamPkg.dependencies || {})) {
    if (pkg.startsWith('@payloadcms/') || CORE_LOCKED_PACKAGES.has(pkg)) {
      localPkg.dependencies[pkg] = ver
    }
  }
  for (const [pkg, ver] of Object.entries(upstreamPkg.devDependencies || {})) {
    if (pkg.startsWith('@payloadcms/') || CORE_LOCKED_PACKAGES.has(pkg)) {
      localPkg.devDependencies[pkg] = ver
    }
  }
  if (upstreamPayloadVer) {
    for (const pkg of Object.keys(localPkg.dependencies)) {
      if (pkg.startsWith('@payloadcms/') && !upstreamPkg.dependencies?.[pkg]) {
        localPkg.dependencies[pkg] = upstreamPayloadVer
      }
    }
    for (const pkg of Object.keys(localPkg.devDependencies)) {
      if (pkg.startsWith('@payloadcms/') && !upstreamPkg.devDependencies?.[pkg]) {
        localPkg.devDependencies[pkg] = upstreamPayloadVer
      }
    }
  }

  // 2. Ensure optional module dependencies when those modules are enabled
  if (enabledModules.includes('videos')) {
    for (const pkg of VIDEO_MODULE_PACKAGES) {
      if (upstreamPkg.dependencies?.[pkg]) {
        localPkg.dependencies[pkg] = upstreamPkg.dependencies[pkg]
      }
    }
  }
  if (enabledModules.includes('books')) {
    for (const pkg of BOOK_MODULE_PACKAGES) {
      if (upstreamPkg.dependencies?.[pkg]) {
        localPkg.dependencies[pkg] = upstreamPkg.dependencies[pkg]
      }
    }
  }

  // 3. Ensure kit:* scripts exist without touching site scripts
  for (const scriptName of ['kit:status', 'kit:diff', 'kit:sync']) {
    if (upstreamPkg.scripts?.[scriptName]) {
      localPkg.scripts[scriptName] = upstreamPkg.scripts[scriptName]
    }
  }

  // 4. Merge pnpm.onlyBuiltDependencies & pnpm.patchedDependencies
  const upstreamPnpm = upstreamPkg.pnpm || {}
  const localPnpm = localPkg.pnpm || {}

  const onlyBuilt = Array.from(
    new Set([
      ...(Array.isArray(localPnpm.onlyBuiltDependencies) ? localPnpm.onlyBuiltDependencies : []),
      ...(Array.isArray(upstreamPnpm.onlyBuiltDependencies)
        ? upstreamPnpm.onlyBuiltDependencies
        : []),
    ]),
  )

  const patchedDeps = { ...(localPnpm.patchedDependencies || {}) }
  if (upstreamPayloadVer) {
    for (const key of Object.keys(patchedDeps)) {
      if (key.startsWith('payload@') && key !== `payload@${upstreamPayloadVer}`) {
        delete patchedDeps[key]
      }
    }
  }
  Object.assign(patchedDeps, upstreamPnpm.patchedDependencies || {})

  if (onlyBuilt.length > 0 || Object.keys(patchedDeps).length > 0) {
    localPkg.pnpm = {
      ...localPnpm,
      ...(onlyBuilt.length > 0 ? { onlyBuiltDependencies: onlyBuilt } : {}),
      ...(Object.keys(patchedDeps).length > 0 ? { patchedDependencies: patchedDeps } : {}),
    }
  }

  localPkg.dependencies = sortRecord(localPkg.dependencies)
  localPkg.devDependencies = sortRecord(localPkg.devDependencies)

  writeFileSync(localPkgPath, JSON.stringify(localPkg, null, 2) + '\n', 'utf8')
  runGit(['add', 'package.json'])
}

function statusCommand(config, localDir) {
  if (!localDir && isKitRepository(config)) {
    console.log(`Running inside upstream kit repository (${config.upstreamRepo}).`)
    const latest = getLatestTag('origin')
    console.log(`Latest kit tag: ${latest || 'none'}`)
    return
  }

  const { targetRef, targetCommit, shortSha } = resolveUpstreamSource(config, '', localDir)
  const upstreamConfig = getUpstreamConfig(targetCommit, config)
  const { kitPaths } = getSyncPaths(upstreamConfig, config)

  console.log(`Current HEAD:       ${runGit(['rev-parse', '--short', 'HEAD']).output}`)
  console.log(
    `Target release:     ${targetRef} (${shortSha}) | last synced: ${config.lastSyncedTag || 'never'} (${config.lastSyncedCommit || '-'})`,
  )

  const existingOrTargetPaths = kitPaths.filter(
    (p) => existsSync(path.join(ROOT, p)) || Boolean(gitObjectType(targetCommit, p)),
  )
  const diffRes = runGit(['diff', '--name-status', 'HEAD', targetCommit, '--', ...existingOrTargetPaths], {
    allowFail: true,
  })

  if (diffRes.ok && diffRes.output) {
    console.log('\nKit-owned files with pending differences:\n' + diffRes.output)
    console.log('\nRun `pnpm kit:sync` to apply these layer-scoped updates.')
  } else {
    console.log('All kit-owned paths match the target release.')
  }
}

function diffCommand(config, requestedRef, localDir) {
  const { targetRef, targetCommit, shortSha } = resolveUpstreamSource(
    config,
    requestedRef,
    localDir,
  )
  const upstreamConfig = getUpstreamConfig(targetCommit, config)
  const { kitPaths } = getSyncPaths(upstreamConfig, config)

  console.log(`Comparing HEAD against ${targetRef} (${shortSha}) across kit-owned paths:\n`)
  const existingOrTargetPaths = kitPaths.filter(
    (p) => existsSync(path.join(ROOT, p)) || Boolean(gitObjectType(targetCommit, p)),
  )
  const stat = runGit(['diff', '--stat', 'HEAD', targetCommit, '--', ...existingOrTargetPaths], {
    allowFail: true,
  })
  console.log(stat.output || '(no changes in kit-owned paths)')
}

function syncCommand(config, requestedRef, localDir, inPlace) {
  if (!inPlace) {
    const dirty = runGit(['status', '--porcelain'])
    if (dirty.output) {
      console.error(
        'Working tree has uncommitted changes. Commit or stash them before running `pnpm kit:sync`.',
      )
      process.exit(1)
    }
  }

  const { targetRef, targetCommit, shortSha } = resolveUpstreamSource(
    config,
    requestedRef,
    localDir,
  )
  const upstreamConfig = getUpstreamConfig(targetCommit, config)
  const { kitPaths, seedIfMissingPaths, enabledModules } = getSyncPaths(upstreamConfig, config)

  if (!inPlace) {
    const sanitized = targetRef.replace(/[^a-zA-Z0-9._-]/g, '-')
    const branchName = `chore/kit-sync-${sanitized}-${new Date().toISOString().slice(0, 10)}`
    console.log(`Creating sync branch ${branchName}...`)
    runGit(['checkout', '-b', branchName])
  }

  // 1. Sync kitOwnedPaths + enabled module directories
  for (const relPath of kitPaths) {
    const objType = gitObjectType(targetCommit, relPath)
    if (!objType) continue

    const absPath = path.join(ROOT, relPath)
    if (objType === 'tree' && existsSync(absPath)) {
      rmSync(absPath, { recursive: true, force: true })
    } else if (objType === 'blob') {
      mkdirSync(path.dirname(absPath), { recursive: true })
    }

    runGit(['checkout', targetCommit, '--', relPath])
  }

  // 2. Generate src/config/modules.active.ts matching downstream enabledModules
  generateModulesActiveFile(enabledModules)

  // 3. Seed site-owned files only if missing
  for (const relPath of seedIfMissingPaths) {
    const absPath = path.join(ROOT, relPath)
    if (!existsSync(absPath) && gitObjectType(targetCommit, relPath)) {
      mkdirSync(path.dirname(absPath), { recursive: true })
      runGit(['checkout', targetCommit, '--', relPath])
    }
  }

  // 4. Smart merge package.json
  if (config.smartMergePackageJson !== false) {
    smartMergePackageJson(targetCommit, enabledModules)
  }

  // 5. Update .kit-sync.json metadata while preserving downstream enabledModules and protectedPaths
  const hasCodeChanges = Boolean(runGit(['status', '--porcelain']).output)
  const sameRelease = config.lastSyncedTag === targetRef && config.lastSyncedCommit === shortSha
  const lastSyncedAt =
    !hasCodeChanges && sameRelease && config.lastSyncedAt
      ? config.lastSyncedAt
      : new Date().toISOString()

  const updatedConfig = {
    ...config,
    upstreamRepo: upstreamConfig.upstreamRepo || config.upstreamRepo,
    upstreamUrl: upstreamConfig.upstreamUrl || config.upstreamUrl,
    upstreamBranch: upstreamConfig.upstreamBranch || config.upstreamBranch,
    lastSyncedTag: targetRef,
    lastSyncedCommit: shortSha,
    lastSyncedAt,
    enabledModules,
    kitOwnedPaths: upstreamConfig.kitOwnedPaths || config.kitOwnedPaths,
    seedIfMissingPaths: upstreamConfig.seedIfMissingPaths || config.seedIfMissingPaths,
    protectedPaths: Array.from(
      new Set([
        ...(Array.isArray(upstreamConfig.protectedPaths) ? upstreamConfig.protectedPaths : []),
        ...(Array.isArray(config.protectedPaths) ? config.protectedPaths : []),
      ]),
    ),
    smartMergePackageJson:
      config.smartMergePackageJson !== undefined
        ? config.smartMergePackageJson
        : (upstreamConfig.smartMergePackageJson ?? true),
  }

  writeFileSync(CONFIG_PATH, JSON.stringify(updatedConfig, null, 2) + '\n', 'utf8')
  runGit(['add', '.kit-sync.json'])

  console.log(`\nSynced kit layers from ${targetRef} (${shortSha}).`)
  console.log('Enabled modules:', enabledModules.length > 0 ? enabledModules.join(', ') : '(none)')
  console.log('\nNext verification commands:')
  console.log('  pnpm install')
  console.log('  pnpm generate:types')
  console.log('  pnpm generate:importmap')
  console.log('  pnpm exec tsc --noEmit')
  console.log('  pnpm test:int')
}

const { subcommand, requestedRef, localDir, inPlace } = parseCliArgs(process.argv)
const config = loadConfig()

if (subcommand === 'status') {
  statusCommand(config, localDir)
} else if (subcommand === 'diff') {
  diffCommand(config, requestedRef, localDir)
} else if (subcommand === 'sync') {
  syncCommand(config, requestedRef, localDir, inPlace)
} else {
  console.error(
    `Unknown subcommand "${subcommand}". Usage: node scripts/kit-sync.mjs [status|diff|sync [ref]] [--local <dir>] [--in-place]`,
  )
  process.exit(1)
}
