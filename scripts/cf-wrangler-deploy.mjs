import { spawnSync } from 'node:child_process'

// Workers Builds must keep dashboard secrets. Plain `wrangler deploy` drops them.
const result = spawnSync('npx', ['wrangler', 'deploy', '--keep-vars', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true,
})

process.exit(result.status ?? 1)
