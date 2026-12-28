# Notificaciones, Web Push y PWA

> **Estado:** las notificaciones en la app y el tiempo real (Reverb + Echo) están **implementados en la Fase 7** ([fase-7-comunicacion.md](../fases/fase-7-comunicacion.md)). **Service worker, Web Push y PWA** se implementan en la **Fase 9**, la última ([roadmap](../roadmap.md)). Contrato del servidor en [../backend/notificaciones.md](../backend/notificaciones.md).

## Notificaciones y tiempo real (Fase 7, implementado)

- **`NotificationsBell`** (en `PanelAppBar`, escritorio y móvil): panel adaptable con lista paginada por cursor (`infiniteQuery` de RTK Query + botón *Cargar más*), filtro *Solo no leídas*, botón *Marcar todas como leídas* y badge con `unreadCount` en Redux.
- **`notifications/registry.jsx`**: registro por `type` (icono, color de paleta, navegación al hacer clic). Un `type` desconocido se pinta con `title` y `body` del backend.
- **Slice `realtime`** (`store/reducers/realtime/realtimeReducer.js`): guarda `{ status, unreadCount, lastAcademicEvent }`.
- **`RealtimeBridge`** (sin UI, montado en `ContainerGedure` con sesión completa): carga `laravel-echo` y `pusher-js` mediante `import()` dinámico (sin engordar el bundle público), se suscribe con **`echo.join(...)`** a `presence-App.Models.User.{id}` y `presence-academico.estado` y gestiona:
  - `.permissions.updated` → actualiza `auth` en caliente (`updateUserData`).
  - `.session.revoked` → cierra sesión al instante (`logoutApp`) si el token actual fue afectado.
  - `.trabajo.actualizado` → invalida el tag del trabajo en curso y sus listas derivadas.
  - `channel.notification` → incrementa `unreadCount`, invalida `Notificacion`, muestra toast Sonner e invalida vistas de solo lectura afectadas.
  - `.academico.estado.actualizado` → invalida `Periodo`/`Seccion`/`Nota`/`Boleta`, mostrando un banner `Alert` no destructivo en `PlanillaLapsoPage` y `CuadernoPage` si hay cambios locales sin guardar.
- **`EchoStatus`**: banner flotante ante caídas reales del WebSocket (gracia de **5 s**, confirmación *«Conexión restablecida»* de **3 s**).
- **`useRealtimeConnected()`**: sustituye el sondeo de 2 s en `ImportacionPage`, `BoletaLoteBanner`, `DocumentoEnColaBanner`, `LoteDeudaBanner` y `ConciliacionBanner`, dejando polling cada **4 s** como respaldo cuando el socket está desconectado.

## Service worker (Fase 9, pendiente)

- Archivo `public/gedure-sw.js`: script clásico, sin compilar, que Vite copia tal cual a la raíz. Sin listener de `fetch` (no cachea ni intercepta).
- `push`: muestra el aviso con el payload del backend, agrupa por `tag` y no lo muestra si hay una ventana visible (ya sale el toast del socket), salvo en Safari/WebKit, que revoca la suscripción si un push no muestra nada.
- `notificationclick`: enfoca una ventana y le manda `postMessage` con la `url`; si no hay ventana, abre la URL.

## Suscripción (Fase 9, pendiente)

- `src/sw/pushClient.js`: funciones puras (registrar el SW, `urlBase64ToUint8Array`, `pushSupport()`: `supported`, `ios-install` o `unsupported`). Hooks en `src/hooks/push/`: `usePushSubscription` (interruptor en la cuenta; el permiso solo se pide por un gesto del usuario), `usePushSync` (sincroniza al iniciar sesión) y `usePushClickBridge` (clic con la app abierta). Mutations `subscribePush` y `unsubscribePush`; al cerrar sesión se da de baja la suscripción.
- La clave VAPID pública saldrá de `webpush_server` en la sesión.
- En iOS/iPadOS el push solo funciona con la app instalada en la pantalla de inicio.

## PWA instalable (Fase 9, pendiente)

- Enfoque ligero sin `vite-plugin-pwa` ni workbox: `site.webmanifest` enlazado desde `index.html`, iconos (`icon-192/512`, `icon-maskable-*`, `apple-touch-icon`, `badge-96` monocromo) y el SW escrito a mano.
- **Propuesta** para Gedure: mismo enfoque (manifest + SW a mano, iconos propios del colegio) más un aviso de instalación (`beforeinstallprompt`) en el panel. La PWA va **al final** (fase 9), junto con Web Push, cuando todo lo demás funciona.
