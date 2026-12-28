# Fase 8 · Preselección (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-8--preselección).

## 1. Objetivo y alcance

Gestionar el proceso completo de **pre-inscripción (preselección) de nuevos ingresos** para **Educación Primaria (`1.º–6.º grado`)** y **Educación Media Técnica (`1.º–6.º año`)** en las menciones activas (**Telemática**, **Administración**, **Contabilidad**), integrándose de forma nativa con **Usuarios** (Fase 1), **Estructura académica** (Fase 2) y **Notificaciones/Reverb** (Fase 7).

| Dentro de la fase 8 | Fuera (fase en la que llega / fuera de alcance) |
|---|---|
| **Convocatorias de preselección** vinculadas a un `PeriodoEscolar` (`borrador` o `activo`), con fechas opcionales, descripción e instrucciones en Markdown seguro y configuración de grados habilitados y cupos (`convocatorias_preseleccion`, `convocatoria_cupos`). | **Web Push** (VAPID, `WebPushChannel`) y **PWA instalable** (`gedure-sw.js`, `site.webmanifest`) — **Fase 9 (Web Push y PWA)**. |
| **Formulario público `/preseleccion`** (con `throttle:preseleccion` y campo honeypot `website`, sin CAPTCHA) y **consulta de estado `/preseleccion/consultar`** (`POST` con `codigo` + cédula del representante, `throttle:preseleccion.consulta`). | **Subida anónima de archivos o recaudos** en el formulario público (los recaudos se detallan en las instrucciones de la convocatoria para consignación presencial en la entrevista o inscripción). |
| **Módulo administrativo `modules/preseleccion/` (`/gedure/preseleccion`):** gestión de convocatorias y bandeja de solicitudes con filtros, contadores y cupos, exportación `.xlsx` en streaming (OpenSpout), edición de datos antes de resolver, transiciones de estado (`pendiente`, `en_revision`, `citado`, `lista_espera`, `aceptada`, `rechazada`, `cancelada`) y citas de entrevista por correo. | **Cobro de aranceles en línea** o pasarelas externas (los cobros se gestionan en Finanzas/Pagos tras formalizar el ingreso). |
| **Aceptación atómica (`AceptarSolicitudService`):** crea o reutiliza el representante (`User` con rol `representante`), crea el `Estudiante` vinculado como `principal = true`, opcionalmente crea la `Inscripcion` en una sección activa del grado/periodo, encola `SolicitudAceptadaMail` y guarda trazabilidad (`representante_user_id`, `estudiante_id`, `inscripcion_id`). | **Evaluaciones diagnósticas en línea.** |
| **Notificación persistente + Reverb (`preseleccion_recibida`, cola `events`)** dirigida a usuarios con permiso `preseleccion.solicitud.revisar` (registrada también en `notifications:test` y `frontend/src/notifications/registry.jsx`). | |
| **Integración en la web pública:** enlace `Preselección` en `navItems.js` y franja CTA condicional en `HomePage.jsx` cuando hay una convocatoria abierta aceptando postulaciones. | |

---

## 2. Convenciones técnicas e invariantes

### 2.1 Convocatoria única abierta

- Solo puede existir **como máximo una convocatoria en estado `abierta`** a la vez (`422` al intentar abrir una segunda).
- `POST /publico/preseleccion/solicitudes` exige:
  1. Convocatoria en estado `abierta`.
  2. Grado habilitado en `convocatoria_cupos` (`activo = true`).
  3. Fecha actual en `SCHOOL_TIMEZONE` (`America/Caracas`) dentro de `[fecha_inicio, fecha_fin]` cuando esas fechas estén definidas.

### 2.2 Anti-enumeración y anti-spam sin CAPTCHA

- El formulario público **nunca revela** si una cédula o correo ya pertenece a un usuario o estudiante existente.
- Limitadores de tasa dedicados en `AppServiceProvider` (clave solo por IP del cliente):
  - `throttle:preseleccion`: `5` peticiones/minuto y `20` peticiones/hora por IP.
  - `throttle:preseleccion.consulta`: `15` peticiones/minuto por IP.
