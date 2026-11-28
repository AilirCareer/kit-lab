#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const CONFIG_PATH = path.join(ROOT, '.kit-sync.json')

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

function getLatestTag(remoteName = 'upstream') {
  const tags = runGit(['tag', '--sort=-v:refname'], { allowFail: true })
  if (tags.ok && tags.output) {
    const first = tags.output.split(/\r?\n/).find((t) => /^v\d+/.test(t.trim()))
    if (first) return first.trim()
  }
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
  return null
}

function isKitRepository(config) {
  const origin = runGit(['remote', 'get-url', 'origin'], { allowFail: true })
  return origin.ok && origin.output.includes(config.upstreamRepo)
}

function statusCommand(config) {
  const upstreamCheck = runGit(['remote', 'get-url', 'upstream'], { allowFail: true })
  if (!upstreamCheck.ok) {
    if (isKitRepository(config)) {
      console.log(`Running inside upstream kit repository (${config.upstreamRepo}).`)
      const latest = getLatestTag('origin')
      console.log(`Latest kit tag: ${latest || 'none'}`)
      return
    }
    console.error(`Remote 'upstream' is not configured.`)
    console.error(`Run: git remote add upstream ${config.upstreamUrl}`)
    process.exit(1)
  }

  console.log(`Fetching upstream (${upstreamCheck.output})...`)
  runGit(['fetch', 'upstream', '--tags'])

  const branchRef = `upstream/${config.upstreamBranch || 'main'}`
  const latestTag = getLatestTag('upstream')
  const targetRef = latestTag || branchRef

  const revList = runGit(['rev-list', '--count', `HEAD..${targetRef}`], { allowFail: true })
  const behindCount = revList.ok ? Number(revList.output || 0) : 0

  console.log(`Current HEAD: ${runGit(['rev-parse', '--short', 'HEAD']).output}`)
  console.log(`Target ref:   ${targetRef} (last synced: ${config.lastSyncedTag || 'unknown'})`)
  console.log(`Commits behind ${targetRef}: ${behindCount}`)

  if (behindCount > 0) {
    const log = runGit(['log', '--oneline', `HEAD..${targetRef}`])
    console.log('\nPending kit updates:\n' + log.output)
    console.log(`\nRun \`pnpm kit:sync\` to merge ${targetRef} into a sync branch.`)
  } else {
    console.log('Your project is up to date with the latest kit release.')
  }
}

function syncCommand(config, requestedRef) {
  const dirty = runGit(['status', '--porcelain'])
  if (dirty.output) {
    console.error('Working tree has uncommitted changes. Commit or stash them before running `pnpm kit:sync`.')
    process.exit(1)
  }

  const upstreamCheck = runGit(['remote', 'get-url', 'upstream'], { allowFail: true })
  if (!upstreamCheck.ok) {
    console.error(`Remote 'upstream' is not configured.`)
    console.error(`Run: git remote add upstream ${config.upstreamUrl}`)
    process.exit(1)
  }

  console.log('Fetching upstream updates and release tags...')
  runGit(['fetch', 'upstream', '--tags'])

  const targetRef =
    requestedRef || getLatestTag('upstream') || `upstream/${config.upstreamBranch || 'main'}`
  const aheadCheck = runGit(['rev-list', '--count', `HEAD..${targetRef}`], { allowFail: true })
  if (aheadCheck.ok && Number(aheadCheck.output) === 0) {
    console.log(`Already up to date with ${targetRef}.`)
    return
  }

  const sanitized = targetRef.replace(/[^a-zA-Z0-9._-]/g, '-')
  const branchName = `chore/kit-sync-${sanitized}-${new Date().toISOString().slice(0, 10)}`

  console.log(`Creating sync branch ${branchName}...`)
  runGit(['checkout', '-b', branchName])

  console.log(`Merging ${targetRef}...`)
  const mergeResult = runGit(['merge', '--no-commit', '--no-ff', targetRef], { allowFail: true })

  // Preserve project-owned protectedPaths if present in HEAD
  const protectedPaths = Array.isArray(config.protectedPaths) ? config.protectedPaths : []
  for (const relPath of protectedPaths) {
    if (existsSync(path.join(ROOT, relPath))) {
      runGit(['checkout', 'HEAD', '--', relPath], { allowFail: true })
    }
  }

  const conflicts = runGit(['diff', '--name-only', '--diff-filter=U'], { allowFail: true })
  const conflictFiles = conflicts.output ? conflicts.output.split(/\r?\n/).filter(Boolean) : []

  const targetSha = runGit(['rev-parse', '--short', targetRef], { allowFail: true }).output
  const updatedConfig = {
    ...config,
    lastSyncedTag: targetRef,
    lastSyncedCommit: targetSha || config.lastSyncedCommit,
    lastSyncedAt: new Date().toISOString(),
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(updatedConfig, null, 2) + '\n', 'utf8')
  runGit(['add', '.kit-sync.json'])

  if (!mergeResult.ok && conflictFiles.length > 0) {
    console.warn('\nMerge paused with conflicts in non-protected files:')
    for (const file of conflictFiles) {
      console.warn(` - ${file}`)
    }
    console.warn('\nResolve the conflicts above, stage them, commit, and verify:')
  } else {
    console.log(`\nMerged ${targetRef} cleanly (protected project paths preserved).`)
    console.log('Review staged changes and commit with: git commit -m "chore(kit): sync ' + targetRef + '"')
  }

  console.log('\nNext verification commands:')
  console.log('  pnpm install')
  console.log('  pnpm generate:types')
  console.log('  pnpm exec tsc --noEmit')
  console.log('  pnpm test:int')
}

const [, , subcommand = 'status', targetArg] = process.argv
const config = loadConfig()

if (subcommand === 'status') {
  statusCommand(config)
} else if (subcommand === 'sync') {
  syncCommand(config, targetArg)
} else {
  console.error(`Unknown subcommand "${subcommand}". Usage: node scripts/kit-sync.mjs [status|sync [ref]]`)
  process.exit(1)
}
