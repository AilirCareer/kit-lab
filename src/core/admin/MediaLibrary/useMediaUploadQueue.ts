'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  abortR2Multipart,
  checkDuplicatesBatch,
  getUploadSession,
  uploadFileToR2,
  type UploadStatus,
} from '@/core/storage/r2DirectUpload'
import type { MediaDoc } from './media'

export interface QueueFileItem {
  id: string
  file: File
  status: UploadStatus
  progress: number
  bytesUploaded: number
  bytesRemaining: number
  totalBytes: number
  speedBps: number
  etaSeconds: number | null
  currentChunk: number
  totalChunks: number
  isDirectR2: boolean
  isDuplicate?: boolean
  isResumed?: boolean
  resumedFromChunk?: number
  force?: boolean
  folder?: number | string | null
  error?: string
  doc?: MediaDoc
  abortController: AbortController
}

export interface BatchUploadSummary {
  totalFiles: number
  completedFiles: number
  skippedDuplicatesCount: number
  newUploadsCount: number
  activeFiles: number
  pausedFiles: number
  pendingFiles: number
  precheckingFiles: number
  errorFiles: number
  abortedFiles: number
  totalBytes: number
  totalUploadedBytes: number
  totalRemainingBytes: number
  overallProgress: number
  combinedSpeedBps: number
  overallEtaSeconds: number | null
  isActive: boolean
  isAllDone: boolean
  isPrechecking: boolean
}

interface UseMediaUploadQueueOptions {
  maxConcurrent?: number
  onFileSuccess?: (doc: MediaDoc, item: QueueFileItem, totalInBatch: number) => void
}

