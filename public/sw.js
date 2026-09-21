const CACHE_VERSION = "neurovia-pwa-v2";
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const MEDIA_CACHE = `${CACHE_VERSION}-media`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const PRECACHE_ASSETS = [
  "/",
  "/dashboard",
  "/auth",
  "/favicon.svg",
  "/neurovia-icon-192.svg",
  "/neurovia-icon-512.svg",
  "/manifest.webmanifest",
];

// Install: Pre-cache essential app shell assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      // Use Promise.allSettled so an individual asset failure doesn't abort the entire install
      await Promise.allSettled(
        PRECACHE_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[SW] Pre-cache skipped for ${url}:`, err);
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// Activate: Prune legacy caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!key.startsWith(CACHE_VERSION)) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch: Optimized offline-first routing
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Skip non-GET requests and non-HTTP protocols
  if (req.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  // 1. Navigation requests (HTML pages: /dashboard, /, /auth)
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(async () => {
          // Offline fallback: Match request url, or /dashboard, or /
          const cachedPage =
            (await caches.match(req)) ||
            (await caches.match("/dashboard")) ||
            (await caches.match("/"));
          return (
            cachedPage ||
            new Response(
              "<!DOCTYPE html><html><head><title>Neurovia Offline</title></head><body><h1>Neurovia is offline</h1><p>Please check your connection or reload your saved care space.</p></body></html>",
              { headers: { "Content-Type": "text/html" } }
            )
          );
        })
    );
    return;
  }

  // 2. Next.js static scripts and chunks (/_next/static/...)
  if (url.pathname.startsWith("/_next/static/") || url.pathname.includes("/static/")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
            }
            return networkResponse;
          })
          .catch(() => caches.match(req));
      })
    );
    return;
  }

  // 3. Media assets & family photos (/api/media?id=...)
  if (url.pathname.startsWith("/api/media")) {
    event.respondWith(
      caches.match(req).then((cachedMedia) => {
        const fetchPromise = fetch(req)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const clone = networkResponse.clone();
              caches.open(MEDIA_CACHE).then((cache) => cache.put(req, clone));
            }
            return networkResponse;
          })
          .catch(() => cachedMedia);

        return cachedMedia || fetchPromise;
      })
    );
    return;
  }

  // 4. State API requests (/api/state)
  if (url.pathname.startsWith("/api/state")) {
    event.respondWith(
      fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 5. Default stale-while-revalidate for static files (icons, fonts, manifest)
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkResponse;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
