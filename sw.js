/* Service worker de Pendientes DDG.
   Vive en assets/ junto al manifiesto; su alcance es esta carpeta.
   Guarda en caché el manifiesto y los iconos de la app para que la
   instalación en la pantalla principal siempre tenga el icono a la
   mano, y responde desde la red cuando hay conexión. */
"use strict";

var CACHE = "pendientes-ddg-v2";
var PRECACHE = ["manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png", "icon-maskable-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  var esPagina = event.request.mode === "navigate" ||
    url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  if (esPagina) {
    // Network-first: con conexión, siempre la versión recién publicada;
    // sin conexión, la copia guardada.
    event.respondWith(
      fetch(event.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return res;
      }).catch(function () { return caches.match(event.request); })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(function (hit) {
      var net = fetch(event.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
