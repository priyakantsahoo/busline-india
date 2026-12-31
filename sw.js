// Keep the cache specific to this game, even on a shared GitHub Pages origin.
const prefix = "busline:" + self.registration.scope + ":";
const version = prefix + "96b62c7c8fd38bcd";
const files = [
  "./",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-180.png",
];
const urls = files.map((path) => new URL(path, self.registration.scope).href);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        urls.map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== version)
          await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const key =
    url.href === self.registration.scope + "index.html" ? urls[0] : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const saved = await cache.match(key);
      if (saved && event.request.mode !== "navigate") return saved;
      try {
        const response = await fetch(event.request, { cache: "no-cache" });
        if (response.ok || !saved) return response;
      } catch (error) {
        if (!saved) throw error;
      }
      return saved;
    })(),
  );
});
