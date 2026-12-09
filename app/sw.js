/* Service worker : met toute la carte en cache pour qu'elle s'ouvre sans réseau. */
const VERSION = 'carte-vivante-v11';
const ASSETS = [
  './', 'index.html', 'app.js', 'config.js', '../agence.js', 'qrcode.min.js', 'manifest.webmanifest', 'gradient.jpg',
  'fonts/McCann-Headline_final.woff2', 'fonts/Inter-Regular.ttf', 'fonts/Inter-Medium.ttf', 'fonts/Inter-Bold.ttf',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Cache d'abord (ouverture instantanée, même hors ligne), puis mise à jour discrète en arrière-plan :
   une nouvelle version publiée par l'administrateur s'affiche au lancement suivant. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    // Correspondance exacte d'abord : un fichier versionné (app.js?v=N) n'est jamais remplacé par une ancienne copie
    const hit = await cache.match(e.request);
    const net = fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (await cache.match(e.request, { ignoreSearch: true })) || cache.match('index.html');
  }));
});
