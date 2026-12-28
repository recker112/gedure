# Fase 7 · Comunicación (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-7--comunicación).

## 1. Objetivo y alcance

Dotar a Gedure de su capa completa de **comunicación institucional, tiempo real y acompañamiento al usuario**, reemplazando los datos fijos de `core/news/newsData.js`, el formulario simulado de `/contactanos` y los sondeos de 2 s de los trabajos en cola por flujos persistentes y eventos sobre **Laravel Reverb + Echo**.

| Dentro de la fase 7 | Fuera (fase en la que llega) |
|---|---|
| **Notificaciones persistentes y en tiempo real** (`GedureNotification`, tabla `notifications` con **`cursorPaginate()`**, Reverb + Echo sobre canales de presencia `presence-*`, campana en el panel, contador en Redux y registro por `type`). | **Web Push** (VAPID, `push_subscriptions`, `WebPushChannel`) y **PWA instalable** (`gedure-sw.js`, `site.webmanifest`, aviso de instalación) — **Fase 9 (Web Push y PWA)**. |
| **Permisos en caliente y revocación de sesiones en vivo:** `PermissionsUpdated` (migrado a `presence-App.Models.User.{id}`, conectado al slice `auth`), `SessionRevoked` + cierre de sockets desde el servidor (`TerminateUserConnections`) y endurecimiento de `config/reverb.php` (`rate_limiting` y `allowed_origins`). | **Pre-inscripción de nuevos ingresos** — **Fase 8 (Preselección)**. |
| **Eventos en vivo para trabajos en cola:** sustituir el sondeo cada 2 s en los 5 procesos activos (`ImportacionPage`, `BoletaLoteBanner`, `DocumentoEnColaBanner`, `LoteDeudaBanner`, `ConciliacionBanner`), manteniendo sondeo solo como respaldo si el socket está desconectado. | Chat bidireccional / mensajería directa profesor–representante o envío por WhatsApp/SMS — fuera del alcance de Gedure. |
| **Auditoría de caché RTK Query:** cierre de brechas de invalidación cruzada en `baseApi` + política clara de refresco automático vs aviso no destructivo para borradores en edición (`PlanillaLapsoPage`, `CuadernoPage`). | |
| **Noticias públicas y privadas:** web institucional (`/`, `/noticias`, `/noticias/:slug`) y cartelera interna del panel, con **portada + galería opcional (máx. 8 imágenes)** y **Markdown básico seguro**. | |
| **Comunicados con audiencia dirigida** (todos, por roles, plan de estudio, grado o secciones), creación exclusiva de administración con permiso dedicado, previsualización de destinatarios, envío en cola `events`, seguimiento de lectura y **correo opcional** (cola `emails`). | |
| **Bandeja unificada de soporte y contacto:** reportes internos desde `/gedure/ayuda` + conexión del formulario público `/contactanos` (`ContactForm.jsx`, con rate limit y campo honeypot, sin CAPTCHA). | |
| **Motor de guías (tours) con spotlight y versionado:** lógica pura filtrada por permisos y dispositivo sobre `[data-tour]`, carga diferida (`TourMount`), persistencia versionada en `user_tours` (el backend ignora el catálogo), arranque automático no intrusivo y repetición desde `/gedure/ayuda`. | |
| **Aviso visual de desconexión WebSocket (`EchoStatus`):** banner flotante discreto cuando se pierde la conexión en tiempo real (gracia de 5 s para evitar parpadeos) y confirmación breve de reconexión (3 s). | |
| **Sección Mi cuenta (`/gedure/cuenta`):** edición de datos personales/contacto (`username` y `email` de solo lectura), cambio de contraseña (revocando las demás sesiones + `PasswordChangedMail`), gestión de sesiones activas (`SessionRevocation`) y preferencias (apariencia y guías vistas, dejando listo el espacio para Web Push en Fase 9). | |

---

## 2. Convenciones técnicas e invariantes

### 2.1 Notificaciones (`App\Notifications\GedureNotification`)

Siguiendo [notificaciones.md](../backend/notificaciones.md):

- Clase base abstracta `GedureNotification extends Notification implements ShouldQueue` con `public bool $afterCommit = true`.
- Canales en fase 7: `['database', 'broadcast']` (la clase ya expone `webPush(): bool` con valor por defecto `true` para que la Fase 9 añada `WebPushChannel` sin tocar los subclases existentes).
- Cola **`events`** en todos los canales: `viaQueues()` asigna `QueueName::Events->value` tanto a `database` como a `broadcast`, y `toBroadcast()` devuelve `BroadcastMessage::onQueue(QueueName::Events->value)` para que ningún job interno caiga en `default`.
- **Canal de presencia:** `toBroadcast()` fija el `broadcastUserId` del destinatario y `broadcastOn()` devuelve `[new PresenceChannel('App.Models.User.'.$this->broadcastUserId)]` (sobrescribiendo el `PrivateChannel` por defecto de Laravel) para que Reverb registre el `user_id` de cada conexión y pueda cerrarla al revocar sesiones.
- Contrato estable:
  - `type(): string` en `snake_case` (un `type` publicado no se renombra).
  - `title()` y `body()` en texto plano (nunca HTML).
  - `url(): ?string` relativa interna de la SPA (ej. `/gedure/mis-finanzas?tab=pagos`).
  - `data(): array` estructurado y mínimo para renderizar enlaces o invalidar caché.

### 2.2 Paginación por cursor (`cursorPaginate()`)

- El feed de notificaciones (`GET /api/v1/notificaciones`) usa **`cursorPaginate()`** ordenado de forma determinista por **`created_at DESC, id DESC`**. Esto evita duplicados o saltos de fila mientras llegan nuevas notificaciones en vivo por Reverb.
- Las tablas administrativas y de consulta (noticias, comunicados, lecturas, reportes de soporte) conservan **`paginate()` + `PaginationBar`**, igual que el resto de Gedure.

### 2.3 Markdown básico seguro

- Los campos `noticias.contenido` y `comunicados.cuerpo` admiten un subconjunto acotado de Markdown: encabezados (`##`, `###`), **negritas**, *cursivas*, listas con viñetas/numeradas, citas (`>`) y enlaces `[texto](https://...)`.
- El frontend lo renderiza mediante un componente declarativo propio (`MarkdownView.jsx`) que transforma tokens a componentes MUI **sin `dangerouslySetInnerHTML`** y rechaza cualquier esquema de URL distinto de `http://`, `https://` o ruta relativa interna `/` (bloqueando `javascript:`, `data:`, etc.).

### 2.4 Imágenes de noticias en disco privado `local`

