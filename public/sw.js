const CACHE_NAME = "neurovia-pwa-v2";
const STATIC_ASSETS = [
  "/favicon.svg",
  "/neurovia-icon-192.svg",
  "/neurovia-icon-512.svg",
  "/manifest.webmanifest",
];

// Install: pre-cache static branding assets only
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("Failed to pre-cache some assets during SW install:", err);
      });
    })
  );
  self.skipWaiting();
});

// Activate: prune outdated caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch: Never intercept navigations or auth routes (Safari compatibility guarantee)
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests, non-http, extension schemes
  if (event.request.method !== "GET" || !url.protocol.startsWith("http")) {
    return;
  }

  // 1. NEVER intercept HTML page navigations (critical for Safari SSR, cookies & auth redirects)
  if (event.request.mode === "navigate") {
    return;
  }

  // 2. NEVER intercept API, auth, or dashboard routes
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth") ||
    url.pathname.startsWith("/dashboard")
  ) {
    return;
  }

  // 3. NEVER intercept Next.js RSC payload requests (_rsc, RSC header)
  if (url.searchParams.has("_rsc") || event.request.headers.get("RSC")) {
    return;
  }

  // 4. Only cache truly static assets: compiled Next.js chunks, fonts, icons, webmanifest
  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".woff2") ||
    url.pathname === "/manifest.webmanifest";

  if (isStatic) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkResponse;
        }).catch(() => cachedResponse);
      })
    );
  }
});
