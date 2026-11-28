import fs from 'node:fs'
import path from 'node:path'

const targetDir = path.resolve(process.argv[2] || 'src')
const PATTERNS = [
  { name: 'hardcoded-secret-fallback', re: /secret-fallback|preview-secret-\d{4}|'dev-secret'/i },
  { name: 'hardcoded-r2-dev', re: /pub-[a-f0-9]+\.r2\.dev/i },
  { name: 'hardcoded-windows-drive', re: /[A-Za-z]:\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/ },
  { name: 'role-fallback-admin', re: /\?\.\s*role\s*\|\|\s*['"]admin['"]/ },
]

function walk(dir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(ts|tsx|mjs|js|scss|jsonc)$/.test(entry.name)) out.push(full)
  }
  return out
}

let hits = 0
for (const file of walk(targetDir)) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
  lines.forEach((line, idx) => {
    for (const { name, re } of PATTERNS) {
      if (re.test(line)) {
        hits++
        console.log(`[${name}] ${path.relative(process.cwd(), file)}:${idx + 1}: ${line.trim()}`)
      }
    }
  })
}

console.log(hits === 0 ? 'Audit scan clean: 0 issues detected.' : `Audit found ${hits} item(s).`)
process.exit(hits === 0 ? 0 : 1)
