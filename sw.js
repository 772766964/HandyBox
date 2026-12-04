const CACHE_NAME = "handybox-v2.4.2";

const APP_ASSETS = [
  "./",
  "./index.html",

  "./bmiCalc.html",
  "./cardBox.html",
  "./dice.html",
  "./display.html",
  "./gomoku.html",
  "./guandan.html",
  "./lifeCounter.html",
  "./passwordGenerator.html",
  "./pomodoro.html",
  "./qr.html",
  "./randomPick.html",
  "./recipe.html",
  "./russianRoulette.html",
  "./scoreBoard.html",
  "./spinWheel.html",
  "./truthOrDare.html",
  "./xiangqi.html",

  "./manifest.webmanifest",

  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

async function cacheAppShell() {
  const cache = await caches.open(CACHE_NAME);

  const results = await Promise.allSettled(
    APP_ASSETS.map(async function (url) {
      const request = new Request(url, {
        cache: "reload"
      });

      const response = await fetch(request);

      if (!response || !response.ok) {
        throw new Error("缓存失败：" + url);
      }

      await cache.put(request, response.clone());
      return url;
    })
  );

  const failed = results.filter(function (item) {
    return item.status === "rejected";
  });

  if (failed.length) {
    console.warn("部分资源缓存失败：", failed);
  }
}

self.addEventListener("install", function (event) {
  event.waitUntil(cacheAppShell());
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (cacheNames) {
        return Promise.all(
          cacheNames.map(function (cacheName) {
            if (cacheName.startsWith("handybox-") && cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      caches.match(request)
        .then(function (cachedResponse) {
          if (cachedResponse) {
            return cachedResponse;
          }

          return fetch(request)
            .then(function (networkResponse) {
              const copy = networkResponse.clone();

              caches.open(CACHE_NAME).then(function (cache) {
                cache.put(request, copy);
              });

              return networkResponse;
            })
            .catch(function () {
              return caches.match("./index.html");
            });
        })
    );

    return;
  }

  event.respondWith(
    caches.match(request)
      .then(function (cachedResponse) {
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetch(request)
          .then(function (networkResponse) {
            if (!networkResponse || !networkResponse.ok) {
              return networkResponse;
            }

            const copy = networkResponse.clone();

            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });

            return networkResponse;
          });
      })
  );
});

self.addEventListener("message", function (event) {
  const data = event.data || {};

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});