- **Portada:** `comunicacion/noticias/{noticia_id}/portada.{ext}`.
- **Galería:** `comunicacion/noticias/{noticia_id}/galeria/{uuid}.{ext}` (máximo **8 imágenes** por noticia).
- Validación estricta: MIME real (`image/jpeg`, `image/png`, `image/webp`), máximo **5 MB** por archivo.
- **Nunca se exponen por URL directa de `storage`:** se entregan mediante controlador autorizado con `X-Content-Type-Options: nosniff`:
  - `GET /publico/noticias/{slug}/portada` y `.../imagenes/{imagen}`: solo si `visibilidad = publica` y `estado = publicada` (`404` en caso contrario).
  - `GET /comunicacion/cartelera/noticias/{slug}/portada` y `.../imagenes/{imagen}`: solo si `estado = publicada` bajo `auth.full` (`404` en borrador/archivada).
  - `GET /comunicacion/noticias/{noticia}/portada` y `.../imagenes/{imagen}`: requiere `comunicacion.noticia.show`.
- Cambiar una noticia de `publica` a `privada` o a `archivada` revoca el acceso público a sus imágenes de inmediato.

### 2.5 Anti-spam en `/contactanos` sin CAPTCHA

- Rate limit dedicado `throttle:contacto` (`5` peticiones/minuto por IP).
- Campo honeypot oculto (`website`): si llega con algún valor, se descarta silenciosamente o se rechaza con `422` sin guardar registro ni encolar notificaciones.
- Validación estricta de longitudes máximas en el `FormRequest`.

### 2.6 Zonas horarias y fechas

- `timestamps` (`created_at`, `updated_at`, `read_at`, `publicada_at`, `leido_at`, `respondido_at`) se almacenan en **`UTC`**.
- Las fechas mostradas en el frontend se formatean exclusivamente con `src/components/utils/dates.js`; los filtros/inputs de fecha usan `DateInput` / `DateHook` de MUI X (nunca `<input type="date">`).

### 2.7 Superficies UI

Siguiendo la [guía de diseño UI y responsive](../guias/diseno-ui.md):

- **`ResponsivePanel` (`*Panel.jsx`):** editores de noticias y comunicados, detalle de reportes de soporte y cualquier formulario de **≥ 6 campos**, secciones o carga de archivos.
- **`ResponsiveDialog` (`variant="sheet"`):** acciones rápidas de **1–5 campos** (nunca `variant="fullScreen"` en módulos).
- **`ConfirmDialog`:** confirmaciones binarias (publicar, archivar, eliminar, leer todas).
- Nunca colocar `key={openKey}` en el `<ResponsivePanel>` o `<ResponsiveDialog>` externo; mantener la carcasa montada y mover `key={openKey}` al subcomponente interno para conservar la animación de entrada `Slide`.

---

## 3. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): tablas en español ASCII, `#[Table]` explícito y `restrictOnDelete()` donde corresponde. Modelos en `App\Models\Comunicacion\` y enums en `App\Enums\Comunicacion\`.

### 3.1 `notifications` (tabla estándar de Laravel)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `uuid` (PK) | Identificador único de la notificación. |
| `type` | `string` | FQCN de Laravel (el `type` de dominio en `snake_case` viaja dentro de `data.type`). |
| `notifiable_type` / `notifiable_id` | `morphs` | Polimórfico hacia `App\Models\User`. |
| `data` | `json` | `{ type, title, body, url, data }`. |
| `read_at` | `timestamp`, nullable | `null` = no leída. |
| `timestamps` | | Índice compuesto `(notifiable_type, notifiable_id, created_at, id)` para `cursorPaginate()`. |

### 3.2 `user_tours` (`App\Models\UserTour`)

Tabla dedicada para registrar las guías vistas por cada usuario. El backend no conoce el catálogo del frontend: solo valida y almacena `(tour_key, version, status)` con un tope defensivo de **300 filas por usuario**.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `user_id` | `foreignId` → `users` (`cascadeOnDelete`) | |
| `tour_key` | `string(80)` | Clave estable del catálogo de guías en el frontend. |
| `version` | `unsignedSmallInteger` | Última versión vista de esa guía. |
| `status` | `string(20)` | Enum `App\Enums\TourStatus`: `completed` \| `dismissed`. |
| `timestamps` | | `UNIQUE (user_id, tour_key)`. |

La respuesta de sesión (`login`, `2FA`, `relogin`) expone `tours` como mapa objeto JSON `{ [tour_key]: { version, status } }` (`{}` cuando está vacío) y `SessionUserResource` expone `unread_notifications_count` (`int`).

### 3.3 `noticias` (`Comunicacion\Noticia`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `titulo` | `string(180)` | |
| `slug` | `string(200)`, `UNIQUE` | Generado a partir del título, editable antes de publicar, único con sufijo numérico si colisiona. |
| `categoria` | `string(30)` | Enum `CategoriaNoticia`: `institucional` \| `media_tecnica` \| `pastoral` \| `academico` \| `centro_taller` \| `aviso`. |
| `visibilidad` | `string(20)` | Enum `VisibilidadNoticia`: `publica` \| `privada`. |
| `estado` | `string(20)` | Enum `EstadoPublicacion`: `borrador` \| `publicada` \| `archivada`. |
| `extracto` | `string(320)` | Resumen corto para tarjetas y metadatos. |
| `contenido` | `text` | Cuerpo en Markdown básico seguro. |
| `portada_ruta` | `string(255)`, nullable | Ruta en disco `local`. |
| `destacada` | `boolean`, default `false` | Priorizada en el bloque de inicio. |
| `publicada_at` | `timestamp`, nullable | Fecha efectiva de publicación. |
| `creado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `actualizado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `timestamps` / `softDeletes` | | |

### 3.4 `noticia_imagenes` (`Comunicacion\NoticiaImagen`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `noticia_id` | `foreignId` → `noticias` (`cascadeOnDelete`) | Máximo **8** imágenes por noticia (validado en servicio). |
| `ruta` | `string(255)` | Ruta privada en disco `local`. |
| `pie` | `string(180)`, nullable | Texto alternativo / pie de foto opcional. |
| `orden` | `unsignedTinyInteger`, default `0` | Posición en la galería. |
| `timestamps` | | |

