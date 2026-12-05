const SHELL_CACHE = "nobetci-shell-v1";
const API_CACHE = "nobetci-api-v1";
const STATIC_CACHE = "nobetci-static-v1";

const PRECACHE_URLS = [
  "/manifest.webmanifest",
  "/apple-touch-icon.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/pwa-maskable-512x512.png",
  "/og-nobetci-eczanem.svg",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => ![SHELL_CACHE, API_CACHE, STATIC_CACHE].includes(k))
            .map((k) => caches.delete(k))
        )
      ),
    ])
  );
});

async function networkFirstWithTimeout(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const networkResponse = await fetch(request, { signal: controller.signal });
    clearTimeout(timer);
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone()).catch(() => {});
    }
    return networkResponse;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(
      JSON.stringify({
        success: false,
        offline: true,
        error: "Çevrimdışı modda önbellek kaydı bulunamadı.",
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const networkResponse = await fetch(request);
  if (networkResponse && networkResponse.ok) {
    cache.put(request, networkResponse.clone()).catch(() => {});
  }
  return networkResponse;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept admin, analytics, or real-time SSE event streams
  if (
    url.pathname.startsWith("/api/admin") ||
    url.pathname.startsWith("/api/analytics") ||
    url.pathname.startsWith("/api/mobile/v1/events") ||
    url.pathname.startsWith("/api/mobile/events")
  ) {
    return;
  }

  // Network-first with offline cache fallback for live pharmacy, hospital, medicine & mobile sync APIs
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/api/pharmacies/") ||
      url.pathname.startsWith("/api/hospitals") ||
      url.pathname.startsWith("/api/medicines") ||
      url.pathname.startsWith("/api/mobile/"))
  ) {
    event.respondWith(networkFirstWithTimeout(request, API_CACHE, 4500));
    return;
  }

  // Cache-first for static cities/districts lookup
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/cities")) {
    event.respondWith(cacheFirst(request, API_CACHE));
    return;
  }

  // Cache-first for built JS/CSS assets & fonts
  if (
    (url.origin === self.location.origin &&
      (url.pathname.startsWith("/assets/") ||
        /\.(png|jpg|jpeg|svg|ico|woff2?)$/i.test(url.pathname))) ||
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com"
  ) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // For HTML navigations, prefer network and fall back to cached page if offline
  if (request.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match(request)) || (await cache.match("/")) || Response.error();
        })
    );
  }
});
