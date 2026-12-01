const cacheName = 'rewaq-site-v1';
const scope = new URL(self.registration.scope);
const home = new URL('index.html', scope).href;
const assets = [
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
].map((path) => new URL(path, scope).href);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([home, ...assets])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('rewaq-site-') && key !== cacheName)
      .map((key) => caches.delete(key)),
  )));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin) return;

  if (request.mode === 'navigate' &&
      (url.pathname === scope.pathname || url.pathname === new URL(home).pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(cacheName);
          await cache.put(home, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(home)) || Response.error();
      }
    })());
    return;
  }

  if (assets.includes(url.href)) {
    event.respondWith(caches.match(request).then((response) => response || fetch(request)));
  }
});
