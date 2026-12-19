/* MyGrade service worker — offline-capable, network-first by design.
 *
 * Rules:
 * - Navigations/documents: network-first (fresh HTML always wins), cache is
 *   only an offline fallback. This guarantees stale dev/prod builds are
 *   never served as the app shell.
 * - Static assets (JS/CSS chunks, fonts, images): cache-first with runtime
 *   caching + cleanup of old caches on activate.
 * - API/auth/Supabase requests and non-GET requests are never intercepted.
 * - Versioned cache names: bump CACHE_VERSION on shell changes.
 */
const CACHE_VERSION = "mygrade-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const OFFLINE_URL = "/offline.html";

const PRECACHE = ["/", OFFLINE_URL, "/manifest.json", "/manifest.webmanifest", "/favicon.svg", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(CACHE_VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isStaticAsset(url) {
  return /\.(?:js|css|woff2?|ttf|png|jpe?g|svg|webp|ico|webmanifest)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never touch API / auth traffic.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.includes("/auth/")) {
    return;
  }

  // Navigations: network-first, offline page as last resort.
  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          const offline = await caches.match(OFFLINE_URL);
          if (offline) return offline;
          return new Response("أنت الآن دون اتصال. أعد المحاولة عند عودة الاتصال.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }),
    );
    return;
  }

  // Static assets: cache-first, then network (and cache the result).
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
          }
          return response;
        });
      }),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
