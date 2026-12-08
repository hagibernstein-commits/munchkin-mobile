const CACHE_NAME = 'munchkin-mobile-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './ui/styles.css',
  './ui/app.js',
  './ui/art.js',
  './ui/sound.js',
  './data/cards.js',
  './data/strings.js',
  './engine/gameEngine.js',
  './ai/bot.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