export function useMediaUploadQueue(options: UseMediaUploadQueueOptions = {}) {
  const maxConcurrent = options.maxConcurrent ?? 2
  const onFileSuccessRef = useRef(options.onFileSuccess)
  onFileSuccessRef.current = options.onFileSuccess

  const [queue, setQueue] = useState<QueueFileItem[]>([])

  // Process pending items: at most 1 direct-R2 multipart file at a time, up to maxConcurrent small uploads
  useEffect(() => {
    const pendingItems = queue.filter((item) => item.status === 'pending')
    const activeItems = queue.filter(
      (item) =>
        item.status === 'initiating' ||
        item.status === 'uploading' ||
        item.status === 'completing',
    )
    const hasActiveDirectR2 = activeItems.some((item) => item.isDirectR2)

    if (pendingItems.length === 0 || hasActiveDirectR2 || activeItems.length >= maxConcurrent) {
      return
    }

    let itemsToStart: QueueFileItem[] = []
    if (pendingItems[0]!.isDirectR2) {
      if (activeItems.length === 0) {
        itemsToStart = [pendingItems[0]!]
      }
    } else {
      const slotsAvailable = maxConcurrent - activeItems.length
      for (const item of pendingItems) {
        if (item.isDirectR2 || itemsToStart.length >= slotsAvailable) break
        itemsToStart.push(item)
      }
    }

    if (itemsToStart.length === 0) return

    const startIds = new Set(itemsToStart.map((i) => i.id))

    setQueue((prev) =>
      prev.map((item) =>
        startIds.has(item.id)
          ? {
              ...item,
              status: 'initiating',
              error: undefined,
            }
          : item,
      ),
    )

    itemsToStart.forEach((targetItem) => {
      const run = async () => {
        try {
          const doc = (await uploadFileToR2(
            targetItem.file,
            {
              chunkSize: 10 * 1024 * 1024,
              concurrentParts: 4,
              force: Boolean(targetItem.force),
              folder: targetItem.folder,
              onProgress: (telemetry) => {
                setQueue((prev) =>
                  prev.map((x) =>
                    x.id === targetItem.id
                      ? {
                          ...x,
                          status: telemetry.status,
                          progress: telemetry.progress,
                          bytesUploaded: telemetry.bytesUploaded,
                          bytesRemaining: telemetry.bytesRemaining,
                          speedBps: telemetry.speedBps,
                          etaSeconds: telemetry.etaSeconds,
                          currentChunk: telemetry.currentChunk ?? x.currentChunk,
                          totalChunks: telemetry.totalChunks ?? x.totalChunks,
                          isDirectR2: telemetry.isDirectR2 ?? x.isDirectR2,
                          isDuplicate: telemetry.isDuplicate ?? x.isDuplicate,
                          isResumed: telemetry.isResumed ?? x.isResumed,
                          resumedFromChunk: telemetry.resumedFromChunk ?? x.resumedFromChunk,
                        }
                      : x,
                  ),
                )
              },
            },
            targetItem.abortController.signal,
          )) as MediaDoc

          if (doc && doc.id) {
            setQueue((prev) => {
              const updated = prev.map((x) =>
                x.id === targetItem.id
                  ? {
                      ...x,
                      status: 'completed' as UploadStatus,
                      progress: 100,
                      bytesUploaded: x.totalBytes,
                      bytesRemaining: 0,
                      speedBps: 0,
                      etaSeconds: 0,
                      doc,
                    }
                  : x,
              )
              return updated
            })

            onFileSuccessRef.current?.(doc, targetItem, queue.length)
          }
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            setQueue((prev) =>
              prev.map((x) =>
                x.id === targetItem.id
                  ? {
                      ...x,
                      status: x.status === 'paused' ? 'paused' : 'aborted',
                      speedBps: 0,
                      etaSeconds: null,
                    }
                  : x,
              ),
            )
          } else {
            setQueue((prev) =>
              prev.map((x) =>
                x.id === targetItem.id
                  ? {
                      ...x,
                      status: 'error',
                      speedBps: 0,
                      etaSeconds: null as number | null,
                      error: err?.message || 'تعذّر رفع الملف. يرجى المحاولة مرة أخرى.',
                    }
                  : x,
              ),
            )
          }
        }
      }

      void run()
    })
  }, [queue, maxConcurrent])

  const enqueueFiles = useCallback(
    (files: FileList | File[], enqueueOptions?: { folder?: number | string | null }) => {
      const list = Array.from(files)
      if (list.length === 0) return

      setQueue((prev) => {
        // In-queue deduplication: avoid adding files already active in queue
        const activeSignatures = new Set(
          prev
            .filter((item) => item.status !== 'completed' && item.status !== 'aborted')
            .map((item) => `${item.file.name}_${item.file.size}_${item.file.lastModified}`),
        )

        const filteredList = list.filter(
          (file) =>
            !(file.size === 0 && !file.type) &&
            !activeSignatures.has(`${file.name}_${file.size}_${file.lastModified}`),
        )

        if (filteredList.length === 0) return prev

        const newItems: QueueFileItem[] = filteredList.map((file) => {
          const isDirectR2 =
            file.type.startsWith('video/') ||
            file.type.startsWith('audio/') ||
            file.size > 10 * 1024 * 1024
          const totalChunks = isDirectR2 ? Math.max(1, Math.ceil(file.size / (10 * 1024 * 1024))) : 1

          return {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            status: 'prechecking',
            progress: 0,
            bytesUploaded: 0,
            bytesRemaining: file.size,
            totalBytes: file.size,
            speedBps: 0,
            etaSeconds: null as number | null,
            currentChunk: 0,
            totalChunks,
            isDirectR2,
            folder: enqueueOptions?.folder,
            abortController: new AbortController(),
          }
        })

        // Run batch duplicate pre-flight asynchronously
        const preflightPayload = newItems.map((item) => ({
          clientId: item.id,
          filename: item.file.name,
          filesize: item.file.size,
        }))

        checkDuplicatesBatch(preflightPayload, enqueueOptions?.folder)
          .then((duplicates) => {
            setQueue((currentQueue) => {
              const updated = currentQueue.map((item) => {
                const dup = duplicates[item.id]
                if (dup && item.status === 'prechecking') {
                  const doc = dup.doc
                  if (doc && onFileSuccessRef.current) {
                    onFileSuccessRef.current(doc, item, currentQueue.length)
                  }
                  return {
                    ...item,
                    status: 'completed' as UploadStatus,
                    progress: 100,
                    bytesUploaded: item.totalBytes,
                    bytesRemaining: 0,
                    speedBps: 0,
                    etaSeconds: 0,
                    isDuplicate: true,
                    doc,
                  }
                } else if (item.status === 'prechecking') {
                  return {
                    ...item,
                    status: 'pending' as UploadStatus,
                  }
                }
                return item
              })
              return updated
            })
          })
          .catch(() => {
            // Fallback: move all prechecking items to pending
            setQueue((currentQueue) =>
              currentQueue.map((item) =>
                item.status === 'prechecking'
                  ? { ...item, status: 'pending' as UploadStatus }
                  : item,
              ),
            )
          })

        return [...newItems, ...prev]
      })
    },
    [],
  )

  const pauseItem = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          item.abortController.abort()
          return {
            ...item,
            status: 'paused',
            speedBps: 0,
            etaSeconds: null,
          }
        }
        return item
      }),
    )
  }, [])

  const resumeItem = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            status: 'pending',
            speedBps: 0,
            etaSeconds: null,
            error: undefined,
            abortController: new AbortController(),
          }
        }
        return item
      }),
    )
  }, [])

  const cancelItem = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          item.abortController.abort()
          const session = getUploadSession(item.file)
          if (session) {
            void abortR2Multipart(session.key, session.uploadId, item.file)
          }
          return {
            ...item,
            status: 'aborted',
            speedBps: 0,
            etaSeconds: null,
          }
        }
        return item
      }),
    )
  }, [])

  const retryItem = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            status: 'pending',
            speedBps: 0,
            etaSeconds: null,
            error: undefined,
            abortController: new AbortController(),
          }
        }
        return item
      }),
    )
  }, [])

  const removeItem = useCallback((id: string) => {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) {
        target.abortController.abort()
        const session = getUploadSession(target.file)
        if (session) {
          void abortR2Multipart(session.key, session.uploadId, target.file)
        }
      }
      return prev.filter((i) => i.id !== id)
    })
  }, [])

  const clearCompleted = useCallback(() => {
    setQueue((prev) => prev.filter((item) => item.status !== 'completed'))
  }, [])

  const clearAll = useCallback(() => {
    setQueue((prev) => {
      prev.forEach((item) => {
        if (
          item.status === 'uploading' ||
          item.status === 'initiating' ||
          item.status === 'completing' ||
          item.status === 'paused'
        ) {
          item.abortController.abort()
          const session = getUploadSession(item.file)
          if (session) {
            void abortR2Multipart(session.key, session.uploadId, item.file)
          }
        }
      })
      return []
    })
  }, [])

  const forceReupload = useCallback((id: string) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            status: 'pending' as UploadStatus,
            progress: 0,
            bytesUploaded: 0,
            bytesRemaining: item.totalBytes,
            speedBps: 0,
            etaSeconds: null as number | null,
            currentChunk: 0,
            force: true,
            isDuplicate: false,
            isResumed: false,
            resumedFromChunk: undefined,
            error: undefined,
            abortController: new AbortController(),
          }
        }
        return item
      }),
    )
  }, [])

  const summary: BatchUploadSummary = useMemo(() => {
    const validItems = queue.filter((i) => i.status !== 'aborted')
    const totalFiles = validItems.length
    const skippedDuplicatesCount = validItems.filter((i) => i.isDuplicate).length
    const newUploadsCount = totalFiles - skippedDuplicatesCount
    const completedFiles = validItems.filter((i) => i.status === 'completed').length
    const activeFiles = validItems.filter(
      (i) =>
        i.status === 'initiating' || i.status === 'uploading' || i.status === 'completing',
    ).length
    const pausedFiles = validItems.filter((i) => i.status === 'paused').length
    const pendingFiles = validItems.filter((i) => i.status === 'pending').length
    const precheckingFiles = validItems.filter((i) => i.status === 'prechecking').length
    const errorFiles = validItems.filter((i) => i.status === 'error').length
    const abortedFiles = queue.filter((i) => i.status === 'aborted').length

    // For active progress and ETA, focus strictly on files that need uploading
    const itemsNeedingUpload = validItems.filter((i) => !i.isDuplicate)
    const totalBytes =
      itemsNeedingUpload.length > 0
        ? itemsNeedingUpload.reduce((acc, i) => acc + i.totalBytes, 0)
        : validItems.reduce((acc, i) => acc + i.totalBytes, 0)

    const totalUploadedBytes =
      itemsNeedingUpload.length > 0
        ? itemsNeedingUpload.reduce((acc, i) => acc + i.bytesUploaded, 0)
        : validItems.reduce((acc, i) => acc + i.bytesUploaded, 0)

    const totalRemainingBytes = Math.max(0, totalBytes - totalUploadedBytes)

    const overallProgress =
      totalBytes > 0
        ? Math.min(100, Math.round((totalUploadedBytes / totalBytes) * 100))
        : completedFiles > 0
          ? 100
          : 0

    const combinedSpeedBps = validItems.reduce(
      (acc, i) =>
        i.status === 'uploading' || i.status === 'initiating' ? acc + i.speedBps : acc,
      0,
    )

    const overallEtaSeconds =
      combinedSpeedBps > 1024 ? Math.ceil(totalRemainingBytes / combinedSpeedBps) : null

    const isActive = activeFiles > 0 || pendingFiles > 0 || precheckingFiles > 0
    const isAllDone = queue.length > 0 && !isActive && pausedFiles === 0
    const isPrechecking = precheckingFiles > 0

    return {
      totalFiles,
      completedFiles,
      skippedDuplicatesCount,
      newUploadsCount,
      activeFiles,
      pausedFiles,
      pendingFiles,
      precheckingFiles,
      errorFiles,
      abortedFiles,
      totalBytes,
      totalUploadedBytes,
      totalRemainingBytes,
      overallProgress,
      combinedSpeedBps,
      overallEtaSeconds,
      isActive,
      isAllDone,
      isPrechecking,
    }
  }, [queue])

  // Automatically resume paused or network-interrupted uploads when internet reconnects
  useEffect(() => {
    const handleOnline = () => {
      setQueue((prev) =>
        prev.map((item) => {
          if (item.status === 'paused' || item.status === 'error') {
            return {
              ...item,
              status: 'pending',
              error: undefined,
              abortController: new AbortController(),
            }
          }
          return item
        }),
      )
    }

    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])

  // Protect against accidental tab closing or navigation while uploads are running
  useEffect(() => {
    if (!summary.isActive) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = 'هناك ملفات قيد الرفع حالياً. هل أنت متأكد من مغادرة الصفحة وإلغاء الرفع؟'
      return e.returnValue
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [summary.isActive])

  return {
    queue,
    summary,
    enqueueFiles,
    pauseItem,
    resumeItem,
    cancelItem,
    retryItem,
    removeItem,
    clearCompleted,
    clearAll,
    forceReupload,
  }
}