### 3.5 `comunicados` (`Comunicacion\Comunicado`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `titulo` | `string(180)` | |
| `cuerpo` | `text` | Contenido en Markdown básico seguro. |
| `prioridad` | `string(20)` | Enum `PrioridadComunicado`: `normal` \| `importante` \| `urgente`. |
| `estado` | `string(20)` | Enum `EstadoComunicado`: `borrador` \| `enviando` \| `publicado` \| `archivado`. |
| `audiencia_tipo` | `string(20)` | Enum `TipoAudiencia`: `todos` \| `roles` \| `plan` \| `grado` \| `seccion`. |
| `audiencia_config` | `json`, nullable | Ej. `{ roles: ["profesor"] }`, `{ plan_id: 2, periodo_id: 1 }`, `{ grado_id: 5, periodo_id: 1 }`, `{ seccion_ids: [3, 4] }`. |
| `enviar_correo` | `boolean`, default `false` | Si es `true`, además de la notificación in-app encola `ComunicadoMail` (`emails`). |
| `total_destinatarios` | `unsignedInteger`, default `0` | Calculado al iniciar el envío. |
| `enviados_count` | `unsignedInteger`, default `0` | Incrementado por lote en `EnviarComunicado`. |
| `publicado_at` | `timestamp`, nullable | |
| `creado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `timestamps` / `softDeletes` | | |

### 3.6 `comunicado_lecturas` (`Comunicacion\ComunicadoLectura`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `comunicado_id` | `foreignId` → `comunicados` (`cascadeOnDelete`) | |
| `user_id` | `foreignId` → `users` (`cascadeOnDelete`) | |
| `leido_at` | `timestamp`, nullable | Se completa al abrir el comunicado en la cartelera. |
| `correo_enviado_at` | `timestamp`, nullable | Se registra si `enviar_correo = true`. |
| `created_at` | `timestamp` | `UNIQUE (comunicado_id, user_id)`. |

### 3.7 `reportes_soporte` (`Comunicacion\ReporteSoporte`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `codigo` | `string(20)`, `UNIQUE` | Correlativo legible (ej. `SOP-2026-0001`). |
| `origen` | `string(20)` | Enum `OrigenSoporte`: `panel` \| `contacto_web`. |
| `categoria` | `string(20)` | Enum `CategoriaSoporte`: `error` \| `duda` \| `sugerencia` \| `contacto`. |
| `asunto` | `string(120)` | |
| `mensaje` | `text` | |
| `ruta_origen` | `string(255)`, nullable | Ruta de la SPA desde la cual se reportó (solo `panel`). |
| `user_agent` | `string(255)`, nullable | Diagnóstico básico del navegador (solo `panel`). |
| `user_id` | `foreignId` → `users` (`nullOnDelete`), nullable | Presente si `origen = panel`. |
| `nombre_contacto` | `string(120)`, nullable | Presente si `origen = contacto_web`. |
| `email_contacto` | `string(150)`, nullable | Presente si `origen = contacto_web`. |
| `telefono_contacto` | `string(30)`, nullable | Opcional en `contacto_web`. |
| `estado` | `string(20)` | Enum `EstadoSoporte`: `abierto` \| `en_proceso` \| `resuelto` \| `cerrado`. |
| `respuesta` | `text`, nullable | Respuesta visible en `/gedure/ayuda` (y por correo opcional en `contacto_web`). |
| `atendido_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `respondido_at` | `timestamp`, nullable | |
| `timestamps` | | |

---

## 4. Permisos y roles

10 permisos nuevos en `App\Enums\Permission` (catálogo total: 58 → **68 permisos**), todos asignados al rol `admin` en `RoleSeeder`. `owner` pasa todo por `Gate::before`. `profesor` y `representante` acceden a notificaciones, cartelera propia, `/gedure/ayuda` y tours solo por estar autenticados en `auth.full`.

| Módulo | Permiso | Qué autoriza | Rol por defecto |
|---|---|---|---|
| `comunicacion` | `comunicacion.noticia.show` | Listar y ver todas las noticias (borradores, privadas y archivadas) y sus imágenes. | `admin` |
| `comunicacion` | `comunicacion.noticia.create` | Crear noticias en borrador. | `admin` |
| `comunicacion` | `comunicacion.noticia.update` | Editar, publicar, archivar y gestionar portada/galería de noticias. | `admin` |
| `comunicacion` | `comunicacion.noticia.destroy` | Eliminar (baja lógica) noticias. | `admin` |
| `comunicacion` | `comunicacion.comunicado.show` | Listar y ver comunicados, audiencia estimada y seguimiento de lecturas. | `admin` |
| `comunicacion` | `comunicacion.comunicado.create` | Crear borradores de comunicados. | `admin` |
| `comunicacion` | `comunicacion.comunicado.update` | Editar borradores, enviar/publicar y archivar comunicados. | `admin` |
| `comunicacion` | `comunicacion.comunicado.destroy` | Eliminar (baja lógica) comunicados en borrador o archivados. | `admin` |
| `comunicacion` | `comunicacion.soporte.show` | Listar y ver la bandeja unificada de soporte y contacto web. | `admin` |
| `comunicacion` | `comunicacion.soporte.update` | Cambiar estado y responder reportes de soporte/contacto. | `admin` |

---

## 5. Endpoints de la API (`/api/v1`)

### 5.1 Públicos (sin autenticación)

| Método y ruta | Limitación / regla | Descripción |
|---|---|---|
| `GET /publico/noticias` | — | Noticias `publica` + `publicada` paginadas (`search`, `categoria`, `destacadas`, `per_page`). |
| `GET /publico/noticias/{slug}` | — | Detalle público de la noticia con metadatos de galería (`404` si es privada/borrador/archivada). |
| `GET /publico/noticias/{slug}/portada` | — | Entrega privada controlada de la portada (`nosniff`). |
| `GET /publico/noticias/{slug}/imagenes/{imagen}` | — | Entrega privada controlada de una foto de galería (`nosniff`). |
| `POST /publico/contacto` | `throttle:contacto` (5/min) + honeypot `website` | Registra un `ReporteSoporte` con `origen = contacto_web` y notifica a soporte. |

### 5.2 Usuario autenticado (`auth.full`, sin permiso adicional)

