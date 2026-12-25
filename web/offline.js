// Vite supplies files and version. Never intercept audio uploads or API calls.
const prefix = 'swalpa-lite-'
const name = prefix + version

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name)
      const assets = navigator.connection?.saveData
        ? files.filter(
            (file) => !file.endsWith('.webp') || /^\/assets\/(question|flyover)-/.test(file),
          )
        : files
      await cache.addAll(['/', ...assets])
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // Same-origin static files only. Module requests may send an Origin header
  // that was absent during install, even though the hashed file is identical.
  const saved = (path) => caches.match(path, { cacheName: name, ignoreVary: true })
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(
      navigator.onLine === false ? saved('/') : fetch(request).catch(() => saved('/')),
    )
  } else if (files.includes(url.pathname)) {
    event.respondWith(saved(url.pathname).then((hit) => hit || fetch(request)))
  }
})
