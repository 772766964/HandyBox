const CACHE_NAME = "handybox-v2.4.1";

const APP_ASSETS = [
  "./",
  "./bmiCalc.html",
  "./cardBox.html",
  "./dice.html",
  "./display.html",
  "./gomoku.html",
  "./guandan.html",
  "./lifeCounter.html",
  "./manifest.webmanifest",
  "./passwordGenerator.html",
  "./pomodoro.html",
  "./qr.html",
  "./randomPick.html",
  "./recipe.html",
  "./index.html",
  "./russianRoulette.html",
  "./scoreBoard.html",
  "./spinWheel.html",
  "./truthOrDare.html",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
  "./xiangqi.html",
];

async function precacheApp() {
  const cache = await caches.open(CACHE_NAME);

  await cache.addAll(
    APP_ASSETS.map(function (url) {
      return new Request(url, {
        cache: "reload"
      });
    })
  );
}

async function refreshAppCache() {
  const cache = await caches.open(CACHE_NAME);

  const results = await Promise.allSettled(
    APP_ASSETS.map(async function (url) {
      const request = new Request(url, {
        cache: "reload"
      });

      const response = await fetch(request);

      if (!response || !response.ok) {
        throw new Error("更新失败：" + url);
      }

      await cache.put(url, response.clone());

      return url;
    })
  );

  const success = results.filter(function (item) {
    return item.status === "fulfilled";
  }).length;

  const failed = results.filter(function (item) {
    return item.status === "rejected";
  }).length;

  return {
    success,
    failed,
    total: APP_ASSETS.length
  };
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async function (cache) {
      for (const url of APP_FILES) {
        try {
          const response = await fetch(url, {
            cache: "reload"
          });

          if (response.ok) {
            await cache.put(url, response);
          } else {
            console.warn("缓存失败：", url, response.status);
          }
        } catch (error) {
          console.warn("缓存异常：", url, error);
        }
      }
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      return Promise.all(
        cacheNames.map(function (cacheName) {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cachedResponse) {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then(function (networkResponse) {
          return networkResponse;
        })
        .catch(function () {
          if (event.request.mode === "navigate") {
            return caches.match("./index.html");
          }
        });
    })
  );
});

self.addEventListener("message", function (event) {
  const data = event.data || {};

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "REFRESH_APP_CACHE") {
    event.waitUntil(
      refreshAppCache()
        .then(function (result) {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({
              ok: true,
              result
            });
          }
        })
        .catch(function (error) {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({
              ok: false,
              message: error && error.message ? error.message : String(error)
            });
          }
        })
    );
  }
});