- Campo honeypot oculto (`website`), igual que `/contactanos`: si llega con algún valor, no se guarda la solicitud ni se encolan correos ni notificaciones.
- La consulta pública de estado se expone exclusivamente por **`POST`** (nunca `GET` con la cédula en query string) y responde `404` genérico cuando el código y la cédula no coinciden.

### 2.3 Cédula del aspirante y anti-duplicado

- La cédula se normaliza con `Cedula::normalizar` y se valida con `Cedula(Estudiante::CEDULA_MAX_DIGITOS)` (hasta 12 dígitos, incluyendo cédula escolar).
- En el **formulario público**: es **obligatoria en Media Técnica** y **opcional en Primaria** (en 1.er grado muchas familias aún no disponen de la cédula escolar).
- En el acto de **aceptar**: la cédula del aspirante es **siempre obligatoria** (el revisor puede completarla o ajustarla en el panel de aceptación) y debe ser única frente a `estudiantes.cedula`.
- Cuando se proporciona en el formulario público, se impide registrar dos solicitudes en estado activo (`pendiente`, `en_revision`, `citado`, `lista_espera`) para la misma cédula dentro de la misma convocatoria.

### 2.4 Cupos por grado

- `cupos` es `unsignedSmallInteger nullable` (`null` significa **sin límite**).
- Al aceptar una solicitud, si `cupos !== null && aceptadas >= cupos`, la operación responde `422` salvo que el revisor indique explícitamente `forzar_cupo = true` (quedando constancia en `observaciones_internas`).

### 2.5 Reutilización de enums y normalización de Fase 1

Se reutilizan directamente los enums y helpers existentes de Usuarios:
- `Nacionalidad`, `Sexo`, `Lateralidad`, `Sector`, `TipoVivienda`, `Zona`, `CondicionVivienda`, `Parentesco`.
- `Cedula::normalizar`, `Telefono::normalizar`, `Direccion::normalizar`.

### 2.6 Zonas horarias, Markdown y superficies UI

- Los `timestamps` (`cita_at`, `resuelta_at`, `created_at`, `updated_at`) se almacenan en **`UTC`** y en el frontend se formatean exclusivamente con `src/components/utils/dates.js` (`dayjs.js` para pickers y parseo).
- `descripcion` e `instrucciones` admiten Markdown básico seguro renderizado con `MarkdownView` / `MarkdownEditor` (sin `dangerouslySetInnerHTML`).
- Superficies según [diseno-ui.md](../guias/diseno-ui.md):
  - **`ResponsivePanel` (`*Panel.jsx`):** `ConvocatoriaPanel`, `SolicitudDetallePanel`, `AceptarSolicitudPanel` (cabecera y pie fijo con `bgcolor: "background.paper"`, cuerpo desplazable sobre `background.default`).
  - **`ResponsiveDialog` (`variant="sheet"`):** `CitarSolicitudDialog`, `RechazarSolicitudDialog`, `CambiarEstadoDialog` (nunca `fullScreen` en módulos).
  - **`ConfirmDialog`:** abrir, cerrar o eliminar convocatorias y solicitudes.
  - **Formularios:** `FormProvider` + `InputHook` / `{ DateHook }` (sin `<input type="date">` nativos y pasando siempre `setError` a las mutaciones).
  - **Listados y móvil:** tablas editoriales + `PaginationBar`, `minmax(0, 1fr)`, `minWidth: 0`, `overflowWrap: "anywhere"` y `<Tabs variant="scrollable">` seguros en 375 px.

---

## 3. Modelo de datos

Modelos bajo el namespace `App\Models\Preseleccion\` y enums en `App\Enums\Preseleccion\`:
- `EstadoConvocatoria`: `borrador` | `abierta` | `cerrada`.
- `EstadoSolicitud`: `pendiente` | `en_revision` | `citado` | `lista_espera` | `aceptada` | `rechazada` | `cancelada`.

Todas las tablas se declaran con `#[Table]` explícito y usan `restrictOnDelete()` en llaves foráneas académicas.

