// Offline cache for static assets only. Pages are never cached because they will hold user-specific data.
const CACHE = "mr-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  const isStatic = u.origin === location.origin && (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/icons/"));
  if (r.method !== "GET" || !isStatic) return;
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); return res; })));
});
