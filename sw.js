const CACHE_NAME = "handybox-v2.3.3";

const APP_ASSETS = [
  "./",
  "./bmiCalc.html",
  "./recipe.html",
  "./display.html",
  "./cardBox.html",
  "./dice.html",
  "./guandan.html",
  "./index.html",
  "./lifeCounter.html",
  "./randomPick.html",
  "./russianRoulette.html",
  "./passwordGenerator.html",
  "./pomodoro.html",
  "./qr.html",
  "./scoreBoard.html",
  "./spinWheel.html",
  "./truthOrDare.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(CACHE_NAME);

      // cache: "reload" 可以尽量绕过 HTTP 缓存，拿服务器上的新文件
      await cache.addAll(
        APP_ASSETS.map(function (url) {
          return new Request(url, { cache: "reload" });
        })
      );

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (async function () {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames.map(function (cacheName) {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") {
    return;
  }

  // HTML 页面导航：网络优先，离线时用缓存
  if (event.request.mode === "navigate") {
    event.respondWith(
      (async function () {
        try {
          const networkResponse = await fetch(
            new Request(event.request, { cache: "no-store" })
          );

          const cache = await caches.open(CACHE_NAME);
          cache.put(event.request, networkResponse.clone());

          return networkResponse;
        } catch (error) {
          return (
            (await caches.match(event.request)) ||
            (await caches.match("./index.html"))
          );
        }
      })()
    );

    return;
  }

  // 其他资源：缓存优先，保证离线可用
  event.respondWith(
    (async function () {
      const cachedResponse = await caches.match(event.request);

      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request);
    })()
  );
});