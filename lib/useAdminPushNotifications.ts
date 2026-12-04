"use client";

import { useState, useEffect } from "react";
import { showToast } from "@/lib/toast";

export function useAdminPushNotifications(isWarden?: boolean, userType?: string | null, wardenHostelName?: string) {
  // Web Push Notification State & Toggle for Dean / Warden

  const [isNotificationEnabled, setIsNotificationEnabled] = useState<boolean>(false);

  const [isTogglingNotification, setIsTogglingNotification] = useState<boolean>(false);



  useEffect(() => {

    let isMounted = true;

    const checkNotificationStatus = async () => {

      if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {

        if (isMounted) setIsNotificationEnabled(false);

        return;

      }



      if (Notification.permission !== "granted") {

        if (isMounted) setIsNotificationEnabled(false);

        if (!sessionStorage.getItem("notif_prompted_once")) {

          sessionStorage.setItem("notif_prompted_once", "true");

          setTimeout(() => {

            showToast("🔔 Notifications are OFF. Tap the bell icon to enable leave alerts.", "info");

          }, 1500);

        }

        return;

      }



      try {

        const reg = await navigator.serviceWorker.ready;

        const sub = await reg.pushManager.getSubscription();

        if (isMounted) {

          const hasActiveSub = !!sub;

          setIsNotificationEnabled(hasActiveSub);

          if (!hasActiveSub && !sessionStorage.getItem("notif_prompted_once")) {

            sessionStorage.setItem("notif_prompted_once", "true");

            setTimeout(() => {

              showToast("🔔 Notifications are OFF. Tap the bell icon to enable leave alerts.", "info");

            }, 1500);

          }

        }

      } catch (e) {

        if (isMounted) setIsNotificationEnabled(false);

      }

    };

    checkNotificationStatus();

    return () => { isMounted = false; };

  }, []);



  const handleToggleNotification = async () => {

    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {

      showToast("Push notifications are not supported in this browser.", "warning");

      return;

    }



    if (isTogglingNotification) return;

    setIsTogglingNotification(true);



    try {

      const reg = await navigator.serviceWorker.ready;

      const existingSub = await reg.pushManager.getSubscription();



      if (isNotificationEnabled && existingSub) {

        // TURN OFF NOTIFICATIONS

        const endpoint = existingSub.endpoint;

        await existingSub.unsubscribe();

        try {

          await fetch("/api/push-subscription", {

            method: "DELETE",

            headers: { "Content-Type": "application/json" },

            body: JSON.stringify({ endpoint })

          });

        } catch (delErr) {

          console.warn("Failed to delete push subscription on server:", delErr);

        }

        setIsNotificationEnabled(false);

        showToast("🔕 Notifications stopped.", "info");

      } else {

        // TURN ON NOTIFICATIONS

        if (Notification.permission === "denied") {

          showToast("Notifications are blocked in your browser! Please tap the 🔒 icon in the address bar to Allow notifications.", "warning");

          setIsTogglingNotification(false);

          return;

        }



        let permission: NotificationPermission = Notification.permission;

        if (permission !== "granted") {

          permission = await Notification.requestPermission();

        }



        if (permission !== "granted") {

          showToast("Please enable notifications to receive leave alerts.", "warning");

          setIsNotificationEnabled(false);

          setIsTogglingNotification(false);

          return;

        }



        const type = localStorage.getItem("userType");

        const storedWarden = localStorage.getItem("wardenUsername") || sessionStorage.getItem("wardenUsername");

        const storedDeanPhone = localStorage.getItem("deanPhone") || sessionStorage.getItem("deanPhone");

        const storedWardenPhone = localStorage.getItem("wardenPhone") || sessionStorage.getItem("wardenPhone");



        let mappedType: "student" | "parent" | "warden" | "dean" = "dean";

        let userId = "admin";

        let phone = "";



        if (isWarden || type === "warden") {

          mappedType = "warden";

          userId = storedWarden || (wardenHostelName ? `${wardenHostelName.toLowerCase().replace(/ /g, "_")}_warden` : "warden");

          phone = storedWardenPhone || "";

        } else {

          mappedType = "dean";

          userId = "admin";

          phone = storedDeanPhone || "";

        }



        const { registerPushNotifications } = await import("@/lib/pushRegister");

        await registerPushNotifications(userId, mappedType, phone);



        const newSub = await reg.pushManager.getSubscription();

        if (newSub) {

          setIsNotificationEnabled(true);

          showToast("🔔 Notifications started! You will now receive leave alerts.", "success");

        } else {

          setIsNotificationEnabled(false);

          showToast("Could not subscribe to notifications. Please try again.", "error");

        }

      }

    } catch (err: any) {

      console.error("Error toggling notification:", err);

      showToast(err?.message || "Failed to toggle notifications", "error");

    } finally {

      setIsTogglingNotification(false);

    }

  };

  return {
    isNotificationEnabled,
    setIsNotificationEnabled,
    isTogglingNotification,
    handleToggleNotification,
  };
}
