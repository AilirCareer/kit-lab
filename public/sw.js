const CACHE = 'pwa-v1'

const PRECACHE_URLS = [
  '/offline.html',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/branding/icon.svg',
]

const isNetworkOnly = (pathname) =>
  pathname === '/admin' ||
  pathname.startsWith('/admin/') ||
  pathname === '/api' ||
  pathname.startsWith('/api/')

const isStaticAsset = (pathname) =>
  pathname.startsWith('/_next/static/') ||
  pathname.startsWith('/branding/') ||
  pathname.startsWith('/icon-') ||
  pathname.startsWith('/favicon') ||
  pathname === '/apple-touch-icon.png'

const hasAuthCookie = async () => {
  if (!('cookieStore' in self)) return true

  try {
    const cookie = await self.cookieStore.get('payload-token')
    return Boolean(cookie?.value)
  } catch {
    return true
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE_URLS)),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

const cacheFirst = async (request) => {
  const cached = await caches.match(request)
  if (cached) return cached

  const response = await fetch(request)
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

const offlineResponse = async () => {
  const offline = await caches.match('/offline.html')
  if (offline) return offline

  return new Response('You are offline. Please check your connection and try again.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

const networkOnlyNavigation = async (request) => {
  try {
    return await fetch(request)
  } catch {
    return offlineResponse()
  }
}

const networkFirstNavigation = async (request) => {
  const isLocalDev = self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1'
  const cacheHtml = !isLocalDev && !(await hasAuthCookie())

  try {
    const response = await fetch(request)
    const contentType = response.headers.get('content-type') || ''
    const canStore =
      cacheHtml &&
      response.ok &&
      response.type === 'basic' &&
      !response.redirected &&
      !response.headers.get('set-cookie') &&
      contentType.includes('text/html')

    if (canStore) {
      const cache = await caches.open(CACHE)
      await cache.put(request, response.clone())
    }

    return response
  } catch {
    if (cacheHtml) {
      const cached = await caches.match(request)
      if (cached) return cached
    }

    return offlineResponse()
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (isNetworkOnly(url.pathname)) {
    if (request.mode === 'navigate' && (url.pathname === '/admin' || url.pathname.startsWith('/admin/'))) {
      event.respondWith(networkOnlyNavigation(request))
    }
    return
  }
  if (url.pathname === '/sw.js') return

  const isLocalDev = self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1'

  if (isStaticAsset(url.pathname)) {
    if (isLocalDev && url.pathname.startsWith('/_next/')) return
    event.respondWith(cacheFirst(request))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
  }
})