| Método y ruta | Descripción |
|---|---|
| `GET /notificaciones` | Feed personal con **`cursorPaginate()`** (`cursor`, `solo_no_leidas`, `per_page`). |
| `GET /notificaciones/no-leidas` | Contador `{ unread_count }`. |
| `POST /notificaciones/{id}/leer` | Marca una notificación propia como leída (`404` si no pertenece al usuario). |
| `POST /notificaciones/leer-todas` | Marca todas las notificaciones propias no leídas. |
| `GET /comunicacion/cartelera/noticias` | Noticias `publicada` (públicas y privadas) paginadas (`search`, `categoria`, `per_page`). |
| `GET /comunicacion/cartelera/noticias/{slug}` | Detalle de noticia publicada para usuarios del panel. |
| `GET /comunicacion/cartelera/noticias/{slug}/portada` | Portada de noticia publicada (`nosniff`). |
| `GET /comunicacion/cartelera/noticias/{slug}/imagenes/{imagen}` | Imagen de galería de noticia publicada (`nosniff`). |
| `GET /comunicacion/cartelera/comunicados` | Comunicados publicados dirigidos al usuario actual (paginado, incluye `leido_at`). |
| `GET /comunicacion/cartelera/comunicados/{comunicado}` | Detalle del comunicado dirigido al usuario (`404` si no es destinatario) y marca `leido_at`. |
| `GET /ayuda/reportes` | Historial paginado de reportes de soporte creados por el usuario actual. |
| `POST /ayuda/reportes` | Crea un `ReporteSoporte` con `origen = panel` (captura `ruta_origen` y `user_agent`). |
| `GET /cuenta/perfil` | Devuelve los datos de la cuenta del usuario autenticado (`name`, `username`, `email`, `telefono`, `direccion`, `sexo`, `password_changed_at`, `last_login_at`, `roles`). |
| `PUT /cuenta/perfil` | Actualiza `name`, `telefono`, `direccion` y `sexo` (`username` y `email` son de solo lectura y los gestiona administración). |
| `PUT /cuenta/password` | Valida `current_password` + `password` confirmada, actualiza `password_changed_at`, revoca las demás sesiones con `SessionRevocation::revoked(..., all: false, reason: 'password_changed')`, encola `PasswordChangedMail` (`emails`) y registra en `Bitacora`. |
| `GET /cuenta/sesiones` | Lista los tokens activos definitivos del usuario (`id`, `name`, `last_used_at`, `created_at`, `expires_at`, `actual: bool`). |
| `DELETE /cuenta/sesiones/{token}` | Revoca otra sesión específica (`404` si es ajena, `422` si es la actual) e invoca `SessionRevocation::revoked(..., reason: 'other')`. |
| `DELETE /cuenta/sesiones` | Revoca todas las demás sesiones activas excepto la actual e invoca `SessionRevocation::revoked(..., reason: 'others')`. |
| `PUT /cuenta/tours` | Guarda en bloque las guías vistas (`{ tours: [{ key, version, status }] }`, upsert por `(user_id, tour_key)`, tope 300) y devuelve el mapa actualizado. |
| `DELETE /cuenta/tours` | Borra todas las guías vistas del usuario para permitir relanzar el arranque automático. |

### 5.3 Administración (`auth.full` + permisos `comunicacion.*`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /comunicacion/noticias` | `comunicacion.noticia.show` | Listado paginado (`search`, `categoria`, `visibilidad`, `estado`). |
| `GET /comunicacion/noticias/{noticia}` | `comunicacion.noticia.show` | Detalle completo incluyendo galería ordenada. |
| `POST /comunicacion/noticias` | `comunicacion.noticia.create` | Crea una noticia en `borrador`. |
| `PUT /comunicacion/noticias/{noticia}` | `comunicacion.noticia.update` | Actualiza título, slug (si borrador), categoría, visibilidad, extracto, contenido y `destacada`. |
| `DELETE /comunicacion/noticias/{noticia}` | `comunicacion.noticia.destroy` | Baja lógica de la noticia. |
| `POST /comunicacion/noticias/{noticia}/publicar` | `comunicacion.noticia.update` | Publica la noticia (`publicada_at = now()` si era `null`). |
| `POST /comunicacion/noticias/{noticia}/archivar` | `comunicacion.noticia.update` | Archiva la noticia (deja de ser visible en web/cartelera). |
| `POST /comunicacion/noticias/{noticia}/portada` | `comunicacion.noticia.update` | Sube o reemplaza la portada (`multipart/form-data`, máx. 5 MB). |
| `DELETE /comunicacion/noticias/{noticia}/portada` | `comunicacion.noticia.update` | Elimina la portada. |
| `GET /comunicacion/noticias/{noticia}/portada` | `comunicacion.noticia.show` | Entrega privada de portada (cualquier estado). |
| `POST /comunicacion/noticias/{noticia}/imagenes` | `comunicacion.noticia.update` | Sube una imagen a la galería (máx. 8 por noticia, 5 MB). |
| `PATCH /comunicacion/noticias/{noticia}/imagenes/orden` | `comunicacion.noticia.update` | Reordena imágenes y actualiza `pie`. |
| `DELETE /comunicacion/noticias/{noticia}/imagenes/{imagen}` | `comunicacion.noticia.update` | Elimina una imagen de la galería y su archivo. |
| `GET /comunicacion/noticias/{noticia}/imagenes/{imagen}` | `comunicacion.noticia.show` | Entrega privada de imagen de galería (cualquier estado). |
| `GET /comunicacion/comunicados` | `comunicacion.comunicado.show` | Listado paginado (`search`, `estado`, `prioridad`, `audiencia_tipo`). |
| `GET /comunicacion/comunicados/{comunicado}` | `comunicacion.comunicado.show` | Detalle del comunicado con resumen de envíos y lecturas. |
| `POST /comunicacion/comunicados` | `comunicacion.comunicado.create` | Crea un borrador de comunicado. |
| `PUT /comunicacion/comunicados/{comunicado}` | `comunicacion.comunicado.update` | Edita un comunicado en `borrador`. |
| `DELETE /comunicacion/comunicados/{comunicado}` | `comunicacion.comunicado.destroy` | Baja lógica (solo `borrador` o `archivado`). |
| `POST /comunicacion/comunicados/preview-audiencia` | `comunicacion.comunicado.create` \| `comunicacion.comunicado.update` | Cuenta destinatarios únicos estimados y devuelve muestra de nombres. |
| `POST /comunicacion/comunicados/{comunicado}/publicar` | `comunicacion.comunicado.update` | Pasa a `enviando` y despacha **`EnviarComunicado`** en cola `events` (`202`). |
| `POST /comunicacion/comunicados/{comunicado}/archivar` | `comunicacion.comunicado.update` | Archiva un comunicado publicado. |
| `GET /comunicacion/comunicados/{comunicado}/lecturas` | `comunicacion.comunicado.show` | Seguimiento paginado de destinatarios (`estado=leido\|pendiente`, `search`). |
| `GET /comunicacion/soporte` | `comunicacion.soporte.show` | Bandeja unificada paginada (`origen`, `categoria`, `estado`, `search`). |
| `GET /comunicacion/soporte/{reporte}` | `comunicacion.soporte.show` | Detalle del reporte/contacto con contexto diagnóstico. |
| `PATCH /comunicacion/soporte/{reporte}` | `comunicacion.soporte.update` | Actualiza `estado` y `respuesta` (con `enviar_correo` opcional si `origen = contacto_web`). |

