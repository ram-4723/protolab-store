const scope = self.registration.scope;
const prefix = 'protolab-store:' + scope + ':';
const cacheName = prefix + 'v2';
const shell = [
  'index.html', 'components.html', 'product.html', 'projects.html', 'manifest.webmanifest',
  'data/components.json', 'assets/product-gallery.js', 'assets/catalog.js', 'assets/cart-drawer.js', 'assets/install.js',
  'assets/build-planner.js', 'assets/component-compare.js', 'assets/site-search.js',
  'assets/site-polish.css', 'assets/build-planner.css', 'assets/storefront.css', 'assets/home.css',
  'assets/app-192.png', 'assets/app-512.png'
];
const urlFor = path => new URL(path, scope).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(shell.map(urlFor));
    const catalog = await (await cache.match(urlFor('data/components.json'))).json();
    const images = new Set(catalog.flatMap(part => [part.image, part.illustration]).filter(Boolean));
    for (const path of ['assets/projects/obstacle-avoiding-car-kit.png','assets/projects/arduino-drone-kit.png','assets/projects/search-rescue-aircraft.png','assets/illustrations/bluetooth-car.svg','assets/illustrations/drone.svg','assets/illustrations/object-detection-car.svg']) images.add(path);
    await cache.addAll([...images].map(urlFor));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope) || request.headers.has('range')) return;
  const url = new URL(request.url);
  const relative = url.pathname.slice(new URL(scope).pathname.length);
  const path = relative || 'index.html';
  const isShell = shell.includes(path);
  const isImage = path.startsWith('assets/') && /\.(png|webp|jpg|svg)$/.test(path);
  if (!isShell && !isImage) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = urlFor(path);
    if (isImage) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(key, response.clone());
      if (response.status >= 500) return await cache.match(key) || response;
      return response;
    } catch {
      return await cache.match(key) || Response.error();
    }
  })());
});
