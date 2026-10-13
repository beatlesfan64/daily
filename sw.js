// Daily offline support. The page always tries the network first, so updates show up
// the next time you open the app; the saved copy is used only when you're offline.
const CACHE = "daily-v1";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000));
      const res = await Promise.race([fetch(e.request, { cache: "no-store" }), timeout]);
      if (res.ok) cache.put(e.request.mode === "navigate" ? "./index.html" : e.request, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(e.request.mode === "navigate" ? "./index.html" : e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
