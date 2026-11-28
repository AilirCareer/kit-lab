import fs from 'node:fs'
import path from 'node:path'

const packages = [
  'node_modules/@libsql/client',
  'node_modules/@libsql/core',
  'node_modules/@libsql/hrana-client',
  'node_modules/promise-limit',
  'node_modules/js-base64',
]

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, out)
    else out.push(full)
  }

  return out
}

function findNftFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) findNftFiles(full, out)
    else if (entry.name.endsWith('.nft.json')) out.push(full)
  }

  return out
}

const extraFiles = packages.flatMap((pkg) => walkFiles(pkg)).map((file) => path.resolve(file))

if (extraFiles.length === 0) {
  console.warn('include-libsql-in-next-trace: no libsql packages found to add to Next traces')
  process.exit(0)
}

const nftFiles = findNftFiles('.next')

for (const nftPath of nftFiles) {
  const json = JSON.parse(fs.readFileSync(nftPath, 'utf8'))
  const files = new Set(json.files || [])
  const nftDir = path.dirname(nftPath)

  for (const abs of extraFiles) {
    files.add(path.relative(nftDir, abs).replaceAll('\\', '/'))
  }

  json.files = [...files].filter((file) => {
    const normalized = String(file).replaceAll('\\', '/')
    return !normalized.includes('/sharp/') && !normalized.includes('/@img/')
  })
  fs.writeFileSync(nftPath, JSON.stringify(json))
}

console.log(
  `include-libsql-in-next-trace: added ${extraFiles.length} files to ${nftFiles.length} Next traces`,
)
