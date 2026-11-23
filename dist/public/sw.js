const CACHE_NAME = "bcb-farm-v1";
const STATIC_ASSETS = [
  "/",
  "/manifest.json",
  "/bcb-farm-logo.png",
  "/scotgold-home-hero.jpg",
  "/scotgold-gold-bars-closeup.jpg",
  "/scotgold-gold-bars-stack.jpg",
  "/scotgold-gold-bars-coins.jpg",
  "/bcb-farm-og.jpg",
  "/bcb-farm-icon-192.png",
  "/bcb-farm-icon-512.png",
  "/bcb-farm-apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
