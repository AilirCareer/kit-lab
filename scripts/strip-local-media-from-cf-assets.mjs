import fs from 'node:fs'
import path from 'node:path'

const assetsDir = path.resolve('.open-next/assets')
const mediaDir = path.join(assetsDir, 'media')
const maxBytes = 25 * 1024 * 1024

if (fs.existsSync(mediaDir)) {
  fs.rmSync(mediaDir, { recursive: true, force: true })
  console.log('strip-cf-assets: removed local public/media from Worker assets (use R2)')
}

function walk(dir) {
  if (!fs.existsSync(dir)) return
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full)
      continue
    }
    if (fs.statSync(full).size >= maxBytes) {
      fs.rmSync(full, { force: true })
      console.log(`strip-cf-assets: removed oversized ${path.relative(assetsDir, full)}`)
    }
  }
}

walk(assetsDir)
