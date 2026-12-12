// Pareekshaa's service worker. It exists so phones can install the site as an app;
// it does NOT cache the site: every page, script and API call goes to the network
// as usual, so a new deploy shows up straight away. The one thing it keeps is a
// small "you're offline" page, shown when a page can't be loaded at all.
const CACHE = 'pareekshaa-offline-v1'
const OFFLINE_URL = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request(OFFLINE_URL, { cache: 'reload' }))))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return // everything else: the browser as normal
  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL))
  )
})
