'use client'

export interface ExtractedHlsPackage {
  folderName: string
  files: File[]
}

export interface ExtractedDropResult {
  hlsPackages: ExtractedHlsPackage[]
  regularFiles: File[]
}

function isDirectoryPlaceholderFile(file: File): boolean {
  return file.size === 0 && !file.type
}

async function readAllDirectoryEntries(
  reader: FileSystemDirectoryReader,
): Promise<FileSystemEntry[]> {
  const entries: FileSystemEntry[] = []
  while (true) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject)
    })
    if (!batch || batch.length === 0) break
    entries.push(...batch)
  }
  return entries
}

async function collectFilesFlat(dirEntry: FileSystemDirectoryEntry): Promise<File[]> {
  const result: File[] = []
  const reader = dirEntry.createReader()
  const children = await readAllDirectoryEntries(reader)

  for (const child of children) {
    if (child.isFile) {
      const file = await new Promise<File>((resolve, reject) => {
        ;(child as FileSystemFileEntry).file(resolve, reject)
      })
      if (!isDirectoryPlaceholderFile(file)) {
        result.push(file)
      }
    } else if (child.isDirectory) {
      const nested = await collectFilesFlat(child as FileSystemDirectoryEntry)
      result.push(...nested)
    }
  }
  return result
}

async function walkEntryForHls(
  entry: FileSystemEntry,
  hlsPackages: ExtractedHlsPackage[],
  regularFiles: File[],
): Promise<void> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => {
      ;(entry as FileSystemFileEntry).file(resolve, reject)
    })
    if (!isDirectoryPlaceholderFile(file)) {
      regularFiles.push(file)
    }
    return
  }

  if (!entry.isDirectory) return

  const dirEntry = entry as FileSystemDirectoryEntry
  const reader = dirEntry.createReader()
  const children = await readAllDirectoryEntries(reader)

  const hasMasterPlaylist = children.some(
    (child) => child.isFile && child.name.toLowerCase() === 'master.m3u8',
  )

  if (hasMasterPlaylist) {
    const folderFiles = await collectFilesFlat(dirEntry)
    if (folderFiles.length > 0) {
      hlsPackages.push({
        folderName: dirEntry.name,
        files: folderFiles,
      })
    }
    return
  }

  for (const child of children) {
    await walkEntryForHls(child, hlsPackages, regularFiles)
  }
}

export async function extractHlsAndRegularFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<ExtractedDropResult> {
  const hlsPackages: ExtractedHlsPackage[] = []
  const regularFiles: File[] = []

  const rawItems = dataTransfer.items ? Array.from(dataTransfer.items) : []
  const syncEntries = rawItems
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => Boolean(entry))

  if (syncEntries.length > 0) {
    for (const entry of syncEntries) {
      await walkEntryForHls(entry, hlsPackages, regularFiles)
    }
    return { hlsPackages, regularFiles }
  }

  const fallbackFiles = Array.from(dataTransfer.files || []).filter(
    (file) => !isDirectoryPlaceholderFile(file),
  )

  if (fallbackFiles.some((f) => f.name.toLowerCase() === 'master.m3u8')) {
    return {
      hlsPackages: [{ folderName: 'hls-video', files: fallbackFiles }],
      regularFiles: [],
    }
  }

  return { hlsPackages: [], regularFiles: fallbackFiles }
}
