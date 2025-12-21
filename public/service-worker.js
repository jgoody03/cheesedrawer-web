/* public/service-worker.js */

const CACHE_VERSION = "v3";
const APP_SHELL_CACHE = `cheesedrawer-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `cheesedrawer-runtime-${CACHE_VERSION}`;

// Cache the bare minimum “shell” needed to boot the app
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest"];

// If your icons exist, add them (helps iOS + install)
const OPTIONAL_ICONS = [
  "/icons/cheesedrawer-192.png",
  "/icons/cheesedrawer-512.png",
  "/icons/cheesedrawer-180-ios.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_SHELL_CACHE);
      await cache.addAll(APP_SHELL);

      // Optional icons (don’t fail install if one is missing)
      await Promise.all(
        OPTIONAL_ICONS.map((u) => cache.add(u).catch(() => null))
      );
    })()
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => ![APP_SHELL_CACHE, RUNTIME_CACHE].includes(k))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// Helper: identify navigations (SPA routes, refreshes, deep links)
function isNavigationRequest(request) {
  return request.mode === "navigate";
}

self.addEventListener("fetch", (event) => {
  const req = event.request;

  if (req.method !== "GET") return;

  // ✅ SPA navigation fallback:
  // If user navigates to /dashboard, /lists, etc., serve index.html.
  if (isNavigationRequest(req)) {
    event.respondWith(
      (async () => {
        // Try network first so updates come through
        try {
          const fresh = await fetch(req);
          return fresh;
        } catch {
          // Offline or blocked → serve cached index.html shell
          const cache = await caches.open(APP_SHELL_CACHE);
          const cachedIndex = await cache.match("/index.html");
          return cachedIndex || Response.error();
        }
      })()
    );
    return;
  }

  // ✅ Static assets (JS/CSS/images/fonts): stale-while-revalidate
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      const runtime = await caches.open(RUNTIME_CACHE);

      const fetchPromise = fetch(req)
        .then((res) => {
          // Cache successful, same-origin responses
          try {
            const url = new URL(req.url);
            if (res.ok && url.origin === self.location.origin) {
              runtime.put(req, res.clone());
            }
          } catch {}
          return res;
        })
        .catch(() => cached || Response.error());

      // If we have it cached, return it immediately and update cache in background
      return cached || fetchPromise;
    })()
  );
});

/* ✅ Push: accept multiple payload shapes */
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { body: event.data.text() };
  }

  const title =
    payload.title ||
    payload.notification?.title ||
    payload.data?.title ||
    "CheeseDrawer";

  const body =
    payload.body ||
    payload.messageText ||
    payload.notification?.body ||
    payload.data?.body ||
    "Gentle nudge from CheeseDrawer";

  const url =
    payload.url ||
    payload.data?.url ||
    payload.notification?.data?.url ||
    "/";

  const options = {
    body,
    // ✅ Match your real icon filenames
    icon: payload.icon || "/icons/cheesedrawer-192.png",
    badge: payload.badge || "/icons/cheesedrawer-192.png",
    data: { ...(payload.data || {}), url },
    tag: payload.tag || "cheesedrawer",
    renotify: !!payload.renotify,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const urlToOpen = event.notification?.data?.url || "/";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && "focus" in w) {
          w.navigate(urlToOpen);
          return w.focus();
        }
      }
      return clients.openWindow ? clients.openWindow(urlToOpen) : undefined;
    })
  );
});