---

## 6. Eventos en tiempo real (Reverb + Echo) y catálogo de notificaciones

### 6.1 Canales en `routes/channels.php` y revocación de sesiones en vivo

Reverb 1.x **solo registra el `user_id` de una conexión cuando entra en un canal de presencia (`presence-*`)** a partir del `channel_data` firmado por `/api/broadcasting/auth`, y no implementa `pusher:signin`. Si un socket se suscribiera únicamente a un canal `private-*`, `terminateUserConnections($userId)` no podría cerrarlo y una sesión revocada seguiría recibiendo eventos hasta recargar la página.

Por eso todos los canales de Gedure son de **presencia** y `routes/channels.php` **rechaza explícitamente cualquier variante `private-`** (`if (! str_starts_with((string) request()->input('channel_name'), 'presence-')) return false;`):

- **`presence-App.Models.User.{id}`** *(migrado desde `private-`)*:
  - Autorizado solo si `channel_name` empieza por `presence-` y `(int) $user->id === (int) $id`; devuelve `['id' => $user->id]`.
  - Notificaciones persistentes (`channel.notification(...)`).
  - `.permissions.updated` *(`PermissionsUpdated`, migrado a `PresenceChannel`)*: refresca `permissions`, `roles` e `is_owner` en el slice `auth`.
  - `.session.revoked` *(nuevo `App\Events\Auth\SessionRevoked`, `PresenceChannel`, solo escalares sin `SerializesModels` porque una cuenta con baja lógica no se puede restaurar en el worker)*: payload `{ all, token_ids, reason }`.
  - `.trabajo.actualizado` *(nuevo `App\Events\Comunicacion\TrabajoActualizado`, `PresenceChannel`)*: notifica avance o finalización de `importacion`, `boleta_lote`, `documento_oficial`, `deuda_lote`, `conciliacion_bancaria` y `comunicado`. Payload: `{ tipo, id, estado, resumen }`.
- **`presence-academico.estado`** *(nuevo)*:
  - Autorizado solo si `channel_name` empieza por `presence-`, la cuenta no está suspendida y tiene acceso a `notas.nota.show`, `notas.nota.update`, `academico.periodo.show` o `academico.lapso.abrir`/`cerrar`; devuelve `['id' => $user->id]`.
  - `.academico.estado.actualizado` *(nuevo `App\Events\Academico\EstadoAcademicoActualizado`, `PresenceChannel`)*: emitido al abrir/cerrar carga de notas o activar/cerrar lapsos/periodos. Payload: `{ periodo_id, lapso_id, accion }`.
- **Cierre de sockets desde el servidor (`SessionRevocation` + `TerminateUserConnections`):**
  - Al suspender, dar de baja, cerrar sesiones, hacer logout o cambiar/restablecer contraseña, `SessionRevocation::revoked()` despacha tras el commit:
    1. `SessionRevoked` (`.session.revoked`) por `presence-App.Models.User.{id}` para que el cliente cierre sesión al instante si su token está afectado.
    2. El job `TerminateUserConnections` (cola `events`, retraso de **3 s** para dejar llegar antes el evento) que invoca `$broadcaster->getPusher()->terminateUserConnections((string) $userId)`. Las sesiones aún válidas se reconectan solas y reautorizan; las revocadas reciben `401` en `/api/broadcasting/auth`.

### 6.2 Transporte y seguridad de Reverb

- **Producción:** Caddy ya realiza `reverse_proxy /app* reverb:8080`.
- **Desarrollo:** añadir proxy WebSocket `/app` (`ws: true`) hacia `apiProxyTarget` en `frontend/vite.config.js` (igual que `/api`).
- **Endurecimiento de `backend/config/reverb.php`:**
  - `rate_limiting.enabled => true` por defecto (`max_attempts => 60`, `decay_seconds => 60`, `terminate_on_limit => false`).
  - `allowed_origins` restringido fuera de `local`/`testing` al host de `APP_URL` (o la lista `REVERB_ALLOWED_ORIGINS` separada por comas).
- **Cliente Echo en el frontend:** dependencias `laravel-echo` y `pusher-js` cargadas mediante **`import()` dinámico** dentro de `RealtimeBridge` (no engordan el bundle inicial de las rutas públicas ni del login), suscribiéndose con **`echo.join(...)`** (que en Echo soporta `.notification()` y `.listen()` sobre canales de presencia).
- **Autenticación del socket:** `POST /api/broadcasting/auth` con `Authorization: Bearer <apiKey>` (ya configurado en `bootstrap/app.php` con `auth.full`).

### 6.3 Catálogo de notificaciones (`GedureNotification`)

| `type` | Disparador | Destinatarios | Cola | `url` destino |
|---|---|---|---|---|
| `comunicado_publicado` | Job `EnviarComunicado` | Audiencia resuelta al ejecutar | `events` | `/gedure/cartelera?comunicado={id}` |
| `boleta_publicada` | Publicación individual o masiva en `BoletaService` | Representantes vinculados (sin duplicados) | `events` | `/gedure/mis-estudiantes/{estudiante_id}?tab=boletas` |
| `pago_reportado` | `POST /mis-finanzas/pagos` | Usuarios con `finanzas.pago.verificar` | `events` | `/gedure/finanzas/pagos?tab=pagos&pago={id}` |
| `pago_verificado` | Verificación automática o manual en `PagoAcreditacionService` | Representante dueño del pago | `events` | `/gedure/mis-finanzas?tab=pagos` |
| `pago_rechazado` | Rechazo manual en `PagoAdminService` | Representante dueño del pago | `events` | `/gedure/mis-finanzas?tab=pagos` |
| `deuda_creada` | Deuda individual o **consolidada por representante** al finalizar `GenerarLoteDeudas` (evita spam en lotes) | Representante principal responsable | `events` | `/gedure/mis-finanzas` |
| `trabajo_finalizado` | Fin o fallo de importación, lote de boletas, Resumen Final, lote de deudas o conciliación bancaria | Usuario que lanzó el trabajo | `events` | Ruta del módulo/recurso correspondiente |
| `soporte_creado` | Nuevo reporte interno (`/ayuda/reportes`) o contacto web (`/publico/contacto`) | Usuarios con `comunicacion.soporte.update` | `events` | `/gedure/comunicacion/soporte?reporte={id}` |
| `soporte_respondido` | Respuesta administrativa a un reporte `origen = panel` | Autor del reporte | `events` | `/gedure/ayuda?reporte={id}` |

