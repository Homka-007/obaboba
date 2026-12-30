const CACHE_PREFIX = 'stab-app-';
const CACHE_NAME = `${CACHE_PREFIX}v9`;
const ASSETS = ['./', './index.html', './extra.html', './plan.html', './p2p.html', './roadmap.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
const TIMEOUT_MS = 10000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => Promise.allSettled(ASSETS.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

function inScope(url) {
  return url.origin === location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !inScope(url)) return;

  e.respondWith((async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(e.request, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 200 && res.type === 'basic') {
        const key = e.request.mode === 'navigate' ? new Request(url.origin + url.pathname) : e.request;
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(key, copy)).catch(() => {});
        return res;
      }
      if (res.status >= 500) {
        const cached = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
        if (cached) return cached;
      }
      return res;
    } catch {
      clearTimeout(timer);
      const cached = await caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
      if (cached) return cached;
      if (e.request.mode === 'navigate') {
        const scopePath = new URL(self.registration.scope).pathname;
        if (url.pathname === scopePath || url.pathname === scopePath + 'index.html') {
          const fb = await caches.match('./index.html');
          if (fb) return fb;
        }
      }
      return new Response('Offline', { status: 503 });
    }
  })());
});
