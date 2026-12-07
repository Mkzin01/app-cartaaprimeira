/* Carta à Primeira · service worker
   Guarda a app no dispositivo para funcionar sem internet.
   Ao mudar ficheiros ou perguntas, aumenta o número da VERSAO para os telemóveis atualizarem. */
var VERSAO = 'cp-v1';
var FICHEIROS = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/sinais.js',
  'data/perguntas.json',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(FICHEIROS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Fontes do Google: guarda depois do primeiro uso.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(VERSAO + '-fontes').then(function (c) {
      return c.match(req).then(function (r) {
        return r || fetch(req).then(function (res) { c.put(req, res.clone()); return res; }).catch(function () { return r; });
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Perguntas e páginas: primeiro a rede (para apanhar atualizações), senão a cópia guardada.
  if (req.mode === 'navigate' || url.pathname.endsWith('.json')) {
    e.respondWith(fetch(req).then(function (res) {
      var copia = res.clone();
      caches.open(VERSAO).then(function (c) { c.put(req.mode === 'navigate' ? 'index.html' : req, copia); });
      return res;
    }).catch(function () {
      return caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true });
    }));
    return;
  }

  // Resto: cópia guardada primeiro, atualiza em segundo plano.
  e.respondWith(caches.match(req).then(function (r) {
    var rede = fetch(req).then(function (res) {
      if (res.ok) { var copia = res.clone(); caches.open(VERSAO).then(function (c) { c.put(req, copia); }); }
      return res;
    }).catch(function () { return r; });
    return r || rede;
  }));
});
