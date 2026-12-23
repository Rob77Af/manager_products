// Manager Products PWA Service Worker v2 — zero fetch interception.
// Keeps PWA installability active without interfering with Next.js navigation,
// auth redirects (/ -> /login), streaming responses, or API calls.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
