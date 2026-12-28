/* Offline shell for the results page.
   Keeps lab.html, the Firebase scripts and the fonts on the device after the first online visit.
   To publish a new version of lab.html, change CACHE_NAME so devices load the new copy. */
const CACHE_NAME = "radwan-lab-v7";
const SHELL = ["./lab.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
const CACHEABLE_HOSTS = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (event.request.method !== "GET" || !(sameOrigin || CACHEABLE_HOSTS.includes(url.hostname))) return;
  /* Firestore and Auth requests are not cached: they are handled by the Firebase SDK itself */
  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(event.request);
      const network = fetch(event.request)
        .then(response => {
          if (response.ok || response.type === "opaque") cache.put(event.request, response.clone());
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
