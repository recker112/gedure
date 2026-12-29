# Notificaciones, Web Push y PWA

> **Estado:** notificaciones en la app y tiempo real (Reverb + Echo, **Fase 7**), preferencias por usuario (**Fase 8**) y **service worker, Web Push y PWA (Fase 9)** **implementados**. Contrato del servidor en [../backend/notificaciones.md](../backend/notificaciones.md) y diseño en [fase-9-webpush-pwa.md](../fases/fase-9-webpush-pwa.md).

## Notificaciones y tiempo real (Fase 7, implementado)

- **`NotificationsBell`** (en `PanelAppBar`, escritorio y móvil): panel adaptable con lista paginada por cursor (`infiniteQuery` de RTK Query + botón *Cargar más*), filtro *Solo no leídas*, botón *Marcar todas como leídas* y badge con `unreadCount` en Redux.
- **`notifications/registry.jsx`**: registro por `type` (icono, color de paleta, navegación al hacer clic). Un `type` desconocido se pinta con `title` y `body` del backend.
- **Slice `realtime`** (`store/reducers/realtime/realtimeReducer.js`): guarda `{ status, unreadCount, lastAcademicEvent }`.
- **`RealtimeBridge`** (sin UI, montado en `RootLayout` junto con `EchoStatus` y los efectos de Web Push solo con sesión completa): carga `laravel-echo` y `pusher-js` mediante `import()` dinámico (sin engordar el bundle público), se mantiene conectado también al visitar rutas públicas, se suscribe con **`echo.join(...)`** a `presence-App.Models.User.{id}` y `presence-academico.estado` y gestiona:
  - `.permissions.updated` → actualiza `auth` en caliente (`updateUserData`).
  - `.session.revoked` → cierra sesión al instante (`logoutApp`) si el token actual fue afectado.
  - `.trabajo.actualizado` → invalida el tag del trabajo en curso y sus listas derivadas.
  - `channel.notification` → incrementa `unreadCount`, invalida `Notificacion`, reproduce el tono suave si está activo, muestra toast Sonner e invalida vistas de solo lectura afectadas.
  - `.academico.estado.actualizado` → invalida `Periodo`/`Seccion`/`Nota`/`Boleta`, mostrando un banner `Alert` no destructivo en `PlanillaLapsoPage` y `CuadernoPage` si hay cambios locales sin guardar.
- **Sonido opcional por dispositivo**: preferencia local `userConfig.notificationSound` en `localStorage` (`gd.userConfig.notificationSound`), desactivada por defecto y sincronizada entre pestañas vía evento `storage`. El módulo `notifications/notificationSound.js` sintetiza un tono corto con Web Audio API (sin archivos de audio externos), aplica cooldown de 600 ms y desbloquea el `AudioContext` de forma pasiva al primer gesto del usuario (`pointerdown`/`keydown`) sin reproducir sonidos tardíos si el navegador bloquea el autoplay. Solo se dispara al recibir notificaciones en tiempo real en `channel.notification` (no en toasts ordinarios de acciones/guardado) y se configura con un botón *Probar* en **Mi cuenta → Preferencias** (`PreferenciasTab.jsx`).
- **`EchoStatus`**: banner flotante ante caídas reales del WebSocket (gracia de **5 s**, confirmación *«Conexión restablecida»* de **3 s**).
- **`useRealtimeConnected()`**: sustituye el sondeo de 2 s en `ImportacionPage`, `BoletaLoteBanner`, `DocumentoEnColaBanner`, `LoteDeudaBanner` y `ConciliacionBanner`, dejando polling cada **4 s** como respaldo cuando el socket está desconectado.

## Service worker (Fase 9, implementado)

- Archivo `public/gedure-sw.js`: script clásico, sin compilar, que Vite copia tal cual a `backend/public/gedure-sw.js` (ignorado en `backend/.gitignore`). Sin listener de `fetch` (no cachea ni intercepta).
- `push`: muestra el aviso con el payload mínimo del backend, agrupa por `tag` mediante `getNotifications({ tag })` (*«Tienes N notificaciones nuevas»*, `renotify: true`, `url` común o `null`) y omite el aviso si hay una ventana visible (ya sale el toast del socket), salvo en Safari/WebKit (detectado por `AppleWebKit/` para cubrir PWAs instaladas en iOS).
- `notificationclick`: sanitiza `url` contra `self.location.origin` (fallback `/gedure`), enfoca una ventana abierta y envía `{ type: "gd:push-click", url, id }` por `postMessage` o abre `openWindow(url)`.
- Expone las funciones puras en `self.__gdsw` para pruebas unitarias en Vitest con `node:vm` (`src/sw/gedureSw.test.js`).

## Suscripción (Fase 9, implementado)

- `src/sw/pushClient.js`: funciones puras (`pushSupport()`, `isIos()`, `isStandaloneMode()`, `urlBase64ToUint8Array()`, `registerServiceWorker()`, `getBrowserSubscription()`, `subscribeBrowser()` con renovación ante rotación de clave VAPID, `subscribeAndSend()` con rollback si falla el servidor, `toApiBody()` y `unsubscribeBrowser()`).
- Hooks en `src/hooks/push/`: `usePushSubscription` (tarjeta **Notificaciones push (navegador)** en `PreferenciasTab.jsx`, el permiso solo se pide por gesto del usuario), `usePushSync` (sincronización silenciosa segura para dispositivos compartidos vía `gd.push.user`) y `usePushClickBridge` (navegación SPA y marcado como leída si llega `id`), montados estos dos últimos en `RootLayout` (`SessionPushEffects`).
- Campo `webpushServer` en `authReducer` alimentado desde `webpush_server` en `login`, `tfa` y `relogin`. Mutaciones `subscribePush` y `unsubscribePush` en `src/core/cuenta/cuentaApi.js`.
- En el `listenerMiddleware` de `src/store.js` sobre `logoutApp` (logout manual, `401` y `.session.revoked`) se ejecuta `unsubscribeBrowser().catch(() => {})` conservando `gd.push.user` para re-suscribir en silencio si vuelve a entrar la misma persona.

## PWA instalable (Fase 9, implementado)

- Enfoque ligero sin `vite-plugin-pwa` ni Workbox: `site.webmanifest`, iconos (`icon-192/512`, `icon-maskable-*`, `apple-touch-icon`, `badge-96`) y `meta mobile-web-app-capable` en `index.html`, más `gedure-sw.js` escrito a mano.
- `PwaInstallProvider` (`AppProviders` en `App.jsx`) + `usePwaInstall()`: captura `beforeinstallprompt`, escucha `appinstalled` y cambios de `display-mode: standalone`, detecta iOS fuera de `standalone` y gestiona descarte temporal de 14 días (`gd.pwa.installDismissedAt`).
- `PwaInstallBanner` discreto y descartable en `PanelHome.jsx` y tarjeta permanente **Aplicación (PWA)** en `PreferenciasTab.jsx`.
