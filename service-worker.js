const CACHE = 'astral-express-v4';
const CORE = ['./','./index.html','./manifest.json','./css/styles.css','./js/app.js','./assets/icons/icon.svg','./assets/illustrations/astral-express.svg','./assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/star-rail/caelus.png','./assets/star-rail/dan-heng.png','./assets/star-rail/march.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); return response; }).catch(() => caches.match('./index.html'))));
});
