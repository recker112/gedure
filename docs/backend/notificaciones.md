# Notificaciones y Web Push

> **Estado:** notificaciones persistentes y tiempo real con Reverb (**Fase 7**, [fase-7-comunicacion.md](../fases/fase-7-comunicacion.md)), preferencias por usuario (**Fase 8**, [fase-8-preseleccion.md](../fases/fase-8-preseleccion.md)) y **Web Push (VAPID) / PWA (Fase 9**, [fase-9-webpush-pwa.md](../fases/fase-9-webpush-pwa.md)) **implementados**. Las notificaciones son un registro permanente del usuario; el Web Push es un canal adicional.

## Canales y clase base (Fases 7–9, implementado)

- Notificaciones de Laravel con canales `database` (registro y contador de no leídas), `broadcast` (Reverb, tiempo real) y **`WebPushChannel`** (cuando `$this->webPush()` es `true`, el usuario es `User` y existen `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`).
- Clase base abstracta `App\Notifications\GedureNotification`: `ShouldQueueAfterCommit`, `type()` estable en `snake_case` (un `type` publicado no se cambia), `title()`/`body()` en texto plano, `data()` variable y `url()` relativa interna opcional.
- Filtro centralizado en `via()`: si `$notifiable->aceptaNotificacion($this->type())` es `false` (`users.notification_preferences`), devuelve `[]` y silencia `database`, `broadcast` y `WebPushChannel` a la vez.
- Cola `events` para todos los canales: `viaQueues()` asigna `QueueName::Events->value` a `database`, `broadcast` y `WebPushChannel::class`, y `toBroadcast()` devuelve `BroadcastMessage::onQueue(QueueName::Events->value)`.
- **Canal de presencia:** `broadcastOn()` devuelve `[new PresenceChannel('App.Models.User.'.$this->broadcastUserId)]` (sobrescribiendo el `PrivateChannel` por defecto de Laravel).

### Catálogo de tipos implementados

| `type` | Disparador | Destinatarios |
|---|---|---|
| `comunicado_publicado` | Job `EnviarComunicado` | Audiencia resuelta al ejecutar |
| `boleta_publicada` | Publicación en `BoletaService` | Representantes vinculados (sin duplicados) |
| `pago_reportado` | `POST /mis-finanzas/pagos` | Usuarios con `finanzas.pago.verificar` |
| `pago_verificado` | Acreditación en `PagoAcreditacionService` | Representante dueño del pago |
| `pago_rechazado` | Rechazo manual en `PagoAdminService` | Representante dueño del pago |
| `deuda_creada` | Deuda individual o consolidada al fin de `GenerarLoteDeudas` | Representante principal responsable |
| `trabajo_finalizado` | Fin o fallo de importación, boletas, Resumen Final, lote de deudas o conciliación | Usuario que lanzó el trabajo |
| `soporte_creado` | Nuevo reporte interno o contacto web | Usuarios con `comunicacion.soporte.update` |
| `soporte_respondido` | Respuesta administrativa a un reporte `origen = panel` | Autor del reporte |
| `preseleccion_recibida` | `POST /publico/preseleccion/solicitudes` | Usuarios activos con `preseleccion.solicitud.revisar` |

### Endpoints de notificaciones (`auth.full`)

- `GET /api/v1/notificaciones`: feed paginado con **`cursorPaginate()`** (`created_at DESC, id DESC`).
- `GET /api/v1/notificaciones/no-leidas`: contador de no leídas.
- `POST /api/v1/notificaciones/{notificacion}/leer`: marca una notificación como leída.
- `POST /api/v1/notificaciones/leer-todas`: marca todas las notificaciones del usuario como leídas.

## Canales de presencia y seguridad en Reverb (Fase 7, implementado)

Reverb 1.x solo registra el `user_id` de una conexión cuando entra en un canal `presence-*`, necesario para que `terminateUserConnections($userId)` cierre sockets revocados. Por eso `routes/channels.php` **rechaza explícitamente cualquier canal `private-`**:

