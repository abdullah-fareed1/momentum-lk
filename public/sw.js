// Momentum Task Flow Service Worker for Offline Shell & Reminders
const CACHE_NAME = "momentum-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/src/main.tsx",
  "/src/index.css",
  "/src/App.tsx",
  "/src/types.ts",
  "/manifest.json"
];

// Install Event
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Caching offline app shell");
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.warn("[Service Worker] Cache prefill warning (expected in dev):", err);
      });
    })
  );
  // Auto activate
  self.skipWaiting();
});

// Activate Event
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[Service Worker] Removing old cache:", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Intercept (Offline Shell strategy: network-first fallback to cache)
self.addEventListener("fetch", (event) => {
  // Only cache GET requests and non-API requests
  if (event.request.method !== "GET" || event.request.url.includes("/api/")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache a clone of the fresh response
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone);
        });
        return response;
      })
      .catch(() => {
        // On network error: try offline cache
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // If completely missing, return index.html for SPA router support
          if (event.request.headers.get("accept")?.includes("html")) {
            return caches.match("/index.html");
          }
        });
      })
  );
});

// Listen to push notifications
self.addEventListener("push", (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (e) {
      payload = { title: "Task Flow Reminder", body: event.data.text() };
    }
  }

  const title = payload.title || "Task Reminder";
  const options = {
    body: payload.body || "It's time for your scheduled task reminder!",
    icon: payload.icon || "/manifest.json" ? "/icon.png" : undefined,
    badge: payload.badge || "/favicon.ico",
    data: {
      url: payload.url || "/"
    },
    vibrate: [100, 50, 100],
    actions: [
      { action: "open", title: "View Details" }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Listen to notifications events
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const navigateTo = event.notification.data?.url || "/";
  
  // Focus or open application window
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          if (client.navigate) {
            client.navigate(navigateTo);
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(navigateTo);
      }
    })
  );
});