### 3.1 `convocatorias_preseleccion` (`Preseleccion\Convocatoria`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`) | Periodo en estado `borrador` o `activo`. |
| `titulo` | `string(180)` | Nombre visible en web y panel. |
| `descripcion` | `text`, nullable | Presentación en Markdown seguro. |
| `instrucciones` | `text`, nullable | Recaudos e indicaciones en Markdown seguro. |
| `estado` | `string(20)`, default `borrador`, index | Enum `EstadoConvocatoria`. |
| `fecha_inicio` | `date`, nullable | Inicio de recepción (opcional). |
| `fecha_fin` | `date`, nullable | Cierre de recepción (opcional). |
| `creado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `actualizado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `timestamps` | | |

### 3.2 `convocatoria_cupos` (`Preseleccion\ConvocatoriaCupo`)

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `convocatoria_id` | `foreignId` → `convocatorias_preseleccion` (`cascadeOnDelete`) | |
| `grado_id` | `foreignId` → `grados` (`restrictOnDelete`) | Grado o año ofertado. |
| `cupos` | `unsignedSmallInteger`, nullable | `null` = sin límite. |
| `activo` | `boolean`, default `true` | Si se muestra y acepta postulaciones. |
| `timestamps` | | `UNIQUE (convocatoria_id, grado_id)`. |

### 3.3 `solicitudes_preseleccion` (`Preseleccion\SolicitudPreseleccion`)