### 6.4 Job `EnviarComunicado` (cola `events`)

1. Marca el comunicado como `enviando` y resuelve los destinatarios únicos activos según `audiencia_tipo` y `audiencia_config` (incluyendo representantes vinculados a estudiantes inscritos cuando aplica por `plan`, `grado` o `seccion`).
2. Recorre destinatarios con **`chunkById(200)`**:
   - Ejecuta `insertOrIgnore` en `comunicado_lecturas`.
   - Envía `ComunicadoPublicadoNotification` (cola `events`).
   - Si `enviar_correo = true` y el usuario tiene correo válido, encola `ComunicadoMail` en **`emails`** (`#[Queue(QueueName::Emails)]`) y registra `correo_enviado_at`.
   - Actualiza `enviados_count` y emite `TrabajoActualizado`.
3. Al concluir, marca el comunicado como `publicado` y emite `TrabajoActualizado` + `trabajo_finalizado` al autor.

---

## 7. Auditoría de caché RTK Query y reemplazo de sondeos

### 7.1 Nuevos `tagTypes` en `frontend/src/store/services/baseApi.js`

Añadir: `"Notificacion"`, `"Noticia"`, `"NoticiaPublica"`, `"Comunicado"`, `"Cartelera"`, `"Soporte"`, `"Cuenta"`, `"Sesion"`.

### 7.2 Brechas detectadas en módulos existentes (a corregir en PR #2)

1. **Finanzas → Boletas / Mis estudiantes:** `storeDeuda`, `abonarDeuda`, `anularDeuda`, `exonerarDeuda`, `storeLoteDeuda` y `updateConfiguracion` deben invalidar también **`"Boleta"`** y **`"MisEstudiantes"`**, porque la morosidad y sus reglas afectan la retención de boletas.
2. **Vínculos estudiante–representante → Portales:** `vincularRepresentante`, `desvincularRepresentante` y `updateVinculo` deben invalidar **`"MisEstudiantes"`** y **`"MisFinanzas"`**.
3. **Notas → Boletas:** `saveNotasLapso`, `corregirNotaLapso`, `corregirNotaEnPlanilla`, `saveRevisionFinal`, `saveFinalPrimaria` y `volcarCuadernoLapso` deben invalidar **`"Boleta"`**, ya que las boletas generadas pasan a estado `desactualizada`.
4. **Ciclo de vida académico → Notas / Boletas:** `abrirCargaLapso`, `cerrarCargaLapso`, `activarLapso`, `cerrarLapso`, `activarPeriodo` y `cerrarPeriodo` deben invalidar **`{ type: "Nota", id: "PANEL" }`** y **`"Boleta"`**.

### 7.3 Política de sincronización remota vía Reverb

| Evento | Comportamiento en el cliente | Motivo |
|---|---|---|
| `.permissions.updated` | Actualiza `auth` slice en caliente (`updateUserData`). | Mantiene menús y acciones acordes a los permisos reales sin recargar. |
| `.session.revoked` | Compara el id numérico del token actual (prefijo antes de `\|` de `apiKey`) con `token_ids` (o si `all === true`) y ejecuta `logoutApp` de inmediato con aviso según `reason`. | Expulsa al instante una sesión suspendida, dada de baja o cerrada aunque no haya peticiones HTTP pendientes. |
| `.trabajo.actualizado` | Invalida el tag del trabajo específico y, cuando pasa a estado terminal, sus listas derivadas (`Importacion`, `Boleta`, `DocumentoOficial`, `DeudaLote`, `Deuda`, `ConciliacionBancaria`, `MovimientoBancario`, `PagoReportado`, `Comunicado`). | Sustituye el polling de 2 s sin pérdida de consistencia. |
| `channel.notification` | Incrementa `unreadCount`, inserta/invalida `Notificacion`, muestra toast de Sonner e invalida tags de **solo lectura** afectados (`MisFinanzas`, `MisPagos`, `MisEstudiantes`, `Cartelera`, `Soporte`, `PagoReportado`). | Mantiene al día vistas informativas sin afectar formularios. |
| `.academico.estado.actualizado` | Invalida `Periodo`, `Seccion`, `Nota` (`PANEL`) y `Boleta`. En **`PlanillaLapsoPage`** y **`CuadernoPage`**, si existen **cambios locales sin guardar**, **NO sobrescribe el borrador**: muestra un banner `Alert` informativo (*«El estado de carga del lapso cambió; guarda o recarga para ver el estado actual»*). | Evita pérdida accidental de calificaciones digitadas por el docente. |

### 7.4 Reemplazo del sondeo de 2 s en los 5 banners de cola

Hook compartido `useRealtimeConnected()` (lee `state.realtime.status === "connected"`):

- `ImportacionPage.jsx`
- `BoletaLoteBanner.jsx`
- `DocumentoEnColaBanner.jsx`
- `LoteDeudaBanner.jsx`
- `ConciliacionBanner.jsx`

Cuando Reverb está **conectado**, los 5 pasan `pollingInterval: 0` y reaccionan a `.trabajo.actualizado`. Cuando está **desconectado o reconectando**, activan automáticamente respaldo con `pollingInterval: 4000`.

---

## 8. Pantallas, navegación y componentes frontend

### 8.1 Carcasa del panel (`ContainerGedure`, `PanelAppBar`, `AccountMenu`, `PanelDrawer`)

- **`RealtimeBridge`:** componente sin UI montado dentro de `ContainerGedure` cuando hay sesión completa; gestiona la conexión de Echo, el ciclo de vida de suscripciones y el cierre limpio al hacer logout.
- **`EchoStatus`:** aviso flotante montado en `ContainerGedure` que observa `realtime.status`. Tras **5 s** de gracia (`GRACE = 5000`) ante una caída real (`unavailable`/`failed` o desconexión posterior a haber conectado una vez), muestra *«Sin conexión en tiempo real. Reintentando...»*; al reconectar (solo si el aviso llegó a mostrarse) cambia a *«Conexión restablecida»* y se oculta a los **3 s** (`RESTORED = 3000`).
- **Slice `realtime` (`src/store/reducers/realtime/realtimeReducer.js`):** estado global ligero con `{ status: "idle" | "connecting" | "connected" | "disconnected", unreadCount: 0, lastAcademicEvent: null }`.
- **`NotificationsBell`:** campana con badge de `unreadCount` en `PanelAppBar` (visible tanto en escritorio como en móvil). Abre un panel adaptable (`Popover` en escritorio / hoja inferior en móvil) con:
  - Lista paginada por cursor (`build.infiniteQuery` + botón **Cargar más**).
  - Filtro **Solo no leídas** y botón **Marcar todas como leídas**.
  - Registro `src/notifications/registry.jsx` por `type` (icono, color de paleta, navegación al hacer clic; un `type` desconocido se renderiza con `title` y `body` del backend).