- **`presence-App.Models.User.{id}`**: notificaciones persistentes, `.permissions.updated` (`PermissionsUpdated`), `.session.revoked` (`SessionRevoked`, solo escalares sin `SerializesModels`) y `.trabajo.actualizado` (`TrabajoActualizado`).
- **`presence-academico.estado`**: `.academico.estado.actualizado` (`EstadoAcademicoActualizado`), autorizado a cuentas activas con permisos de notas o periodos/lapsos.
- **`SessionRevocation` + `TerminateUserConnections`**: al suspender, dar de baja, cerrar sesiones, hacer logout o cambiar/restablecer contraseña, emite `.session.revoked` tras commit y encola `TerminateUserConnections` (cola `events`, retraso **3 s**).
- **`config/reverb.php` endurecido**: `rate_limiting.enabled => true` (`60/60 s`) y `allowed_origins` restringido fuera de `local`/`testing` al host de `APP_URL` (o `REVERB_ALLOWED_ORIGINS`).

## Probar notificaciones y WebSockets en desarrollo

El comando `php artisan notifications:test` permite encolar cualquiera de las notificaciones persistentes o eventos broadcast puros sin ejecutar el flujo real:

```bash
# Listar todos los tipos disponibles y su canal
docker compose exec app php artisan notifications:test --list

# Enviar notificación por defecto (comunicado_publicado) por correo, cédula/usuario o ID
docker compose exec app php artisan notifications:test usuario@ejemplo.com

# Enviar un tipo específico de notificación
docker compose exec app php artisan notifications:test 12345678 --type=pago_verificado

# Despachar eventos broadcast puros
docker compose exec app php artisan notifications:test 12345678 --type=permissions_updated
docker compose exec app php artisan notifications:test --type=academico_estado
```

Todo sale por la cola `events`, por lo que requiere los servicios `worker` y `reverb` activos para verlo en el navegador. El comando está bloqueado fuera de `local`/`testing` salvo que se indique `--force`.

## Web Push (Fase 9, implementado)

- Payload mínimo (`GedureNotification::toWebPush()`): `title`, `body`, `icon` (`/icon-192.png`), `badge` (`/badge-96.png`), `tag` = `type()`, `data` = `{id, type, url}` y opción `TTL = 86400`. Nunca incluye el `data()` de dominio: se ve en la pantalla bloqueada.
- Paquete `laravel-notification-channels/webpush` `^13.0` (`13.0.1`) con **`App\Providers\WebPushServiceProvider`** (registrado después del provider del paquete en `bootstrap/providers.php`), que instancia `GuzzleHttp\Client` directamente con `config('webpush.client_options')` (`timeout: 5`, `connect_timeout: 3`, `allow_redirects: false`) para evitar que `PendingRequest::buildClient()` de Laravel ≥ 13.13 descarte dichas opciones.
- Tabla `push_subscriptions` y modelo propio `App\Models\Auth\PushSubscription` (`MAX_PER_USER = 10`): `endpoint` de longitud `PushSubscription::ENDPOINT_MAX_LENGTH` (`1024`, `charset('ascii')`, único) y FK `personal_access_token_id` → `personal_access_tokens.id` (`cascadeOnDelete`). `User::routeNotificationForWebPush()` solo devuelve suscripciones de cuentas activas con token vigente (`PersonalAccessToken::isActiveSession()`) y endpoint permitido por `PushEndpoint::allows()`.
- Rutas en `routes/api/webpush.api.php` dentro de `auth.full` con `throttle:webpush` (20/min por usuario o IP): `POST /api/v1/webpush/subscribe` y `POST /api/v1/webpush/unsubscribe`. El `endpoint` se valida con `App\Rules\PushEndpoint` (solo `https`, sin credenciales ni puertos distintos de `443`, y hosts en `config('webpush.allowed_hosts')`: FCM, Mozilla, WNS y Apple).
- La clave pública se entrega al frontend en `webpush_server` de login/2FA/relogin (`null` si el token es temporal `2fa_required` o si faltan claves VAPID).
- Variables de entorno: `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY` (se generan una vez con `php artisan webpush:vapid`; al cambiarlas hay que reiniciar `worker`). Aisladas vacías en `phpunit.xml`.
- El catch-all de la SPA (`routes/web.php`) excluye `gedure-sw.js` y `site.webmanifest` (`404` real si faltan) y ambos `Caddyfile` sirven `/gedure-sw.js` con `Cache-Control: no-cache`.