| Grupo | Columna | Tipo / restricción | Notas |
|---|---|---|---|
| Identificación | `id` | `id` | |
| | `codigo` | `string(20)`, `UNIQUE` | Correlativo legible (ej. `PRE-2026-0001`). |
| | `convocatoria_id` | `foreignId` → `convocatorias_preseleccion` (`restrictOnDelete`) | |
| | `grado_id` | `foreignId` → `grados` (`restrictOnDelete`) | |
| Aspirante | `aspirante_nacionalidad` | `char(1)`, default `V` | Enum `Nacionalidad`. |
| | `aspirante_cedula` | `string(15)`, nullable, index | Obligatoria en Media Técnica y al aceptar. |
| | `aspirante_nombres` | `string(100)` | |
| | `aspirante_apellidos` | `string(100)` | |
| | `aspirante_fecha_nacimiento` | `date` | |
| | `aspirante_sexo` | `char(1)` | Enum `Sexo`. |
| | `aspirante_estado_nacimiento` | `string(30)`, nullable | |
| | `aspirante_lugar_nacimiento` | `string(150)`, nullable | |
| | `aspirante_lateralidad` | `string(12)`, nullable | Enum `Lateralidad`. |
| | `aspirante_direccion` | `string(255)`, nullable | |
| | `aspirante_sector` | `string(20)`, nullable | Enum `Sector`. |
| | `aspirante_tipo_vivienda` | `string(20)`, nullable | Enum `TipoVivienda`. |
| | `aspirante_zona` | `string(10)`, nullable | Enum `Zona`. |
| | `aspirante_condicion_vivienda` | `string(20)`, nullable | Enum `CondicionVivienda`. |
| | `plantel_procedencia` | `string(180)`, nullable | |
| | `ultimo_grado_cursado` | `string(80)`, nullable | |
| | `observaciones_postulante` | `text`, nullable | |
| Representante | `representante_cedula` | `string(15)`, index | Usada como `username` al aceptar. |
| | `representante_nombre` | `string(255)` | |
| | `representante_email` | `string(255)`, index | |
| | `representante_telefono` | `string(25)` | |
| | `representante_sexo` | `char(1)`, nullable | Enum `Sexo`. |
| | `representante_direccion` | `string(255)`, nullable | |
| | `parentesco` | `string(20)` | Enum `Parentesco`. |
| Revisión y resolución | `estado` | `string(20)`, default `pendiente`, index | Enum `EstadoSolicitud`. |
| | `cita_at` | `timestamp`, nullable | Fecha/hora de entrevista (`UTC`). |
| | `cita_lugar` | `string(180)`, nullable | |
| | `cita_notas` | `text`, nullable | |
| | `mensaje_representante` | `text`, nullable | Visible en la consulta pública y correos. |
| | `observaciones_internas` | `text`, nullable | Solo visible para administración. |
| | `revisado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| | `resuelta_at` | `timestamp`, nullable | |
| | `representante_user_id` | `foreignId` → `users` (`nullOnDelete`), nullable | Cuenta creada o reutilizada al aceptar. |
| | `estudiante_id` | `foreignId` → `estudiantes` (`nullOnDelete`), nullable | Estudiante creado al aceptar. |
| | `inscripcion_id` | `foreignId` → `inscripciones` (`nullOnDelete`), nullable | Inscripción opcional creada al aceptar. |
| | `timestamps` / `softDeletes` | | |

Índices compuestos: `(convocatoria_id, estado)`, `(convocatoria_id, grado_id, estado)` y `(representante_cedula, codigo)`.

---

## 4. Permisos y roles

5 permisos nuevos en `App\Enums\Permission` (catálogo total: 68 → **73 permisos**), asignados por defecto al rol `admin` en `PermissionsSeeder`. `owner` pasa todo por `Gate::before`.

| Módulo | Permiso | Qué autoriza | Rol por defecto |
|---|---|---|---|
| `preseleccion` | `preseleccion.convocatoria.show` | Listar y ver convocatorias, grados ofertados y resumen de cupos. | `admin` |
| `preseleccion` | `preseleccion.convocatoria.update` | Crear, editar, abrir, cerrar y eliminar convocatorias y sus cupos. | `admin` |
| `preseleccion` | `preseleccion.solicitud.show` | Listar, ver, filtrar y exportar a Excel las solicitudes recibidas. | `admin` |
| `preseleccion` | `preseleccion.solicitud.revisar` | Editar datos de solicitudes, cambiar estado, citar entrevistas, rechazar, eliminar y recibir notificaciones de nuevas solicitudes. | `admin` |
| `preseleccion` | `preseleccion.solicitud.aceptar` | Ejecutar la aceptación atómica (alta de usuario representante, estudiante e inscripción opcional). | `admin` |

**Por qué separar `revisar` y `aceptar`:** `revisar` habilita la gestión operativa diaria (filtrar expedientes, agendar citas, poner en lista de espera o rechazar), mientras que `aceptar` ejecuta altas reales en `users`, `estudiantes` e `inscripciones`. Separarlos permite delegar la atención inicial de postulaciones sin conceder facultades de creación de cuentas ni matrícula.

---

## 5. Endpoints de la API (`/api/v1`)

### 5.1 Públicos (`routes/api/publico.api.php`, sin autenticación)

| Método y ruta | Limitación / regla | Descripción |
|---|---|---|
| `GET /publico/preseleccion/activa` | — | Devuelve la convocatoria abierta y sus grados/planes activos si acepta postulaciones (sin exponer datos sensibles ni conteos internos exactos). |
| `POST /publico/preseleccion/solicitudes` | `throttle:preseleccion` + honeypot `website` | Registra la solicitud, devuelve `{ codigo }`, encola `SolicitudRecibidaMail` y notifica `preseleccion_recibida`. |
| `POST /publico/preseleccion/consultar` | `throttle:preseleccion.consulta` | Busca por `{ codigo, representante_cedula }` y devuelve estado, grado, cita y `mensaje_representante` (`404` genérico si no coincide). |

### 5.2 Administración (`routes/api/preseleccion/*.api.php`, `auth.full` + permisos `preseleccion.*`)

Todas las rutas privadas deben registrarse en `tests/Datasets/RutasPrivadas.php`.

#### Convocatorias

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /preseleccion/convocatorias` | `preseleccion.convocatoria.show` | Listado paginado con estado, periodo y totales de solicitudes/cupos. |
| `GET /preseleccion/convocatorias/{convocatoria}` | `preseleccion.convocatoria.show` | Detalle completo con configuración de cupos por grado y conteos por estado. |
| `POST /preseleccion/convocatorias` | `preseleccion.convocatoria.update` | Crea una convocatoria en `borrador` con sus `cupos` por grado. |
| `PUT /preseleccion/convocatorias/{convocatoria}` | `preseleccion.convocatoria.update` | Actualiza metadatos, fechas, textos Markdown y cupos por grado. |
| `POST /preseleccion/convocatorias/{convocatoria}/abrir` | `preseleccion.convocatoria.update` | Abre la convocatoria (`422` si ya hay otra abierta o no tiene grados activos). |
| `POST /preseleccion/convocatorias/{convocatoria}/cerrar` | `preseleccion.convocatoria.update` | Cierra la convocatoria (deja de aceptar solicitudes públicas). |
| `DELETE /preseleccion/convocatorias/{convocatoria}` | `preseleccion.convocatoria.update` | Elimina una convocatoria sin solicitudes asociadas (`422` si ya tiene registros). |

#### Solicitudes

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /preseleccion/solicitudes` | `preseleccion.solicitud.show` | Bandeja paginada (`convocatoria_id`, `grado_id`, `estado`, `search`, `per_page`) con resumen de contadores. |
| `GET /preseleccion/solicitudes/exportar` | `preseleccion.solicitud.show` | Exportación `.xlsx` en streaming (OpenSpout) respetando los filtros activos. |
| `GET /preseleccion/solicitudes/{solicitud}` | `preseleccion.solicitud.show` | Detalle completo + bloque `coincidencias` (posible representante o estudiante existente), `secciones_disponibles` y `cupo_info`. |
| `PATCH /preseleccion/solicitudes/{solicitud}` | `preseleccion.solicitud.revisar` | Corrige datos del aspirante, representante o `observaciones_internas` antes de resolver. |
| `POST /preseleccion/solicitudes/{solicitud}/estado` | `preseleccion.solicitud.revisar` | Cambia estado no terminal (`pendiente`, `en_revision`, `lista_espera`, `cancelada`). Acepta `enviar_correo` opcional (por defecto `false`) para encolar `SolicitudEstadoActualizadoMail`. |
| `POST /preseleccion/solicitudes/{solicitud}/citar` | `preseleccion.solicitud.revisar` | Fija `cita_at`, `cita_lugar`, `cita_notas` y `mensaje_representante`, pasa a `citado` y encola `SolicitudCitadaMail`. |
| `POST /preseleccion/solicitudes/{solicitud}/aceptar` | `preseleccion.solicitud.aceptar` | Ejecuta `AceptarSolicitudService` (transacción atómica con soporte de `aspirante_cedula`, `seccion_id`, `enviar_activacion` y `forzar_cupo`). |
| `POST /preseleccion/solicitudes/{solicitud}/rechazar` | `preseleccion.solicitud.revisar` | Pasa a `rechazada` con `mensaje_representante` obligatorio y `enviar_correo` opcional (por defecto `true`) para encolar `SolicitudRechazadaMail`. |
| `DELETE /preseleccion/solicitudes/{solicitud}` | `preseleccion.solicitud.revisar` | Baja lógica de la solicitud (`422` si ya está `aceptada`). |

---

## 6. Aceptación atómica, correos y notificaciones

### 6.1 `AceptarSolicitudService`

Ejecutado dentro de `DB::transaction` con `lockForUpdate()` sobre `SolicitudPreseleccion` y `ConvocatoriaCupo`:

1. Exigir estado no terminal (`422` si ya está `aceptada`, `rechazada` o `cancelada`).
2. Exigir y validar `aspirante_cedula` (tomada de la solicitud o enviada en el payload de aceptación) y comprobar que no exista en `estudiantes.cedula` (`422`).
3. Verificar cupo del grado: si `cupos !== null && aceptadas >= cupos && !forzar_cupo`, abortar con `422`. Si `forzar_cupo = true`, dejar nota explícita en `observaciones_internas`.
4. Resolver representante por `username = representante_cedula`:
   - Si existe y está de baja o suspendido → `422`.
   - Si existe y está activo → reutilizar; si no tenía el rol `representante`, asignarlo y registrar en `Bitacora`.
   - Si no existe → verificar que `representante_email` no choque con otra cuenta (`422`) y crearlo directamente con el patrón de `AplicadorFilaImportacion` (alta pendiente, asignación de `Role::Representante` vía `PermissionEvents::withoutEvents`, registro en `Bitacora` y enlace de activación vía `ActivacionService` en cola `high` si `enviar_activacion = true`). Así se permite delegar `preseleccion.solicitud.aceptar` sin chocar con `GrantGuard`.
5. Crear `Estudiante` vía `EstudianteService::crear`, vinculado al representante resuelto con `principal = true` y el `parentesco` registrado.
6. Si llega `seccion_id`: validar que la sección pertenezca al `periodo_escolar_id` de la convocatoria y al `grado_id` de la solicitud y esté `activa`, e inscribir vía `InscripcionService::inscribirEnBloque` (abortando toda la transacción con `422` si falla).
7. Actualizar la solicitud con `estado = aceptada`, `revisado_por`, `resuelta_at = now()`, `representante_user_id`, `estudiante_id` e `inscripcion_id`.
8. Encolar `SolicitudAceptadaMail` (`emails`, `afterCommit()`).

### 6.2 Correos (`App\Mail\Preseleccion\`)

Todos se encolan en **`emails`** con `afterCommit()`:

| Mailable | Disparador | Contenido principal |
|---|---|---|
| `SolicitudRecibidaMail` | `POST /publico/preseleccion/solicitudes` | Confirmación de recepción con `codigo`, grado solicitado y enlace a `/preseleccion/consultar`. |
| `SolicitudEstadoActualizadoMail` | `POST /preseleccion/solicitudes/{id}/estado` (si `enviar_correo = true`, desmarcado por defecto) | Aviso del nuevo estado, `mensaje_representante` si existe (nunca `observaciones_internas`) y enlace a `/preseleccion/consultar`. |
| `SolicitudCitadaMail` | `POST /preseleccion/solicitudes/{id}/citar` | Fecha/hora de entrevista (en `SCHOOL_TIMEZONE`), lugar, notas y recaudos/indicaciones. |
| `SolicitudAceptadaMail` | `AceptarSolicitudService` | Confirmación de admisión, grado (y sección si aplica) e indicación de que recibirá o ya posee acceso en Gedure. |
| `SolicitudRechazadaMail` | `POST /preseleccion/solicitudes/{id}/rechazar` (si se marca notificar) | Notificación cordial del resultado y `mensaje_representante`. |

### 6.3 Notificación persistente y tiempo real

- **`SolicitudPreseleccionRecibidaNotification`** (extiende `GedureNotification`, cola `events`):
  - `type`: `'preseleccion_recibida'`.
  - Destinatarios: usuarios activos con permiso `preseleccion.solicitud.revisar`.
  - `url`: `'/gedure/preseleccion?solicitud={id}'` (alineada con la ruta `index` de Solicitudes).
- Registrada también en `App\Console\Commands\SendTestNotification` y en `frontend/src/notifications/registry.jsx`.
- **Preferencias de notificaciones por usuario:** `users.notification_preferences` (JSON nullable) gestionable desde `/gedure/cuenta` (`GET/PUT /api/v1/cuenta/notificaciones`) y filtrado centralizado en `GedureNotification::via()`, para silenciar avisos operativos (como `preseleccion_recibida`, `pago_reportado` o `soporte_creado`) por usuario sin afectar a los demás.
- **Conexión en tiempo real en toda la app:** `RealtimeBridge` y `EchoStatus` pasaron de `ContainerGedure` a `RootLayout` (montando `EchoStatus` solo con sesión completa) para mantener el WebSocket activo también en la landing y rutas públicas sin perder notificaciones hasta recargar.

---

## 7. Pantallas y arquitectura frontend (`modules/preseleccion/`)

### 7.1 Caché RTK Query e invalidación

- Nuevos `tagTypes` en `frontend/src/store/services/baseApi.js`: `"ConvocatoriaPreseleccion"`, `"SolicitudPreseleccion"`, `"PreseleccionPublica"`.
- Al aceptar una solicitud se invalidan: `"SolicitudPreseleccion"`, `"ConvocatoriaPreseleccion"`, `"Usuario"`, `"Estudiante"`, `"Inscripcion"`, `"Seccion"`.
- En `RealtimeBridge.jsx`, la llegada de una notificación con `type === "preseleccion_recibida"` invalida `"SolicitudPreseleccion"` y `"ConvocatoriaPreseleccion"`.

### 7.2 Rutas públicas (`publicRoutes` en `modules/preseleccion/routes.js`)

| Ruta | Pantalla | Descripción |
|---|---|---|
| `/preseleccion` | `PreseleccionPublicaPage` | Información de la convocatoria abierta (Markdown seguro), selector de grado/mención, formulario por secciones (`FormProvider` + `InputHook` + `{ DateHook }`), honeypot `website` y confirmación con código `PRE-...`. |
| `/preseleccion/consultar` | `ConsultarSolicitudPage` | Formulario `codigo` + cédula del representante (`POST`) y tarjeta de estado con cita o mensaje institucional. |

Además:
- Enlace `Preselección` en `frontend/src/components/menu/navItems.js`.
- Franja CTA condicional en `frontend/src/core/home/HomePage.jsx` visible únicamente cuando `GET /publico/preseleccion/activa` devuelve una convocatoria abierta.

### 7.3 Módulo administrativo (`modules/preseleccion/`, registrado en `apps/registry.js` y `apps/routes.js`)

| Entrada en menú | Ruta | Permiso(s) |
|---|---|---|
| Solicitudes | `/gedure/preseleccion` (`index`) | `preseleccion.solicitud.show` |
| Convocatorias | `/gedure/preseleccion/convocatorias` | `preseleccion.convocatoria.show` \| `preseleccion.convocatoria.update` |

Componentes principales:
- **`SolicitudesPage`:** filtros directos sobre `background.default`, resumen de contadores/cupos, tabla editorial + `PaginationBar`, botón de exportación `.xlsx` y apertura directa vía `?solicitud={id}`.
- **`SolicitudDetallePanel` (`ResponsivePanel`):** expediente completo (aspirante, representante, coincidencias detectadas en el sistema, historial/cita/trazabilidad) con edición previa a la resolución y accesos a las acciones.
- **`AceptarSolicitudPanel` (`ResponsivePanel`):** verificación/carga obligatoria de `aspirante_cedula`, aviso si el representante será creado o reutilizado, selector opcional de `seccion_id`, interruptor `enviar_activacion`, opción explícita `forzar_cupo` si el cupo está lleno y resumen final.
- **`CitarSolicitudDialog`**, **`RechazarSolicitudDialog`**, **`CambiarEstadoDialog`** (`ResponsiveDialog` con `variant="sheet"`).
- **`ConvocatoriasPage` y `ConvocatoriaPanel` (`ResponsivePanel`):** tabla editorial, alta/edición con fechas (`DateHook`), `MarkdownEditor` para descripción e instrucciones, matriz de grados y cupos, y `ConfirmDialog` para abrir/cerrar/eliminar.
- **`modules/preseleccion/tours.js`:** guía interactiva breve de gestión de convocatorias y revisión de solicitudes.
- Entrada `preseleccion_recibida` en `frontend/src/notifications/registry.jsx`.

---

## 8. Decisiones acordadas

1. **Sin subida de archivos en el formulario público:** los recaudos se consignan en presencial durante la entrevista o inscripción para evitar carga anónima de binarios sin autenticación.
2. **Cédula del aspirante opcional en Primaria y obligatoria en Media Técnica / al aceptar:** permite postular a ingresos de 1.er grado sin cédula escolar asignada, exigiendo completarla antes de crear el registro en `estudiantes`.
3. **Reutilización de representante existente sin filtrar estado en público:** el formulario público nunca indica si la cédula o correo ya existen; la coincidencia solo la ve el personal en `SolicitudDetallePanel` y `AceptarSolicitudService` reutiliza la cuenta activa.
4. **Inscripción en sección opcional al aceptar:** la aceptación puede crear solo representante + estudiante (dejando la asignación de sección para Académico) o completar la matrícula en el mismo paso si ya existe una sección activa.
5. **Separación de permisos `revisar` vs `aceptar`:** permite delegar la recepción, revisión y citas de entrevista sin otorgar permiso para dar de alta usuarios, estudiantes o inscripciones.
6. **Consulta pública por `POST` con `codigo` + cédula del representante:** protege los datos del aspirante evitando URLs indexables o logs con cédulas en query string.

---

## 9. Plan de PRs pequeños y revisables

Títulos con formato `[type(scope)]: título` según `.github/release.yml` (ver [codigo-commits-prs.md](../guias/codigo-commits-prs.md)).

| PR | Tipo / scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-8-preseleccion.md`). |
| **PR #1** | `[feat(preseleccion)]` | Permisos (68 → 73), enums, migraciones, modelos, CRUD/ciclo de vida de convocatorias y cupos, endpoints públicos (`/publico/preseleccion/*` con limitadores y honeypot), `SolicitudRecibidaMail`, notificación `SolicitudPreseleccionRecibidaNotification` (incluida en `notifications:test`), `RutasPrivadas.php` y tests Pest. |
| **PR #2** | `[feat(preseleccion)]` | Bandeja administrativa, edición, cambios de estado, citas (`SolicitudCitadaMail`), rechazo (`SolicitudRechazadaMail`), aceptación atómica (`AceptarSolicitudService` + `SolicitudAceptadaMail`), exportación `.xlsx` con OpenSpout y tests Pest. |
| **PR #3** | `[feat(front-preseleccion)]` | `tagTypes` en `baseApi.js`, API RTK Query del módulo, registro en `apps/registry.js` y `apps/routes.js`, pantallas públicas (`/preseleccion`, `/preseleccion/consultar`), enlace en `navItems.js`, CTA condicional en `HomePage.jsx` y tests Vitest. |
| **PR #4** | `[feat(front-preseleccion)]` | Pantallas administrativas (`SolicitudesPage`, `SolicitudDetallePanel`, `AceptarSolicitudPanel`, diálogos, `ConvocatoriasPage`, `ConvocatoriaPanel`), registro de notificación `preseleccion_recibida`, invalidación en `RealtimeBridge.jsx`, guía `tours.js` y tests Vitest. |
| **PR #5** | `[docs]` | Actualización de `roadmap.md`, `docs/README.md` y estado final de `docs/fases/fase-8-preseleccion.md` al cerrar la fase. |

**Ajustes integrados durante la fase:**
- Preferencias de notificaciones por usuario en `/gedure/cuenta` (`users.notification_preferences`, `NotificationPreferences`, `GedureNotification::via()`, `GET/PUT /api/v1/cuenta/notificaciones`).
- Notificación opcional por correo electrónico al cambiar el estado de una solicitud (`SolicitudEstadoActualizadoMail`, switch desmarcado por defecto en `CambiarEstadoDialog`).
- Montaje de `RealtimeBridge` y `EchoStatus` en `RootLayout` para conservar el WebSocket activo en rutas públicas con sesión iniciada (y corrección de `data-tour="preseleccion-tabla"` en `SolicitudesPage` cuando la bandeja está vacía).
