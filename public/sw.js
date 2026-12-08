/**
 * Asartun Directory - small, safe service worker
 * Location: public/sw.js
 *
 * What it does:
 *  - makes the site installable on the phone (needs a service worker)
 *  - pages: ALWAYS from the network (so people never see an old version);
 *    if there is no internet, a friendly "offline" page is shown
 *  - build files (/assets/...): cached forever (their names change on every build)
 *  - icons and photos: shown from the cache at once, refreshed in the background
 *  - it never touches Supabase or any other website (only our own files)
 *
 * To force an update of the cached images, change VERSION below.
 * To remove the service worker from a browser: DevTools > Application >
 * Service Workers > Unregister.
 */
const VERSION = 'v1'
const CACHE = `asartun-${VERSION}`
const PRECACHE = ['/offline.html', '/favicon.svg', '/icon-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('asartun-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // Supabase, Google Maps, WhatsApp ... are never touched
  if (url.pathname.startsWith('/api/')) return

  // 1) Pages: network first, offline page as the last choice
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('/offline.html')))
    return
  }

  // 2) Build files with a hash in the name: the same name is always the same file
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req)
        if (hit) return hit
        const res = await fetch(req)
        if (res.ok) cache.put(req, res.clone())
        return res
      })
    )
    return
  }

  // 3) Icons and photos: fast from the cache, updated in the background
  if (/\.(png|svg|webp|jpg|jpeg|ico)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req)
        const refresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone())
            return res
          })
          .catch(() => hit)
        return hit || refresh
      })
    )
  }
})
