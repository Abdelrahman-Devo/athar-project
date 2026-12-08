// Network-first مع رجوع للكاش عند انقطاع الاتصال. لا يُخزَّن أي طلب إلى Supabase أو أي نطاق آخر.
const CACHE = 'athar-v2'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('/config.json')) return
  e.respondWith(
    fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)) } return r })
      .catch(() => caches.match(req).then(r => r || caches.match('./')))
  )
})