- **Accesos en `AccountMenu` y `PanelDrawer`:** enlace **Mi cuenta** (`/gedure/cuenta`) y enlace **Ayuda y soporte** (`/gedure/ayuda`) en `AccountMenu` (además del pie de `PanelDrawer` para Ayuda).
- **Cartelera en `PanelHome`:** bloque editorial con últimos comunicados recibidos (badge de no leído y prioridad) y últimas noticias publicadas, con enlace **Ver cartelera** (`/gedure/cartelera`).

### 8.2 Web institucional pública

- `HomePage.jsx`, `NewsPage.jsx` y `NewsShowPage.jsx`: consumen `/api/v1/publico/noticias` (reemplazando `core/news/newsData.js`), mostrando portada, **`MarkdownView`** y galería con visor ampliado.
- `ContactForm.jsx`: conectado a `POST /api/v1/publico/contacto` con campo honeypot `website`, validación en servidor y confirmación con código de seguimiento (`SOP-...`).

### 8.3 Nuevo módulo administrativo `modules/comunicacion/` (`/gedure/comunicacion`)

| Entrada en menú | Ruta | Permiso(s) |
|---|---|---|
| Comunicados | `/gedure/comunicacion` (`index`) | `comunicacion.comunicado.show` \| `comunicacion.comunicado.create` \| `comunicacion.comunicado.update` |
| Noticias | `/gedure/comunicacion/noticias` | `comunicacion.noticia.show` \| `comunicacion.noticia.create` \| `comunicacion.noticia.update` |
| Soporte | `/gedure/comunicacion/soporte` | `comunicacion.soporte.show` \| `comunicacion.soporte.update` |

- **`ComunicadosPage`:** tabla editorial + `PaginationBar`, `ComunicadoPanel` (`ResponsivePanel` con selector de audiencia, botón **Calcular destinatarios**, editor Markdown con vista previa, switch *Enviar también por correo*), `ComunicadoLecturasPanel` (progreso y tabla de lecturas) y `ConfirmDialog` para publicar/archivar/eliminar.
- **`NoticiasPage`:** tabla editorial + `PaginationBar`, `NoticiaPanel` (`ResponsivePanel` con metadatos, visibilidad pública/privada, switch *Destacada*, editor Markdown con vista previa, subida de portada y galería arrastrar/reordenar hasta 8 fotos).
- **`SoportePage`:** bandeja unificada con filtros por origen (`panel` / `contacto_web`), categoría y estado, `SoporteDetallePanel` (`ResponsivePanel` con contexto diagnóstico, selector de estado, campo de respuesta y opción de envío por correo para contactos web).

### 8.4 Cartelera, Ayuda y motor de guías (`user_tours` + spotlight)

- **`CarteleraPage` (`/gedure/cartelera`):** pestañas **Comunicados** (lectura con marcado automático) y **Noticias** (públicas + privadas con portada, galería y `MarkdownView`).
- **`AyudaPage` (`/gedure/ayuda`):** formulario de reporte de error/duda/sugerencia (captura `ruta_origen` automáticamente), lista paginada de reportes propios con estado y respuesta administrativa, y sección **Guías interactivas** (listado de guías disponibles según permisos con estado vista/pendiente, botón para lanzar cualquiera y botón para reiniciar todas).
- **Motor de guías (adaptado a Gedure, cero dependencias extra):**
  - **Lógica pura y catálogo:** `src/tours/tourEngine.js` (filtrado por permisos vía `useCanAccess`, targets diferenciados `{ desktop, mobile }`, versionado incremental `since` para mostrar solo pasos nuevos al ampliar una guía y herencia de `route`) y `src/tours/registry.js`.
  - **Estado y arranque:** slice `tour` (`seen`, `active`, vaciado en `logoutApp`), `useAutoTours()` en `ContainerGedure` (espera navegación en reposo + **600 ms**, nunca arranca si hay un modal abierto `.MuiModal-root:not(.MuiModal-hidden)` y soporta `?tour=<key>`), y `TourMount` con `lazy()` + `TourBoundary` (`ErrorBoundary`) para no cargar el motor visual hasta que se inicia una guía.
  - **Motor visual:** `TourHost` (espera rutas *lazy* y targets `[data-tour]` con salto seguro si no aparecen, y restaura el foco al cerrar), `TourSpotlight` (hueco iluminado + bloqueadores de clic con soporte `interactive`), `TourCard` (accesible por teclado: `Esc` omite, Anterior/Siguiente/Finalizar) y `scrollTargetIntoView` (consciente de la barra inferior móvil y `prefers-reduced-motion`).
  - **Catálogo inicial (3–5 pasos cortos por rol):** guías de bienvenida y uso básico para representante, profesor y administración, con atributos `data-tour` en el panel y sus módulos principales.

### 8.5 Mi cuenta (`/gedure/cuenta`)

Ruta reservada en `apps/registry.js` (`RESERVED_KEYS`), implementada en `core/cuenta/CuentaPage.jsx` con 3 pestañas desplazables (navegación lateral en escritorio / pestañas en móvil):

1. **Perfil:** datos informativos de solo lectura (`username` y `email`) y formulario editable (`name`, `telefono`, `direccion`, `sexo`).
2. **Seguridad:** cambio de contraseña (`PasswordForm`, revocando las demás sesiones) y listado de sesiones activas (`SesionesSection`: indicador de sesión actual, botón **Cerrar sesión** por cada otra sesión y **Cerrar las demás sesiones** con `ConfirmDialog`).
3. **Preferencias:** selector de apariencia (`AppearancePanel`), resumen/reinicio de guías interactivas y espacio reservado para el interruptor de notificaciones Web Push (Fase 9).

---

## 9. Decisiones acordadas

