/* 英検4級 単語・塊・例文 service worker (GitHub Pages 配布版用)
   更新が届くよう、ページ本体はネットワーク優先（取れたら最新、ダメならキャッシュ）。
   章のデータは、開いた章だけをキャッシュに残して、次からは通信なしで開けるようにする。
   最初に全部は読み込まない（しょぼいスマホでも初回が軽いように）。 */
"use strict";

var CACHE = "eiken4-tango-v11";
var PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/favicon-32.png",
  "./assets/oboeta-paw.webp"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var isPage = req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith(".webmanifest");

  if (isPage) {
    /* ネットワーク優先：新しい版があればそちら、オフラインならキャッシュ */
    event.respondWith(
      fetch(req).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match("./index.html");
        });
      })
    );
  } else {
    /* 章のデータ・画像・音声はキャッシュ優先：一度開いた章や聞いた音声ブロックは通信なしで使える（音声は最初に全部は読み込まない） */
    event.respondWith(
      caches.match(req).then(function (cached) {
        return cached || fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
});
