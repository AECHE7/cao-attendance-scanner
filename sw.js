// CAO Scanner service worker — caches the app shell so it loads instantly
// (and loads at all if the venue Wi-Fi is briefly down). It deliberately
// NEVER caches requests to script.google.com — every attendance scan must
// reach the real backend or be queued by the page's own offline logic.

const CACHE_NAME = "cao-scanner-shell-v1";
const SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  // Never intercept the backend, external CDNs, or camera/media requests —
  // only serve the shell itself from cache, and only for GET requests.
  if (event.request.method !== "GET") return;
  if (url.indexOf("script.google.com") !== -1) return;
  if (url.indexOf(self.location.origin) === -1) return; // let CDN scripts hit the network normally

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).catch(() => cached);
    })
  );
});
