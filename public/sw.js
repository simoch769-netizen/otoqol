/* Otoqol: take over immediately, drop stale caches, never intercept fetches.
   This also replaces any older worker that may still be controlling / or /app. */
self.addEventListener('install', event => {
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    } catch (e) {}
    await self.clients.claim();
  })());
});
