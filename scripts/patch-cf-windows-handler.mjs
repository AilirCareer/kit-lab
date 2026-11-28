import fs from 'node:fs'
import path from 'node:path'

const handlerPath = path.resolve('.open-next/server-functions/default/handler.mjs')
const destDir = path.resolve('.open-next/server-functions/default/cf-binaries')

const escapedRoot = path
  .resolve('.')
  .replaceAll('\\', '/')
  .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const importRegex = new RegExp(`import\\("(${escapedRoot}[^"]+)"\\)`, 'g')

let source = fs.readFileSync(handlerPath, 'utf8')
const imports = [...source.matchAll(importRegex)]
const unique = [...new Set(imports.map((match) => match[1]))]

console.log(`found ${unique.length} absolute Windows imports`)
fs.mkdirSync(destDir, { recursive: true })

for (const abs of unique) {
  const winPath = abs.replaceAll('/', path.sep)
  const dest = path.join(destDir, path.basename(abs))
  if (fs.existsSync(winPath)) {
    fs.copyFileSync(winPath, dest)
  } else {
    fs.writeFileSync(dest, '')
    console.warn(`stubbed missing ${path.basename(abs)}`)
  }
  source = source.split(abs).join('./cf-binaries/' + path.basename(abs))
  console.log(`rewrote ${path.basename(abs)}`)
}

// Workers cannot dynamically require "/.next/server/middleware-manifest.json".
// Return an empty manifest when the require fails (no middleware in this app).
const middlewareNeedle =
  'getMiddlewareManifest(){return this.minimalMode?null:require(this.middlewareManifestPath)}'
const middlewarePatch =
  'getMiddlewareManifest(){if(this.minimalMode)return null;try{return require(this.middlewareManifestPath)}catch{return{version:3,middleware:{},functions:{},sortedMiddleware:[]}}}'
if (source.includes(middlewareNeedle)) {
  source = source.split(middlewareNeedle).join(middlewarePatch)
  console.log('patched getMiddlewareManifest for Workers')
} else if (source.includes(middlewarePatch)) {
  console.log('getMiddlewareManifest already patched')
} else {
  console.warn('getMiddlewareManifest pattern not found — check Next/OpenNext version')
}

fs.writeFileSync(handlerPath, source)
