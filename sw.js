const CACHE_NAME = "urology-board-academy-shell-v40";
const APP_SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon.svg"];
const CDN_ASSETS = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.all(CDN_ASSETS.map(async url => {
      try {
        const response = await fetch(url, {mode:"cors"});
        if (response.ok) await cache.put(url, response);
      } catch (_) {}
    }));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("urology-board-academy-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isSupabaseLibrary = CDN_ASSETS.includes(request.url);
  if (url.origin !== self.location.origin && !isSupabaseLibrary) return;

  if (isSupabaseLibrary) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return new Response("Offline: the application library has not been cached yet.", {
          status: 503, headers: {"Content-Type":"text/plain; charset=utf-8"}
        });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const isAppDocument = request.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname === "/";
    if (isAppDocument) {
      try {
        const response = await fetch(request, {cache:"no-cache"});
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return (await cache.match(request)) || cache.match("./index.html");
      }
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return cache.match("./index.html");
    }
  })());
});
