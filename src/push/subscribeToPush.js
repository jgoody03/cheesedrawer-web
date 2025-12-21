// src/push/subscribeToPush.js
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase";

const VAPID_PUBLIC_KEY = import.meta.env.VITE_WEB_PUSH_VAPID_PUBLIC_KEY;

/**
 * Enable push notifications for this user.
 */
export async function subscribeUserToPush(user) {
  if (!user) return;

  if (!("serviceWorker" in navigator)) {
    console.warn("Service workers not supported.");
    return;
  }
  if (!("PushManager" in window)) {
    console.warn("Push not supported in this browser.");
    return;
  }
  if (!VAPID_PUBLIC_KEY) {
    console.warn("Missing VAPID public key in env.");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.log("Notification permission not granted.");
    return;
  }

  const reg = await navigator.serviceWorker.ready;

  const existing = await reg.pushManager.getSubscription();
  if (existing) {
    await saveSubscription(user, existing);
    return;
  }

  const newSub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
  });

  await saveSubscription(user, newSub);
}

/**
 * Disable push notifications for this user.
 */
export async function unsubscribeUserFromPush(user) {
  if (!user) return;

  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return;
  }

  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (existing) {
    try {
      await existing.unsubscribe();
    } catch (e) {
      console.warn("Error unsubscribing from push manager:", e);
    }
  }

  const ref = doc(db, "users", user.uid, "meta", "pushSubscription");
  await deleteDoc(ref).catch(() => {
    /* ignore if missing */
  });
}

async function saveSubscription(user, subscription) {
  const ref = doc(db, "users", user.uid, "meta", "pushSubscription");
  await setDoc(
    ref,
    {
      subscription: subscription.toJSON(),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
