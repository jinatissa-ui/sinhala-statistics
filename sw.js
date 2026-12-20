/* Bump the cache name whenever the app files change. */
var CACHE_PREFIX = 'sankhyanaya-';
var CACHE = CACHE_PREFIX + 'v3';
var FILES = [
  './', 'index.html', 'manifest.json',
  'css/book.css', 'css/mycss.css', 'css/mystyle.css', 'css/style.css',
  'js/algebra-0.2.6.min.js', 'js/d3.v4.min.js', 'js/log.js',
  'js/main.js', 'js/showModalDialog.js', 'js/sound.js',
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
  e.waitUntil(caches.open(CACHE).then(function (cache) {
    var urls = FILES.map(function (file) {
      return new URL(file, self.registration.scope).href;
    });
    return cache.addAll(urls);
  }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE;
    }).map(function (key) {
      return caches.delete(key);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;

  var requestUrl = new URL(e.request.url);
  var scopeUrl = new URL(self.registration.scope);
  if (requestUrl.origin !== scopeUrl.origin || requestUrl.href.indexOf(scopeUrl.href) !== 0) return;

  var cachePromise = caches.open(CACHE);
  var cachedPromise = cachePromise.then(function (cache) {
    return cache.match(requestUrl.href, { ignoreSearch: true });
  });
  var networkPromise = fetch(e.request).then(function (response) {
    if (response.status === 200 && response.type !== 'opaque' &&
        response.url.indexOf(scopeUrl.href) === 0) {
      return cachePromise.then(function (cache) {
        return cache.put(requestUrl.href, response.clone()).then(function () {
          return response;
        }, function () {
          return response;
        });
      }, function () {
        return response;
      });
    }
    return response;
  });

  e.waitUntil(networkPromise.then(function () {}, function () {}));
  e.respondWith(cachedPromise.then(function (cached) {
    if (cached) return cached;
    return networkPromise.catch(function (error) {
      return cachedPromise.then(function (fallback) {
        if (fallback) return fallback;
        throw error;
      });
    });
  }));
});
