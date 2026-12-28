/**
 * Cliente puro de Web Push (Fase 9): sin React ni Redux.
 * Reutilizado por `usePushSubscription`, `usePushSync` y el
 * `listenerMiddleware` de `store.js`.
 */

export const SW_URL = "/gedure-sw.js";
export const SW_SCOPE = "/";

/** Clave de `localStorage` (con prefijo `gd.`) con el id del usuario suscrito. */
export const PUSH_USER_KEY = "push.user";

/** Convierte una clave pública VAPID en base64url a `Uint8Array`. */
export function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function sameKey(a, b) {
  if (!a || !b) return false;
  const viewA = new Uint8Array(a);
  const viewB = new Uint8Array(b);
  if (viewA.length !== viewB.length) return false;
  for (let i = 0; i < viewA.length; i += 1) {
    if (viewA[i] !== viewB[i]) return false;
  }
  return true;
}

/** Detecta iPhone o iPad (incluyendo iPadOS en modo escritorio). */
export function isIos() {
  if (typeof navigator === "undefined") return false;
  const { userAgent = "", platform = "", maxTouchPoints = 0 } = navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

/** Indica si la app se ejecuta instalada en modo `standalone`. */
export function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  if (typeof navigator !== "undefined" && navigator.standalone === true) return true;
  if (typeof window.matchMedia === "function") {
    return window.matchMedia("(display-mode: standalone)").matches;
  }
  return false;
}

/**
 * - `'supported'`: hay service worker, `PushManager` y `Notification`.
 * - `'ios-install'`: iOS/iPadOS fuera de modo instalado (Safari solo permite push en PWA).
 * - `'unsupported'`: cualquier otro caso.
 */
export function pushSupport() {
  if (typeof navigator === "undefined") return "unsupported";
  const hasPush =
    "serviceWorker" in navigator &&
    typeof PushManager !== "undefined" &&
    typeof Notification !== "undefined";
  if (hasPush) return "supported";
  if (isIos() && !isStandaloneMode()) return "ios-install";
  return "unsupported";
}

/** Registra `/gedure-sw.js` y espera a que esté activo. */
export async function registerServiceWorker() {
  await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  return navigator.serviceWorker.ready;
}

/** Devuelve la suscripción actual del navegador o `null` sin pedir permiso. */
export async function getBrowserSubscription() {
  const registration = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  return registration ? registration.pushManager.getSubscription() : null;
}

/**
 * Suscribe este navegador con la clave VAPID vigente. Si ya existía una
 * suscripción firmada con otra clave, la anula antes para renovarla.
 */
export async function subscribeBrowser(vapidKey) {
  const applicationServerKey = urlBase64ToUint8Array(vapidKey);
  const registration = await registerServiceWorker();
  const existing = await registration.pushManager.getSubscription();

  if (existing) {
    const existingKey = existing.options?.applicationServerKey;
    if (!existingKey || sameKey(existingKey, applicationServerKey)) {
      return existing;
    }
    await existing.unsubscribe();
  }

  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });
}

/** Anula la suscripción local del navegador. Devuelve `true` si había una. */
export async function unsubscribeBrowser() {
  const subscription = await getBrowserSubscription();
  return subscription ? subscription.unsubscribe() : false;
}

/** Construye el cuerpo esperado por `POST /api/v1/webpush/subscribe`. */
export function toApiBody(subscription) {
  const { endpoint, keys } = subscription.toJSON();
  const contentEncoding =
    (typeof PushManager !== "undefined" && PushManager.supportedContentEncodings?.[0]) ||
    "aes128gcm";
  return { endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth }, contentEncoding };
}

/**
 * Suscribe el navegador y envía la suscripción con `send(body)`. Si el backend
 * rechaza o lanza error, anula la suscripción local para no dejar huérfanas.
 */
export async function subscribeAndSend(vapidKey, send) {
  const subscription = await subscribeBrowser(vapidKey);
  try {
    const res = await send(toApiBody(subscription));
    if (res?.error) {
      await subscription.unsubscribe();
      return false;
    }
    return true;
  } catch (err) {
    await subscription.unsubscribe().catch(() => {});
    throw err;
  }
}
