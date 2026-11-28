'use client'

import { useCallback, useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
let reloadAfterControllerChange = false

const isStandalone = () => {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

const isIos = () => {
  const ua = window.navigator.userAgent
  const iPadOs = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1
  return /iphone|ipad|ipod/i.test(ua) || iPadOs
}

export function usePwaInstall(dismissKey: string) {
  const [canInstall, setCanInstall] = useState(false)
  const [iosHint, setIosHint] = useState(false)
  const [updateReady, setUpdateReady] = useState(false)
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)

  useEffect(() => {
    if (isStandalone()) return

    const dismissed = window.localStorage.getItem(dismissKey) === '1'
    if (!dismissed && deferredPrompt) setCanInstall(true)
    if (!dismissed && isIos()) setIosHint(true)

    const onPrompt = (event: Event) => {
      event.preventDefault()
      deferredPrompt = event as BeforeInstallPromptEvent
      if (window.localStorage.getItem(dismissKey) !== '1') setCanInstall(true)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)

    const onControllerChange = () => {
      if (!reloadAfterControllerChange) return
      window.location.reload()
    }

    let active = true

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)

      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((registration) => {
        if (!active) return
        const noteWaiting = (worker: ServiceWorker | null) => {
          if (!active || !worker) return
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(worker)
            setUpdateReady(true)
            return
          }
          if (worker.state === 'installed' && !navigator.serviceWorker.controller) {
            worker.postMessage({ type: 'SKIP_WAITING' })
          }
        }

        const watch = (worker: ServiceWorker | null) => {
          if (!worker) return
          noteWaiting(worker)
          worker.addEventListener('statechange', () => noteWaiting(worker))
        }

        watch(registration.installing)
        watch(registration.waiting)
        registration.addEventListener('updatefound', () => watch(registration.installing))
      }).catch(() => {
        // Install still works from the browser menu when registration is blocked.
      })
    }

    return () => {
      active = false
      window.removeEventListener('beforeinstallprompt', onPrompt)
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
      }
    }
  }, [dismissKey])

  const install = useCallback(async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    deferredPrompt = null
    setCanInstall(false)
    if (choice.outcome === 'dismissed') {
      window.localStorage.setItem(dismissKey, '1')
      setIosHint(false)
    }
  }, [dismissKey])

  const dismiss = useCallback(() => {
    window.localStorage.setItem(dismissKey, '1')
    setCanInstall(false)
    setIosHint(false)
  }, [dismissKey])

  const update = useCallback(() => {
    if (!waitingWorker) return
    reloadAfterControllerChange = true
    waitingWorker.postMessage({ type: 'SKIP_WAITING' })
  }, [waitingWorker])

  return {
    canInstall,
    iosHint: iosHint && !canInstall,
    updateReady,
    install,
    dismiss,
    update,
  }
}
