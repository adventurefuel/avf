/* The Book app service worker (scope /site/). Network first; when the phone is offline it shows the last
   copy of the page, or the directory shell. Never caches Supabase data (cross-origin requests pass through). */
var CACHE = 'book-v3';
var SHELL = ['/site/directory/', '/assets/book.css?v=1', '/assets/book-dark.css?v=2', '/assets/js/directory.js?v=5', '/assets/js/tbk-config.js?v=1',
  '/assets/js/book-app.js?v=2', '/assets/icons/book/book-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('book-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (m) { return m || (req.mode === 'navigate' ? caches.match('/site/directory/') : undefined); });
  }));
});