1. **Comunicados:** creación exclusiva de **administración** con permiso dedicado (`comunicacion.comunicado.*`), notificación in-app siempre en cola `events` y **correo opcional** por casilla en cola `emails`.
2. **Noticias públicas y privadas:** **portada opcional + galería (máx. 8 fotos)** almacenadas en disco privado `local` (servidas por controlador según visibilidad/estado) y cuerpo en **Markdown básico seguro** sin `dangerouslySetInnerHTML`.
3. **Soporte y contacto unificados:** `/contactanos` (`POST /publico/contacto`, con `throttle:contacto` y honeypot, sin CAPTCHA) y los reportes internos de `/gedure/ayuda` comparten la tabla `reportes_soporte` y la misma bandeja administrativa.
4. **Notificaciones automáticas integrales:** se conectan a la campana/Reverb los 9 eventos del sistema (comunicados, boletas publicadas, pagos reportados/verificados/rechazados, deudas creadas —consolidadas en lotes—, trabajos finalizados y soporte creado/respondido).
5. **Paginación y tiempo real:** `cursorPaginate()` exclusivamente para el feed vivo de notificaciones; `paginate()` + `PaginationBar` para todas las tablas. Reverb sustituye el sondeo de 2 s de los 5 procesos en cola, dejando sondeo cada 4 s como respaldo si se pierde la conexión.
6. **Seguridad de Reverb con canales de presencia (`presence-*`):** todos los canales autenticados (`presence-App.Models.User.{id}` y `presence-academico.estado`) usan `PresenceChannel` y rechazan explícitamente `private-`, para que Reverb 1.x registre el `user_id` de cada socket y `TerminateUserConnections` pueda cerrarlo al revocar sesiones. Se complementa con `SessionRevoked` (`.session.revoked`), `rate_limiting` activo y `allowed_origins` restringido en `config/reverb.php`, más carga dinámica (`import()`) de `laravel-echo` y `pusher-js`.
7. **Aviso de conexión (`EchoStatus`) y Mi cuenta (`/gedure/cuenta`):** `EchoStatus` alerta de caídas reales del WebSocket (gracia de 5 s, aviso de reconexión de 3 s). `/gedure/cuenta` se entrega en esta fase con `username` y `email` de solo lectura (evita secuestro del 2FA sin verificación extra), cambio de contraseña y gestión de sesiones activas conectados a `SessionRevocation`, además de preferencias listas para albergar Web Push en Fase 9.
8. **Frontera con Fase 9:** `WebPushChannel`, suscripciones VAPID, service worker y PWA permanecen en la **Fase 9**.

---

## 10. Plan de PRs pequeños y revisables

Títulos con formato `[type(scope)]: título` según `.github/release.yml` (ver [codigo-commits-prs.md](../guias/codigo-commits-prs.md)).

| PR | Tipo / scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-7-comunicacion.md`). |
| **PR #1** | `[feat(notificaciones)]` | Migración `notifications` (con índice para cursor) + tabla `user_tours` (con enum `TourStatus` y `tours` en la respuesta de sesión), migración de `routes/channels.php` y `PermissionsUpdated` a `PresenceChannel` (rechazando `private-`, actualizando `BroadcastAuthTest`, `RutasPrivadas` y `PermissionsUpdatedTest`), `SessionRevoked` + `TerminateUserConnections` + `SessionRevocation` (conectado a suspensión, baja, cierre de sesiones, logout y cambio/restablecimiento de contraseña), endurecimiento de `config/reverb.php` (`rate_limiting` y `allowed_origins`), clase base `GedureNotification` (`PresenceChannel`), endpoints `/notificaciones` (`cursorPaginate()`, no leídas, leer, leer todas), `TrabajoActualizado`, canal `presence-academico.estado`, `EstadoAcademicoActualizado`, conexión de los 9 disparadores en servicios/jobs existentes y tests Pest. |
| **PR #2** | `[feat(realtime)]` | `laravel-echo` + `pusher-js` con `import()` dinámico, proxy `/app` en Vite, slice `realtime`, `RealtimeBridge` (`echo.join(...)` + `.permissions.updated` + `.session.revoked` + `.trabajo.actualizado` + `.academico.estado.actualizado`), **`EchoStatus`** (gracia 5 s / restablecida 3 s con tests de timers), `NotificationsBell` (`infiniteQuery` + `notifications/registry.jsx`), reemplazo de sondeo 2 s en los 5 banners (respaldo 4 s), cierre de las 4 brechas de caché RTK Query y banner no destructivo en `PlanillaLapsoPage`/`CuadernoPage` + tests Vitest. |
| **PR #3** | `[feat(comunicacion)]` | Permisos (58 → 68), enums, migraciones y modelos de `noticias`, `noticia_imagenes`, `comunicados`, `comunicado_lecturas` y `reportes_soporte`, CRUD completo de **noticias** (portada/galería privada máx. 8), endpoints públicos (`/publico/noticias`) y cartelera + tests Pest. |
| **PR #4** | `[feat(comunicacion)]` | Backend de **comunicados** (resolución de audiencia, preview, job `EnviarComunicado` en cola `events` + `ComunicadoMail` opcional en `emails`, lecturas), **soporte unificado** (`/publico/contacto` con `throttle:contacto` + honeypot, `/ayuda/reportes`, bandeja administrativa), endpoints de **guías** (`PUT /cuenta/tours`, `DELETE /cuenta/tours`, tope 300) y endpoints de **Mi cuenta** (`GET/PUT /cuenta/perfil`, `PUT /cuenta/password`, `GET/DELETE /cuenta/sesiones`) + tests Pest. |
| **PR #5** | `[feat(front-web)]` | `MarkdownView` seguro, conexión de `HomePage`, `NewsPage` y `NewsShowPage` a `/publico/noticias` (con galería) y `ContactForm` a `/publico/contacto` (retirando `newsData.js`) + tests Vitest. |
| **PR #6** | `[feat(front-comunicacion)]` | Módulo `modules/comunicacion/` (*Comunicados*, *Noticias*, *Soporte* con `ResponsivePanel` y `PaginationBar`), `CarteleraPage` + bloque en `PanelHome`, `AyudaPage`, **motor de guías completo** (`tourEngine`, `TourHost`, `TourSpotlight`, `TourCard`, `TourMount`, `TourBoundary`, `useAutoTours`, slice `tour`, catálogo inicial de guías con `data-tour`) y etiquetas en `permissionLabels.js` + tests Vitest. |
| **PR #7** | `[feat(front-cuenta)]` | Sección **Mi cuenta** (`core/cuenta/CuentaPage.jsx`: *Perfil*, *Seguridad* con cambio de contraseña y sesiones activas, *Preferencias* con apariencia y guías + enlace en `AccountMenu`) + tests Vitest. |
| **PR #8** | `[docs]` | Actualización de `docs/backend/{permisos,api,colas,notificaciones}.md`, `docs/frontend/{permisos,notificaciones}.md`, `docs/fases/fase-7-comunicacion.md`, `docs/roadmap.md`, `docs/README.md` y `README.md` + verificación completa. |
