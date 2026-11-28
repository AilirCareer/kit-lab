import { spawnSync } from 'node:child_process'

function run(command, args, extraEnv = {}) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
    shell: true,
  })

  process.exit(result.status ?? 1)
}

const onWorkersCI = process.env.WORKERS_CI === '1'
const alreadyInsideOpenNext = process.env.OPEN_NEXT_BUILD === '1'

if (onWorkersCI && !alreadyInsideOpenNext) {
  run('pnpm', ['exec', 'opennextjs-cloudflare', 'build'], {
    OPEN_NEXT_BUILD: '1',
    WRANGLER_BUILD_CONDITIONS: '',
    WRANGLER_BUILD_PLATFORM: 'node',
  })
  run('node', ['scripts/strip-local-media-from-cf-assets.mjs'])
}

run('pnpm', ['run', 'build:next'])
