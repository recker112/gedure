# Notificaciones y Web Push

> **Estado:** notificaciones persistentes y tiempo real con Reverb **implementados en la Fase 7** ([fase-7-comunicacion.md](../fases/fase-7-comunicacion.md)). **Web Push y PWA** se implementan en la **Fase 9** (la última) ([roadmap](../roadmap.md)). Las notificaciones son un registro permanente del usuario; el Web Push será un canal más.

## Canales y clase base (Fase 7, implementado)

- Notificaciones de Laravel con canales `database` (registro y contador de no leídas) y `broadcast` (Reverb, tiempo real). `WebPushChannel` se conectará en la Fase 9 mediante el método `webPush(): bool` (`true` por defecto) cuando existan claves VAPID.
- Clase base abstracta `App\Notifications\GedureNotification`: `ShouldQueue` + `$afterCommit = true`, `type()` estable en `snake_case` (un `type` publicado no se cambia), `title()`/`body()` en texto plano, `data()` variable y `url()` relativa interna opcional.
- Cola `events` para todos los canales: `viaQueues()` asigna `QueueName::Events->value` a `database` y `broadcast`, y `toBroadcast()` devuelve `BroadcastMessage::onQueue(QueueName::Events->value)`.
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

## Web Push (Fase 9, pendiente)

- El payload del push será mínimo: `title`, `body`, `icon`, `badge`, `tag` = `type()` y `data` = `{id, type, url}`, `TTL` 86400. Nunca el `data()` de dominio: se ve en la pantalla bloqueada.
- Paquete `laravel-notification-channels/webpush` (VAPID); modelo propio `PushSubscription` que añade `personal_access_token_id` (FK con `cascadeOnDelete`): al revocar la sesión, la suscripción de ese navegador desaparece sin código extra. `routeNotificationForWebPush()` devuelve solo suscripciones de sesiones activas.
- Tabla `push_subscriptions`. Máximo 10 por usuario (se borran las más antiguas).
- Rutas en el grupo `auth.full`, con `throttle:webpush` (20/min): `POST /api/v1/webpush/subscribe` (`{endpoint, keys: {p256dh, auth}, contentEncoding?}`) y `POST /api/v1/webpush/unsubscribe` (`{endpoint}`). El `endpoint` se valida solo `https` y contra una lista de hosts (FCM, Mozilla, WNS, Apple).
- La clave pública se entregará al frontend en el campo `webpush_server` de la respuesta de login/2FA/relogin (`null` si no hay VAPID).
- Variables de entorno: `VAPID_SUBJECT` (`mailto:` o URL), `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`; se generan una vez con `php artisan webpush:vapid`, se reenvían a `app` y `worker` en el compose y, al cambiarlas, hay que reiniciar el `worker` (las suscripciones con otra clave dejan de valer).
- El catch-all de la SPA debe excluir el service worker, para que un archivo ausente dé 404 y no el HTML.
