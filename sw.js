/* Bump the cache name whenever the app files change. */
var CACHE = 'sankhyanaya-v2';
var FILES = [
  './', 'index.html', 'manifest.json', 'js/sound.js',
  'css/style.css', 'css/book.css', 'css/mycss.css', 'css/mystyle.css',
  'images/@.png', 'images/anvalop.png', 'images/apple-touch-icon.png',
  'images/back.jpg', 'images/back.png', 'images/back2.jpg',
  'images/dadu1.png', 'images/dadu2.png', 'images/dadu3.png',
  'images/dadu4.png', 'images/dadu5.png', 'images/dadu6.png',
  'images/favicon-32.png', 'images/first.png', 'images/flip.wav',
  'images/flip2.wav', 'images/happy.png', 'images/head.jpg', 'images/head2.jpg',
  'images/icon-192.png', 'images/icon-512.png', 'images/icon-maskable-512.png',
  'images/last.png', 'images/next.png', 'images/pag.png', 'images/pb1.png',
  'images/pb2.png', 'images/pcgirl.png', 'images/pcgirl2.png', 'images/pho.png',
  'images/rupee1.png', 'images/rupee2.png', 'images/sound1.gif',
  'images/sound2.gif', 'images/star.gif', 'images/zoom.png'
];
for (var page = 2; page <= 36; page++) FILES.push('pages/page' + page + '.html');

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// cache මුලින්, ඒ අතරම අළුත්ම අනුවාදය පසුබිමින් ගෙන ඒම
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res && res.ok && new URL(e.request.url).origin === location.origin) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
