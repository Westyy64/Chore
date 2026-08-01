/*! FAMILY QUEST — © 2026. All rights reserved. Not licensed for redistribution.
   Service worker.
   Pages are network-first so a new build lands as soon as you're online.
   Everything else is cache-first — it barely changes and needs to work offline. */
const V = "quest-v2";
const SHELL = [
  "./", "./index.html", "./child1.html", "./child2.html", "./child3.html", "./parent.html",
  "./manifest.json", "./manifest-child1.json", "./manifest-child2.json",
  "./manifest-child3.json", "./manifest-parent.json"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(V).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200 && res.type === "basic") {
        const copy = res.clone();
        caches.open(V).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
