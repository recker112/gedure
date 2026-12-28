/**
 * Service worker de Gedure: notificaciones Web Push (Fase 9).
 *
 * Script clásico de `public/`: Vite lo copia sin compilar a
 * `backend/public/gedure-sw.js` y en desarrollo lo sirve en `/gedure-sw.js`.
 *
 * - Sin listener de `fetch`: no cachea ni intercepta peticiones.
 * - `push`: muestra el aviso del sistema con el payload mínimo de
 *   `GedureNotification::toWebPush()` (`{title, body, icon, badge, tag,
 *   data: {id, type, url}}`). Agrupa por `tag` (= type) y lo omite cuando hay
 *   una ventana visible (ya aparece el toast en tiempo real), salvo en
 *   Safari/WebKit.
 * - `notificationclick`: enfoca una ventana abierta y envía
 *   `{type: "gd:push-click", url, id}` por `postMessage` o abre `url`.
 *
 * Las funciones puras quedan expuestas en `self.__gdsw` para pruebas unitarias
 * con `node:vm` (`src/sw/gedureSw.test.js`).
 */

const DEFAULT_TITLE = "Tienes una notificación nueva";
const DEFAULT_TAG = "gedure";
const FALLBACK_URL = "/gedure";
const ICON = "/icon-192.png";
const BADGE = "/badge-96.png";
const CLICK_MESSAGE = "gd:push-click";

/** Navegadores con WebKit en el UA que no son Safari. */
const NOT_SAFARI = /(Chrome|Chromium|CriOS|Edg|EdgiOS|EdgA|Firefox|FxiOS|OPR|SamsungBrowser)\//;

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Safari (macOS o iOS). Comprueba `AppleWebKit/` y descarta otros navegadores
 * porque las PWA instaladas en la pantalla de inicio de iOS omiten `Safari/`.
 */
function isWebKit(ua) {
  if (typeof ua !== "string") return false;
  return /AppleWebKit\//.test(ua) && !NOT_SAFARI.test(ua) && !/Android/.test(ua);
}

/**
 * Solo muestra el aviso si ninguna ventana de la app está visible (si lo está,
 * el usuario ya ve el toast en tiempo real). En Safari/WebKit siempre se
 * muestra porque WebKit revoca la suscripción ante pushes silenciosos.
 */
function shouldShow(clients, ua) {
  if (isWebKit(ua)) return true;
  const list = Array.isArray(clients) ? clients : [];
  return !list.some((client) => client && client.visibilityState === "visible");
}

/** `tag` del payload (el `type`), con respaldo en `data.type`. */
function tagOf(payload) {
  const p = isObject(payload) ? payload : {};
  const data = isObject(p.data) ? p.data : {};
  return text(p.tag) || text(data.type) || DEFAULT_TAG;
}

/**
 * Título y opciones de `showNotification`. Si ya existen avisos del mismo
 * `tag` (`existing`), se reemplazan por uno agrupado con la `url` común (o
 * `null` si difieren) y `renotify: true`.
 */
function buildNotification(payload, existing) {
  const p = isObject(payload) ? payload : {};
  const data = isObject(p.data) ? p.data : {};
  const tag = tagOf(p);
  const title = text(p.title) || DEFAULT_TITLE;
  const url = text(data.url) || null;
  const id = data.id ?? null;
  const type = text(data.type) || (tag === DEFAULT_TAG ? null : tag);

  const previous = (Array.isArray(existing) ? existing : []).map((n) => (isObject(n?.data) ? n.data : {}));
  const before = previous.reduce((sum, d) => sum + (Number.isInteger(d.count) && d.count > 0 ? d.count : 1), 0);

  const base = {
    icon: text(p.icon) || ICON,
    badge: text(p.badge) || BADGE,
    tag,
    lang: "es",
    renotify: true,
  };

  if (before === 0) {
    return {
      title,
      options: { ...base, body: text(p.body), data: { url, id, type, count: 1 } },
    };
  }

  const count = before + 1;
  const urls = new Set([...previous.map((d) => (typeof d.url === "string" && d.url ? d.url : null)), url]);
  const commonUrl = urls.size === 1 ? [...urls][0] : null;

  return {
    title: `Tienes ${count} notificaciones nuevas`,
    options: { ...base, body: title, data: { url: commonUrl, id: null, type, count } },
  };
}

/**
 * Ruta segura del mismo origen al pulsar una notificación; cualquier destino
 * externo, `javascript:` o vacío se redirige a `/gedure`.
 */
function safeUrl(raw, origin) {
  if (typeof raw !== "string" || !raw.trim()) return FALLBACK_URL;
  try {
    const trimmed = raw.trim();
    if (trimmed.startsWith("//")) return FALLBACK_URL;
    const url = new URL(trimmed, origin);
    if (url.origin !== origin) return FALLBACK_URL;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return FALLBACK_URL;
  }
}

/** Prioridad de ventana al hacer clic: enfocada → visible → primera. */
function pickClient(clients) {
  const list = Array.isArray(clients) ? clients.filter(Boolean) : [];
  return (
    list.find((c) => c.focused) ??
    list.find((c) => c.visibilityState === "visible") ??
    list[0] ??
    null
  );
}

/** Parsea el JSON del push o devuelve `null` si está vacío o corrupto. */
function readPayload(data) {
  if (!data) return null;
  try {
    return data.json();
  } catch {
    return null;
  }
}

const windowClients = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

async function handlePush(event) {
  const payload = readPayload(event.data);
  const clients = await windowClients();
  if (!shouldShow(clients, self.navigator?.userAgent)) return;

  const existing = await self.registration.getNotifications({ tag: tagOf(payload) });
  const { title, options } = buildNotification(payload, existing);
  await self.registration.showNotification(title, options);
}

async function handleClick(event) {
  const { notification } = event;
  notification.close();

  const data = isObject(notification.data) ? notification.data : {};
  const url = safeUrl(data.url, self.location.origin);
  const client = pickClient(await windowClients());

  if (!client) {
    await self.clients.openWindow(url);
    return;
  }

  try {
    await client.focus();
  } catch {
    // Sin permiso para enfocar: enviamos el mensaje igualmente.
  }
  client.postMessage({ type: CLICK_MESSAGE, url, id: data.id ?? null });
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  event.waitUntil(handlePush(event));
});

self.addEventListener("notificationclick", (event) => {
  event.waitUntil(handleClick(event));
});

self.__gdsw = { buildNotification, shouldShow, isWebKit, pickClient, safeUrl, tagOf };
