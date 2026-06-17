// Front-end Push Notification Subscription utility

/**
 * Utility to convert base64 VAPID public key to standard browser Uint8Array format
 */
export function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Securely register Service Worker and subscribe user to Web Push
 */
export async function subscribeToPushNotifications() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("Push notifications are not supported in this browser context.");
    return { success: false, error: "Push notifications not supported by browser" };
  }

  try {
    // 1. Assert standard permissions are granted
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { success: false, error: "Notification permission denied" };
    }

    // 2. Fetch VAPID public key from Express server
    const vapidRes = await fetch("/api/notifications/vapid-public-key");
    if (!vapidRes.ok) {
      throw new Error(`Failed to retrive VAPID keys: ${vapidRes.statusText}`);
    }
    const { publicKey } = await vapidRes.json();
    if (!publicKey) {
      throw new Error("Empty VAPID keys provided by the server backend.");
    }

    // 3. Register or get existing Service Worker registration
    const registration = await navigator.serviceWorker.register("/sw.js");
    
    // Wait until service worker is active
    await navigator.serviceWorker.ready;

    // 4. Retrieve or create Push Subscription details on current device
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      const applicationServerKey = urlBase64ToUint8Array(publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
      console.log("[Push] Established fresh device subscription endpoint.");
    }

    // 5. Transmit subscription keys to SQLite server backend
    const syncRes = await fetch("/api/notifications/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: arrayBufferToBase64(subscription.getKey("p256dh")),
            auth: arrayBufferToBase64(subscription.getKey("auth")),
          },
        },
      }),
    });

    if (!syncRes.ok) {
      throw new Error(`Backend subscription registration failed: ${syncRes.statusText}`);
    }

    const { subscription: dbSub } = await syncRes.json();
    console.log("[Push] Subscription securely saved in backend database profile.", dbSub);

    return { success: true, subscription, dbSubscription: dbSub };
  } catch (err: any) {
    console.error("[Push] subscribeToPushNotifications exception:", err);
    return { success: false, error: err.message || err };
  }
}

/**
 * Unsubscribe user from Web Push notifications
 */
export async function unsubscribeFromPushNotifications() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { success: false, error: "Not supported" };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      // 1. Notify Backend server to revoke the endpoint
      await fetch("/api/notifications/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch((e) => console.error("[Push] Erase remote record warning:", e));

      // 2. Perform native API unsubscription
      const success = await subscription.unsubscribe();
      console.log(`[Push] Unsubscribed local browser registration: ${success}`);
      return { success };
    }

    return { success: true, message: "No active local subscription to clean" };
  } catch (err: any) {
    console.error("[Push] Unsubscribe exception:", err);
    return { success: false, error: err.message || err };
  }
}

/**
 * Convert dynamic ArrayBuffers from Key structures into usable Base64 strings
 */
function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const binary = String.fromCharCode(...new Uint8Array(buffer));
  return window.btoa(binary);
}
