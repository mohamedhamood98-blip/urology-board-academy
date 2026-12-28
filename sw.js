const CACHE_PREFIX = "uroexpert-pwa-";
const CACHE_NAME = CACHE_PREFIX + "v91";
const APP_SHELL = ["./", "./index.html", "./mock-exam.js", "./analytics.js", "./study-plan.js", "./chapter-review.js", "./chapter-retake.js", "./app-navigation.js", "./supabase-2.121.0.js", "./pdf-4.10.38.min.mjs", "./pdf.worker-4.10.38.min.mjs", "./manifest.webmanifest", "./icons/icon.svg", "./icons/icon.svg?v=71", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];
const CDN_ASSETS = [];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Do not activate a partly downloaded shell or delete the previous working one.
    const required = APP_SHELL.filter(path => path === "./index.html" || path.endsWith(".js"));
    await Promise.all([...required,...CDN_ASSETS].map(async path => {
      const response = await fetch(path, {cache:"reload"});
      if (!response.ok) throw new Error("Offline shell unavailable: " + path);
      await cache.put(path, response);
    }));
    await Promise.all(APP_SHELL.filter(path=>!required.includes(path)).map(async path => {
      try { const response = await fetch(path, {cache:"reload"}); if(response.ok)await cache.put(path,response); }catch{}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key =>
      (key.startsWith(CACHE_PREFIX) || key.startsWith("urology-board-academy-shell-")) &&
      key !== CACHE_NAME
    ).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isSupabaseLibrary = CDN_ASSETS.some(asset => request.url === asset || request.url.startsWith(asset + "?"));
  if (url.origin !== self.location.origin && !isSupabaseLibrary) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);

    if (isSupabaseLibrary) {
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (_) {
        return new Response("Offline: Supabase client library is not cached.", {
          status:503, headers:{"Content-Type":"text/plain; charset=utf-8"}
        });
      }
    }

    if (request.mode === "navigate") {
      try {
        const response = await fetch(request, {cache:"no-cache"});
        if (response.ok) await cache.put("./index.html", response.clone());
        return response;
      } catch (_) {
        return (await cache.match(request)) || (await cache.match("./index.html")) || (await cache.match("./")) || new Response("The app is not cached yet. Open it online first.", {status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
      }
    }

    // Revalidate first-party application scripts online so updates cannot be hidden
    // by an old app-shell cache. Keep the cached script for offline use.
    const isAppScript = APP_SHELL.some(path => path.endsWith(".js") &&
      url.pathname === new URL(path, self.registration.scope).pathname);
    if (isAppScript) {
      try {
        const response = await fetch(request, {cache:"no-cache"});
        if (!response.ok) return cached || response;
        try { await cache.put(request, response.clone()); } catch (_) {}
        return response;
      } catch (_) {
        return cached || new Response("This application script is not available offline yet.", {
          status:503, headers:{"Content-Type":"text/plain; charset=utf-8"}
        });
      }
    }

    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && url.origin === self.location.origin) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return new Response("This content is not available offline yet.", {
        status:503, headers:{"Content-Type":"text/plain; charset=utf-8"}
      });
    }
  })());
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
