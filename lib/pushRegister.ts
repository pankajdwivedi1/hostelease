/**
 * Helper to convert Base64 VAPID Key to Uint8Array for PushManager subscribe call
 */
function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Registers the background service worker and subscribes the user's browser device to Push notifications.
 * 
 * @param userId - ID of the user (or username for warden)
 * @param userType - User category: 'student' | 'parent' | 'warden' | 'dean'
 */
export async function registerPushNotifications(
  userId: string,
  userType: "student" | "parent" | "warden" | "dean",
  phone?: string
) {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("Push notifications are not supported in this browser environment.");
    return;
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    console.error("NEXT_PUBLIC_VAPID_PUBLIC_KEY is not defined in environment variables.");
    return;
  }

  try {
    // 1. Register the Service Worker file
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/"
    });

    // 2. Wait for Service Worker to be fully active and ready (with 1.5s timeout to prevent hanging)
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))
    ]);

    if (!registration) {
      console.warn("ServiceWorker was not ready within timeout, skipping push registration.");
      return;
    }

    // 3. Request push notification permissions if not already granted
    let permission = Notification.permission;
    if (permission !== "granted") {
      permission = await Notification.requestPermission();
    }

    if (permission !== "granted") {
      console.warn("Notification permission was denied by the user.");
      return;
    }

    // 4. Check if subscription already exists or create new
    let subscription = null;
    try {
      subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        // 5. Create new subscription
        const subscribeOptions = {
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey)
        };
        subscription = await registration.pushManager.subscribe(subscribeOptions);
      }
    } catch (pushErr: any) {
      console.warn("PushManager subscription skipped or failed:", pushErr?.message || pushErr);
      return;
    }

    if (!subscription) {
      console.warn("No active push subscription created.");
      return;
    }

    // Skip redundant server POST if the exact same subscription endpoint + user + phone was already synced
    const syncKey = `push_sub_synced_${userType}_${userId}`;
    const syncSignature = `${subscription.endpoint}|${phone || ""}`;
    try {
      if (localStorage.getItem(syncKey) === syncSignature) {
        return;
      }
    } catch {}

    // 6. Send the subscription object to our server-side API
    const res = await fetch("/api/push-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        userType,
        phone,
        subscription
      })
    });

    if (!res.ok) {
      console.warn(`Push subscription API status: ${res.status}`);
      return;
    }

    const data = await res.json();
    if (data.success) {
      try {
        localStorage.setItem(syncKey, syncSignature);
      } catch {}
      console.log(`Successfully registered push notifications for ${userType} ID: ${userId} (Phone: ${phone || "N/A"})`);
    } else {
      console.warn("Push subscription warning:", data.error || "Failed to persist subscription");
    }
  } catch (error) {
    console.warn("Push notification setup notice:", error);
  }
}
