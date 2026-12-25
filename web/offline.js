// Vite supplies files and version. Never intercept audio uploads or API calls.
const prefix = 'swalpa-lite-'
const name = prefix + version

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name)
      // Cache the playable core. Save each extra scene when it is seen.
      const assets = files.filter(
        (file) => !file.endsWith('.webp') || /^\/assets\/(question|speech|flyover)-/.test(file),
      )
      // Revalidate the HTML. Only hashed assets can reuse a previous download.
      await cache.addAll([
        '/',
        ...assets.map((path) => new Request(path, { cache: 'force-cache' })),
      ])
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
    event.respondWith(
      saved(url.pathname)
        .catch(() => null)
        .then(async (hit) => {
          if (hit) return hit
          const response = await fetch(request)
          if (response.ok && !navigator.connection?.saveData) {
            const copy = response.clone()
            event.waitUntil(
              caches
                .open(name)
                .then((cache) => cache.put(url.pathname, copy))
                .catch(() => {}),
            )
          }
          return response
        }),
    )
  }
})
