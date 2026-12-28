# Fase 9 · Web Push y PWA (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-9--web-push-y-pwa-hecha), [backend/notificaciones.md](../backend/notificaciones.md) y [frontend/notificaciones.md](../frontend/notificaciones.md).

## 1. Objetivo y alcance

Entregar **Web Push (VAPID)** y **PWA instalable** sobre el sistema de notificaciones persistentes y tiempo real implementado en la Fase 7 (y las preferencias por usuario añadidas en la Fase 8), de forma que las familias, docentes y personal puedan instalar Gedure en su teléfono o escritorio y recibir avisos del sistema incluso con la pestaña cerrada.

`frontend/public/` ya cuenta con `site.webmanifest` y el juego de iconos (`icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `badge-96.png`, `favicon.svg`, `favicon.ico`) enlazados desde `frontend/index.html`. Esta fase completa el service worker, la suscripción y entrega VAPID de extremo a extremo, y el flujo de instalación en el cliente.

| Dentro de la fase 9 | Fuera de alcance |
|---|---|
| **Extensión PHP `gmp` y paquete `laravel-notification-channels/webpush`** (compatible con Laravel 13 y PHP 8.5), variables VAPID y degradación limpia si no están configuradas. | **Modo offline / caché de datos escolares** (el SW no intercepta `fetch`, no usa Workbox ni `vite-plugin-pwa`). |
| **Tabla `push_subscriptions` y modelo propio `PushSubscription`** ligado a `personal_access_tokens.id` (`cascadeOnDelete`), tope de 10 suscripciones por usuario, regla anti-SSRF (`PushEndpoint`) y `WebPushServiceProvider` con timeouts y sin redirecciones. | **Apps nativas** (Android/iOS en Play Store o App Store). |
| **Endpoints `/api/v1/webpush/subscribe` y `/api/v1/webpush/unsubscribe`** (`auth.full`, `throttle:webpush`) y campo `webpush_server` en login/2FA/relogin. | **Configuración granular por canal** (se reutiliza `users.notification_preferences`: si un tipo está silenciado, se silencia en `database`, `broadcast` y `WebPushChannel`). |
| **Integración de `WebPushChannel` en `GedureNotification`** (cola `events`, `TTL = 86400`, payload mínimo apto para pantalla bloqueada y respeto a `aceptaNotificacion()` y `webPush()`). | **Suscripciones anónimas** (invitados sin sesión no se suscriben a Web Push). |
| **Service worker clásico `frontend/public/gedure-sw.js`**, `pushClient.js`, hooks (`usePushSubscription`, `usePushSync`, `usePushClickBridge`), baja en `listenerMiddleware` (`store.js`) y activación real de la tarjeta **Notificaciones push (navegador)** en `PreferenciasTab.jsx`. | |
| **Flujo de instalación PWA ligero:** `meta mobile-web-app-capable`, `PwaInstallProvider` + `usePwaInstall` (`beforeinstallprompt`, detección `standalone`/iOS, descarte de 14 días), `PwaInstallBanner` discreto en `PanelHome.jsx` y tarjeta **Aplicación (PWA)** en `PreferenciasTab.jsx`. | |

---

## 2. Requisitos de runtime e infraestructura

### 2.1 Extensión PHP `gmp`

`minishlink/web-push` (dependencia de `laravel-notification-channels/webpush`) requiere `gmp` o `bcmath` para firmar JWT VAPID y cifrar payloads ECDH. En el contenedor local actual están `curl`, `mbstring` y `openssl`, pero faltan `gmp` y `bcmath`.

Se instaló **`gmp`** (recomendada por rendimiento frente a `bcmath`) en:
- `Dockerfile.dev`: `gmp` añadido a `install-php-extensions`.
- `Dockerfile.prod`: `gmp` añadido a `install-php-extensions` en la etapa `php-base` (verificado por `composer check-platform-reqs --no-dev`).
- `.github/workflows/check_test_laravel.yml`: `gmp` añadido en `extensions:` de `setup-php`.

### 2.2 Paquete Composer y provider HTTP

- `laravel-notification-channels/webpush` `^13.0` (`13.0.1`, compatible con Laravel 13 y PHP 8.5).
- Configuración en `backend/config/webpush.php`:
  - `model`: `App\Models\Auth\PushSubscription::class`.
  - `table_name`: `'push_subscriptions'`.
  - `database_connection`: `env('WEBPUSH_DB_CONNECTION')` (`null` por defecto para heredar siempre la conexión activa: MariaDB en dev/prod y SQLite en memoria en Pest).
  - `client_options`: `['timeout' => 5, 'connect_timeout' => 3, 'allow_redirects' => false]` (evita bloquear la cola `events` ante un servicio lento y evita que un `3xx` salte la lista blanca de hosts).
  - `allowed_hosts`: lista blanca de proveedores push consumida por `App\Rules\PushEndpoint`.
- **Provider propio `App\Providers\WebPushServiceProvider`:** registrado en `bootstrap/providers.php` **después** del provider del paquete. Solo hereda `boot()` (no repite `register()`) y sobrescribe `webPushClient(array $options): ClientInterface` devolviendo `new \GuzzleHttp\Client($options)`. Esto corrige un bug de Laravel ≥ 13.13 en el que `PendingRequest::buildClient()` descarta `timeout`, `connect_timeout` y `allow_redirects` pasados por el provider base.
- En `backend/phpunit.xml`, `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` se fijan vacías (`force="true"`) en ambos bloques `<env>` y `<server>` para aislar la suite del `.env` local.

### 2.3 Variables de entorno VAPID

Se documentan en `backend/.env.example`:

```env
VAPID_SUBJECT="mailto:no-responder@lacandelaria.example"
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
```

- Se generan una sola vez por entorno con `php artisan webpush:vapid`.
- En producción, se inyectan a los contenedores `app` y `worker` (y al rotarlas hay que reiniciar `worker`; las suscripciones creadas con la clave anterior se invalidan y se renuevan en el siguiente `usePushSync`).
- **Degradación limpia:** si falta `VAPID_PUBLIC_KEY` o `VAPID_PRIVATE_KEY`, la aplicación opera sin errores: `webpush_server` se devuelve como `null`, `GedureNotification::via()` no añade `WebPushChannel` y la interfaz informa que las notificaciones push no están habilitadas en el servidor.
- **Exposición de `config/webpush.php`:** un helper centralizado (p. ej. `config('webpush.vapid.public_key')` y `filled(config('webpush.vapid.private_key'))`) determina si Web Push está activo.

### 2.4 Rutas estáticas, catch-all y caché del service worker

- **`backend/routes/web.php`:** excluir `gedure-sw.js` y `site.webmanifest` de la regex del catch-all SPA para que un archivo ausente devuelva **`404` real** y nunca el HTML de la SPA con `200`:
  ```php
  ->where('any', '^(?!(?:api|up|app|broadcasting)(?:/|$)|assets/|gedure-sw\.js$|site\.webmanifest$).*$')
  ```
- **`docker/dev/Caddyfile` y `docker/prod/Caddyfile`:** añadir `header /gedure-sw.js Cache-Control "no-cache"` para que el navegador compruebe siempre la última versión del service worker tras cada despliegue.

---

## 3. Modelo de datos y seguridad

### 3.1 Tabla `push_subscriptions` (`App\Models\Auth\PushSubscription`)

Migración propia en `backend/database/migrations/` (sin publicar la migración genérica del paquete):

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `subscribable_type` | `string` | Polimórfica (`App\Models\User`). |
| `subscribable_id` | `unsignedBigInteger` | Índice compuesto `(subscribable_type, subscribable_id)`. |
| `personal_access_token_id` | `foreignId` → `personal_access_tokens` (`cascadeOnDelete`), nullable | Token Sanctum de la sesión que registró el navegador. Al revocar la sesión, se borra automáticamente la suscripción. |
| `endpoint` | `string(PushSubscription::ENDPOINT_MAX_LENGTH)`, `charset('ascii')`, `UNIQUE` | URL HTTPS del servicio push (`1024` caracteres, compatible con el límite de índice de InnoDB en MariaDB 11.4). |
| `public_key` | `string`, nullable | Clave `p256dh` del navegador. |
| `auth_token` | `string`, nullable | Token `auth` del navegador. |
| `content_encoding` | `string`, nullable | Por defecto `aes128gcm`. |
| `timestamps` | | Permite podar las suscripciones más antiguas. |

- **Modelo propio `App\Models\Auth\PushSubscription`:** extiende `NotificationChannels\WebPush\PushSubscription`, define `public const MAX_PER_USER = 10`, añade `personal_access_token_id` y la relación `token(): BelongsTo`.
- **Tope por usuario:** máximo **10 suscripciones** por usuario (`PushSubscription::MAX_PER_USER`). Al registrar una nueva que supere el límite, se conservan la actual y las 9 más recientes (`orderByDesc('updated_at')->orderByDesc('id')`) y se eliminan las más antiguas.
- **Método `isActiveSession(): bool` en `App\Models\Auth\PersonalAccessToken`:** devuelve `! $this->isTemporary() && ! $this->isExpired() && ! $this->isIdle()`.
- **Trait `HasPushSubscriptions` en `User`:** sobreescribe `routeNotificationForWebPush()` para devolver únicamente suscripciones cuyo `token` cumpla `isActiveSession()`, cuya cuenta siga activa (`! $this->trashed() && ! $this->isSuspended()`) y cuyo `endpoint` pase `PushEndpoint::allows($subscription->endpoint)` (defensa en profundidad contra filas antiguas).

### 3.2 Protección anti-SSRF (`App\Rules\PushEndpoint`)

El campo `endpoint` recibido en `POST /webpush/subscribe` se valida estrictamente antes de persistirse o de que el servidor haga peticiones salientes hacia él, y se vuelve a comprobar con `PushEndpoint::allows()` dentro de `routeNotificationForWebPush()`:
1. URL válida con esquema **`https`** exclusivamente.
2. Sin credenciales embebidas (`user`/`pass`) ni puertos distintos de `443` (o vacío).
3. Host válido en minúsculas coincidiendo con `config('webpush.allowed_hosts')` (exacto o subdominio estricto `*.dominio`, con punto delimitador para impedir coincidencias tipo `evilpush.apple.com`):
   - `fcm.googleapis.com` (Chrome, Android, Opera, Samsung Internet y otros Chromium)
   - `updates.push.services.mozilla.com` y `*.push.services.mozilla.com` (Firefox)
   - `*.notify.windows.com` (Edge / WNS)
   - `web.push.apple.com` y `*.push.apple.com` (Safari macOS / iOS)

### 3.3 Privacidad en pantalla bloqueada

- El payload Web Push contiene **exclusivamente**:
  - `title`: título en texto plano de `GedureNotification`.
  - `body`: cuerpo en texto plano de `GedureNotification`.
  - `icon`: `'/icon-192.png'`.
  - `badge`: `'/badge-96.png'`.
  - `tag`: `$this->type()` (agrupa avisos repetidos del mismo tipo).
  - `data`: `{ id, type, url }` (donde `url` es una ruta interna relativa `/...` o `null`).
  - Opción `TTL`: `86400` (24 horas).
- **Nunca** se serializa `$this->data($notifiable)` ni información sensible de dominio (saldos, cédulas, notas) fuera de `title`/`body`.

---

## 4. Endpoints de la API (`/api/v1`) y sesión

No se añaden permisos nuevos: el catálogo se mantiene en **73 permisos**, ya que cada usuario autenticado gestiona exclusivamente las suscripciones de su propia sesión.

### 4.1 Limitador de tasa

En `AppServiceProvider`:
- `throttle:webpush`: `20` peticiones/minuto por usuario autenticado (`$request->user()?->id ?: $request->ip()`).

### 4.2 Rutas privadas (`routes/api/webpush.api.php`, `auth.full` + `throttle:webpush`)

Ambas rutas deben registrarse en `tests/Datasets/RutasPrivadas.php`:

| Método y ruta | Payload | Respuesta / comportamiento |
|---|---|---|
| `POST /webpush/subscribe` | `{ endpoint, keys: { p256dh, auth }, contentEncoding? }` | Valida `endpoint` (`max:PushSubscription::ENDPOINT_MAX_LENGTH` + `PushEndpoint`), `keys.p256dh` y `keys.auth` (strings no vacíos), y `contentEncoding` opcional (`aes128gcm` \| `aesgcm`). Crea o actualiza la suscripción asociándola al `currentAccessToken()->id` del usuario actual (si el `endpoint` ya existía en otra cuenta del mismo navegador compartido, se reasigna a la cuenta actual). Aplica el tope de 10 suscripciones por usuario. Responde `200`. |
| `POST /webpush/unsubscribe` | `{ endpoint }` | Elimina la suscripción coincidente con `endpoint` perteneciente al usuario autenticado (`200` idempotente aunque ya no exista). |

### 4.3 Exposición de la clave pública VAPID

En `AuthService::sendLoginResponse()` (respuestas de login, 2FA y relogin):
- Nuevo campo `webpush_server`:
  - `null` si el token es temporal (`2fa_required`) o si faltan `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`.
  - Cadena `VAPID_PUBLIC_KEY` (base64url) cuando Web Push está habilitado y la sesión es completa.

---

## 5. Integración con `GedureNotification`

1. **`via(object $notifiable): array`:**
   - Mantiene en primer lugar el filtro centralizado de preferencias: si `$notifiable instanceof User && ! $notifiable->aceptaNotificacion($this->type())`, devuelve `[]` (silencia `database`, `broadcast` y `WebPushChannel` a la vez).
   - Añade `'database'` y `'broadcast'`.
   - Añade `WebPushChannel::class` únicamente cuando:
     - `$this->webPush()` devuelve `true`,
     - Web Push está configurado (`VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` presentes), y
     - `$notifiable` tiene al menos una suscripción válida (`$notifiable instanceof User`).
2. **`viaQueues(): array`:**
   - Enruta `WebPushChannel::class` a `QueueName::Events->value` (misma cola que `database` y `broadcast`).
3. **`toWebPush(object $notifiable, Notification $notification): WebPushMessage`:**
   - Construye el `WebPushMessage` con el payload mínimo definido en §3.3 (`title`, `body`, `icon`, `badge`, `tag`, `data` con `id`/`type`/`url`, y opción `TTL => 86400`).
4. **Limpieza automática de endpoints caducados:**
   - `laravel-notification-channels/webpush` borra automáticamente las suscripciones que respondan `404` o `410` desde el servicio push.
5. **Reutilización de `notifications:test`:**
   - Como las notificaciones persistentes pasan por `GedureNotification::via()`, `php artisan notifications:test` probará también la entrega Web Push cuando existan claves VAPID y un dispositivo suscrito.

---

## 6. Frontend: Service worker, cliente Web Push y hooks

### 6.1 `frontend/public/gedure-sw.js`

Script clásico (sin transpilación ni módulos ESM) que Vite copia tal cual a `backend/public/gedure-sw.js`:
- **Sin listener de `fetch`** (cero intercepción de red, cero caché offline).
- `install`: llama a `self.skipWaiting()`.
- `activate`: llama a `self.clients.claim()`.
- `push`:
  - Parsea el JSON del evento con fallback seguro si llega vacío o malformado.
  - Detecta si existe al menos una ventana cliente visible (`client.visibilityState === "visible"`).
  - Detecta Safari/WebKit comprobando `/AppleWebKit\//` y descartando otros navegadores (Chrome, Edge, Firefox, Opera, Samsung Internet y Android) en lugar de buscar `Safari/`, ya que las PWA instaladas en la pantalla de inicio de iOS omiten `Safari/` en el User-Agent:
    - En **no-Safari** con una ventana visible: omite `showNotification` (el usuario ya recibe el toast del WebSocket de `RealtimeBridge`).
    - En **Safari/WebKit**: siempre muestra la notificación porque WebKit revoca la suscripción si recibe un push sin mostrar aviso visual.
  - **Agrupación por `tag`:** consulta `self.registration.getNotifications({ tag })`. Si no hay previas, muestra `title`/`body` con `data: { url, id, type, count: 1 }`. Si ya existen avisos del mismo tipo, los reemplaza por uno agrupado *"Tienes N notificaciones nuevas"* con el título de la última como cuerpo, `renotify: true`, `id: null` y la `url` común (o `null` si difieren).
- `notificationclick`:
  - Cierra la notificación (`event.notification.close()`).
  - Sanitiza `url` contra `self.location.origin`: solo acepta rutas del mismo origen (`pathname + search + hash`); cualquier otro destino usa `"/gedure"`.
  - Si hay una ventana abierta (prioridad: enfocada → visible → primera): la enfoca (`client.focus()`) y envía `client.postMessage({ type: "gd:push-click", url, id })`.
  - Si no hay ventana abierta: abre `self.clients.openWindow(url)`.
- **Testabilidad:** expone las funciones puras en `self.__gdsw` para probar el script real desde Vitest con `node:vm`.

### 6.2 `frontend/src/sw/pushClient.js`

Funciones puras y testeables (sin depender de React ni Redux):
- `SW_URL = "/gedure-sw.js"`, `SW_SCOPE = "/"` y `PUSH_USER_KEY = "push.user"` (almacena en `localStorage` el `id` del usuario suscrito en este dispositivo).
- `pushSupport()`: devuelve `"supported"`, `"ios-install"` (iOS/iPadOS sin `PushManager` y fuera de modo `standalone`) o `"unsupported"`.
- `urlBase64ToUint8Array(base64String)`: convierte la clave pública VAPID base64url a `Uint8Array`.
- `registerServiceWorker()`: registra `/gedure-sw.js` con `{ scope: "/" }` y devuelve `navigator.serviceWorker.ready`.
- `getBrowserSubscription()`: obtiene la `PushSubscription` actual sin registrar nada ni pedir permisos.
- `subscribeBrowser(vapidPublicKey)`: registra el SW y crea la suscripción con `userVisibleOnly: true` y `applicationServerKey`.
- `toApiBody(subscription)`: arma `{ endpoint, keys: { p256dh, auth }, contentEncoding }` descartando `expirationTime`.
- `subscribeAndSend(vapidPublicKey, send)`: suscribe el navegador y envía a `POST /webpush/subscribe`; si el servidor devuelve error o lanza, revierte `subscription.unsubscribe()` para no dejar suscripciones huérfanas.
- `unsubscribeBrowser()`: da de baja la suscripción actual en el navegador y devuelve `true` si existía una.
- `isStandaloneMode()`: comprueba `matchMedia("(display-mode: standalone)").matches` o `navigator.standalone === true`.

### 6.3 Estado de sesión, API y cierre de sesión

- **`authReducer.js`:** añadir `webpushServer: null`, poblado desde `login`, `tfa` y `relogin` (y limpiado en `logoutApp()`).
- **`cuentaApi.js`:** añadir mutaciones `subscribePush` (`POST /webpush/subscribe`) y `unsubscribePush` (`POST /webpush/unsubscribe`).
- **`listenerMiddleware` de `frontend/src/store.js` (sobre `logoutApp`):** en **todo** cierre de sesión (logout manual, `401` o `.session.revoked`), ejecuta `unsubscribeBrowser().catch(() => {})` si el navegador soporta `serviceWorker`, **conservando `push.user` en `localStorage`**. Así, el servidor borra la suscripción en cascada con el token Sanctum y, si vuelve a entrar la misma persona, `usePushSync` la re-suscribe en silencio sin volver a pedir permiso; si entra otra persona en el mismo navegador, se anula cualquier suscripción ajena.

### 6.4 Hooks en `frontend/src/hooks/push/`

- **`usePushSubscription()`:** gestiona el estado del dispositivo actual (`status`: `unconfigured` | `unsupported` | `ios-install` | `denied` | `off` | `on`, `busy`, `enable()`, `disable()`). El permiso del navegador **solo** se solicita dentro de `enable()` por gesto directo del usuario. Al activar guarda `PUSH_USER_KEY` en `localStorage`; al desactivar manualmente desde `/gedure/cuenta` llama a `POST /webpush/unsubscribe`, anula en el navegador y **borra** `PUSH_USER_KEY`.
- **`usePushSync()`:** montado en `RootLayout` (solo con sesión completa y `webpushServer` presente). Nunca pide permiso: solo actúa si `Notification.permission === "granted"`, de forma silenciosa (`console.warn` ante fallos):
  - Suscripción existente y `push.user === userId` → reenvía `POST /webpush/subscribe` (idempotente, la liga al token actual y cubre rotación de endpoint).
  - Suscripción existente de otra persona o sin `push.user` → ejecuta `unsubscribeBrowser()`.
  - Sin suscripción pero `push.user === userId` (volvió a entrar tras cerrar sesión) → ejecuta `subscribeAndSend()` sin diálogo.
- **`usePushClickBridge()`:** montado en `RootLayout`. Escucha mensajes `{ type: "gd:push-click", url, id }` desde `navigator.serviceWorker`, navega dentro de la SPA con `navigate(url)` (solo rutas internas válidas) y, si viene `id`, marca la notificación como leída usando `marcarNotificacionLeida`.

### 6.5 Interfaz en `/gedure/cuenta` (`PreferenciasTab.jsx`)

Reemplaza la tarjeta placeholder **Notificaciones push (navegador)** por un control real que refleja todos los estados:
- **Servidor sin claves VAPID (`!webpushServer`):** aviso informativo, switch deshabilitado.
- **No soportado (`unsupported`):** explica que el navegador no admite Web Push.
- **iOS sin instalar (`ios-install`):** indica añadir Gedure a la pantalla de inicio (*Compartir → Añadir a pantalla de inicio*) para activar las alertas.
- **Permiso bloqueado (`permission === "denied"`):** explica cómo rehabilitarlo en la configuración del navegador, switch deshabilitado.
- **Disponible:** switch activo para suscribir o dar de baja este dispositivo, respetando el mismo estilo de tarjeta y feedback `notify.success` / `handleQueryError`.

---

## 7. Frontend: PWA instalable

1. **`frontend/index.html`:** añadir `<meta name="mobile-web-app-capable" content="yes" />` (el `<link rel="manifest" href="/site.webmanifest" />`, `theme-color`, `apple-touch-icon` y `apple-mobile-web-app-title` ya están presentes).
2. **`frontend/public/site.webmanifest`:** ya cumple con los requisitos de instalación (`id`, `name`, `short_name`, `start_url`, `scope`, `display: "standalone"`, `theme_color`, `background_color` e iconos `192`/`512` `any` y `maskable`). Solo se verifica que no requiera ajustes.
3. **`PwaInstallProvider` y `usePwaInstall()` (`frontend/src/hooks/pwa/`):**
   - Captura `beforeinstallprompt` (evita el mini-infobar nativo con `preventDefault()` y guarda el evento).
   - Escucha `appinstalled` para marcar la app como instalada y limpiar el aviso.
   - Detecta `isInstalled` (`isStandaloneMode()`), `canPrompt` (Chromium con evento capturado) e `isIosInstallable` (iOS/iPadOS en Safari fuera de `standalone`).
   - Gestiona un descarte temporal de **14 días** guardado en `localStorage` (`gd.pwa.installDismissedAt`).
4. **`PwaInstallBanner.jsx`:**
   - Banner editorial discreto y descartable en `PanelHome.jsx` cuando `canPrompt` (o `isIosInstallable` en móvil) está activo y no fue descartado recientemente.
   - Botón **Instalar** (ejecuta `prompt()`) o instrucciones breves en iOS, y botón **Ahora no** (persiste descarte por 14 días).
5. **Tarjeta *Aplicación (PWA)* en `PreferenciasTab.jsx`:**
   - Muestra si Gedure ya está instalada o permite lanzarla/instalarla en cualquier momento (aunque el usuario haya cerrado el banner).
6. **Artefactos de build en `backend/.gitignore`:**
   - Se excluyen `/public/gedure-sw.js`, `/public/site.webmanifest`, `/public/icon-*.png` y `/public/badge-*.png` para no dejar copias sin seguimiento tras `vite build`.

---

## 8. Decisiones acordadas

1. **Sin caché offline en el service worker:** `gedure-sw.js` no escucha `fetch` ni usa `vite-plugin-pwa`/Workbox, evitando servir datos escolares o chunks desactualizados tras despliegues.
2. **Privacidad estricta en Web Push:** payload limitado a `title`, `body`, `icon`, `badge`, `tag = type()` y `data = { id, type, url }` con `TTL = 86400`; nunca `data()` de dominio.
3. **Unificar silenciado por tipo:** las preferencias de `/gedure/cuenta` (`users.notification_preferences`) se aplican en `GedureNotification::via()`, silenciando a la vez campana, WebSocket y Web Push.
4. **Ciclo de vida ligado al token Sanctum + tope de 10:** `push_subscriptions.personal_access_token_id` con `cascadeOnDelete()`, `endpoint` `ascii` de longitud `PushSubscription::ENDPOINT_MAX_LENGTH` (`1024`), validación anti-SSRF al suscribir y al enviar (`PushEndpoint` + `allowed_hosts`), cliente Guzzle propio con timeouts y sin redirecciones (`WebPushServiceProvider`) y poda automática al superar 10 dispositivos por usuario.
5. **Degradación limpia sin VAPID:** mientras no se definan `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` en el entorno, el sistema sigue funcionando sin errores y la UI deshabilita el switch de forma clara.
6. **Banner de instalación PWA en el panel:** discreto, solo en `PanelHome.jsx` (nunca invasivo en la landing pública), con descarte de 14 días y opción permanente en `/gedure/cuenta`.

---

## 9. Plan de PRs pequeños y revisables

Títulos con formato `[type(scope)]: título` según `.github/release.yml` (ver [codigo-commits-prs.md](../guias/codigo-commits-prs.md)).

| PR | Tipo / scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-9-webpush-pwa.md`). |
| **PR #1** | `[feat(webpush)]` | Extensión `gmp` en `Dockerfile.dev`/`Dockerfile.prod`/CI, paquete `laravel-notification-channels/webpush`, `config/webpush.php`, `App\Providers\WebPushServiceProvider`, `.env.example`, migración y modelo `Auth\PushSubscription` (`endpoint` `1024` ascii), `PersonalAccessToken::isActiveSession()`, regla `PushEndpoint`, `throttle:webpush`, `POST /webpush/subscribe` y `unsubscribe`, `webpush_server` en `AuthService`, exclusión en `routes/web.php`, `Cache-Control: no-cache` en Caddyfiles, integración de `WebPushChannel` en `GedureNotification`, `RutasPrivadas.php` y tests Pest. |
| **PR #2** | `[feat(front-webpush)]` | `public/gedure-sw.js` (agrupación por `tag`, detección `AppleWebKit/`, `self.__gdsw`), `src/sw/pushClient.js` (`PUSH_USER_KEY`, `subscribeAndSend` con rollback), `webpushServer` en `authReducer`, mutaciones en `cuentaApi.js`, `unsubscribeBrowser()` en `listenerMiddleware` (`store.js`), hooks `usePushSubscription` / `usePushSync` / `usePushClickBridge` (con marcado como leída) en `RootLayout`, activación de la tarjeta Push en `PreferenciasTab.jsx` y tests Vitest (incluyendo `node:vm` sobre `gedure-sw.js`). |
| **PR #3** | `[feat(pwa)]` | Meta `mobile-web-app-capable` en `index.html`, `PwaInstallProvider` + `usePwaInstall`, `PwaInstallBanner` en `PanelHome.jsx`, tarjeta *Aplicación (PWA)* en `PreferenciasTab.jsx` y tests Vitest. |
| **PR #4** | `[docs]` | Cierre de Fase 9 en `docs/fases/fase-9-webpush-pwa.md`, `docs/backend/notificaciones.md`, `docs/frontend/notificaciones.md`, `docs/README.md` y `docs/roadmap.md`. |
