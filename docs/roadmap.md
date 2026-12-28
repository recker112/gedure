# Hoja de ruta de Gedure

Plan acordado para la reescritura. Gedure **arranca de cero el próximo año escolar**: no se migran datos del sistema actual. Se conservan todas las funciones del Gedure anterior (v5.3.0: boletas, notificaciones en tiempo real, gestión de usuarios y permisos, exportación de estudiantes a Excel, noticias públicas y privadas, recuperación de contraseña, verificación de pagos, mensualidades e inscripciones automáticas, transferencia de saldo entre cuentas, tasa del BCV, avisos de errores) y se añaden muchas más.

## Método de trabajo por fase

1. **Documento de diseño corto** (`docs/fases/fase-N-<nombre>.md`; la fase 1 en [fases/fase-1-usuarios.md](fases/fase-1-usuarios.md)): modelo de datos, endpoints y pantallas. **Lo aprueba el usuario** antes de escribir código.
2. **Backend con tests** (Pest), siguiendo [backend/](backend/arquitectura.md).
3. **Frontend** (módulo en `src/modules/<m>/`, con tests), siguiendo [frontend/](frontend/arquitectura.md).
4. **PRs pequeños y revisables** (un recurso o un flujo por PR) contra `next`.

**Transversal:** **no hay stack de pruebas ni staging en vps-candelaria**. Todo se prueba en el stack local (el `docker-compose` de este repositorio). La app se despliega en vps-candelaria **solo cuando esté lista para producción** (imagen de GHCR tras Nginx Proxy Manager, MariaDB propia).

## Roles (decididos)

`owner`, `admin`, `profesor`, `representante`. **No hay rol de coordinación ni de estudiante.** Lo que haría coordinación (abrir/cerrar lapsos, bloquear notas, publicar boletas) lo hacen admin/owner por permisos. Los **estudiantes no inician sesión**: son registros vinculados a uno o más representantes, que ven sus datos. Detalle en [backend/permisos.md](backend/permisos.md).

## Fases

### Fase 0 · Base (hecha)

- Convenciones (estos documentos) aprobadas.
- Roles y permisos: `spatie/laravel-permission`, `Permission`/`Role` enums, `permissions:sync`, `Gate::before` para owner, `permissions`/`roles`/`is_owner` en la sesión, render 403 de spatie.
- Frontend (hecho): `useCanAccess`, `AuthProtect` con permisos, `/gedure/no-perm`, registro de módulos (`apps/registry.js`, `apps/routes.js`, `moduleRoute`, `modules/_plantilla`) y **una sola API base de RTK Query** (`baseApi`) a la que cada módulo inyecta sus endpoints.
- Carcasa del panel (hecho): `ContainerGedure` con AppBar, Drawer desde el registro de módulos y menú de cuenta; el placeholder se retiró.
- CI de tests en PR (Pest, Vitest, build): hecho (`.github/workflows/check_*.yml`; corren solo en PR a `master`: `next` es rama de integración pura, decidido).

### Fase 1 · Usuarios (hecha)

Diseño detallado en [fases/fase-1-usuarios.md](fases/fase-1-usuarios.md).

- Usuarios con roles `owner`, `admin`, `profesor`, `representante`: alta y activación por enlace (`/auth/activar/:token`), edición con borrador, suspensión/reactivación, baja/restauración, cierre de sesiones, roles y permisos con `GrantGuard` y asignación en bloque ([frontend/permisos.md](frontend/permisos.md)).
- **Estudiantes como registros** (no usuarios) con sus datos personales y su **asignación a uno o más representantes** (vínculo N:M, parentesco y representante principal único).
- Módulo propio **`mis-estudiantes`** (`/gedure/mis-estudiantes`) para que cada representante consulte a sus estudiantes vinculados.
- **Plantillas descargables (`.xlsx`/`.csv`) e importación masiva** de representantes/estudiantes y personal en cola, con previsualización de errores, CSV descargable de filas fallidas e idempotencia por cédula.
- Exportación a Excel de estudiantes en streaming (OpenSpout).
- Bitácora por usuario y middleware `account.active`.

### Fase 2 · Estructura académica (hecha)

Diseño detallado en [fases/fase-2-academico.md](fases/fase-2-academico.md).

- **Periodos escolares y lapsos con ciclo de vida manual administrado** (por admin/owner):
  1. Abrir el periodo escolar (creado con 3 lapsos).
  2. Activar un lapso en orden secuencial (1 → 2 → 3).
  3. Abrir / cerrar la carga de notas del lapso activo.
  4. Cerrar el lapso (bloquea notas) y cerrar el periodo cuando los 3 lapsos estén cerrados.
  5. **Transición de periodo:** promoción al grado siguiente, elección de mención para egresados de 6.º grado de Primaria, egreso de 6.º año, repitientes y registro de **materias pendientes** (Media Técnica, con tope orientativo de 2).
- **Planes de estudio** con **código del ministerio**: Primaria (literal A–E) + **N menciones dinámicas de Media Técnica** (numérica 1–20), grados editables con plantilla rápida 1.º–6.º.
- **Catálogo único de materias** (con marca `es_pasantia`) y **pensum** por plan y grado.
- **Secciones** por grado y periodo, con **copia idempotente desde otro periodo** (incluyendo opcionalmente profesor guía y asignaciones) y **vista acotada para profesores** (`academico.seccion.show` + `SeccionPolicy`).
- **Asignación profesor–materia–sección** y **inscripción** individual/en bloque (más columna opcional `seccion`/`curso` en importación masiva y resumen de sección actual en ficha de estudiante y `mis-estudiantes`).

### Fase 3 · Carga de notas (hecha)

Diseño detallado en [fases/fase-3-notas.md](fases/fase-3-notas.md).

- El profesor carga **solo la nota final por estudiante y lapso** como dato obligatorio (sin fricción), en las secciones/materias asignadas (`NotaPolicy`) y mientras la carga esté abierta.
- **Cuaderno de evaluaciones opcional (enfoque híbrido):** evaluaciones parciales ponderadas por porcentaje (suma `100%`, nota `0–20`) con proyección en vivo y volcado en un clic a las definitivas del lapso (`origen = cuaderno`), sin obligar a quienes cargan la definitiva directa.
- **Sábana digital por sección:** vista consolidada de estudiantes × materias × lapsos (L1, L2, L3, Promedio, Revisión, Definitiva) con exportación `.xlsx` en streaming (OpenSpout).
- **Media Técnica (menciones, escala `1–20`, 6.º año = pasantía profesional):** mínima aprobatoria `10`, promedio anual de los 3 lapsos redondeado con `≥ 0,5` hacia arriba (`PHP_ROUND_HALF_UP`), hasta **2 formas de revisión** (sustituyendo la definitiva anual sin perder el promedio original) y hasta **4 momentos** para **materias pendientes** (actualizando estado automáticamente).
- **Primaria:** literal **A–E** más descripción cualitativa obligatoria (**nunca números**) y confirmación de calificación final anual + apreciación descriptiva por el docente guía a partir de un literal sugerido.
- **Cierre, corrección y auditoría:** permisos `notas.*`, corrección post-cierre con `notas.nota.corregir` + motivo obligatorio y bitácora inmutable (`notas_historial`).
- **Integración:** pestaña **Calificaciones** para representantes en `mis-estudiantes`, bloqueo 422 al borrar inscripciones/pensum con notas y sugerencia automática de materias reprobadas/pendientes en la transición de periodo (exigiendo los 3 lapsos cerrados).

### Fase 4 · Boletas y documentos oficiales (hecha)

Diseño detallado en [fases/fase-4-documentos.md](fases/fase-4-documentos.md).

- **Configuración institucional del plantel:** registro editable (`configuracion_plantel`) con datos de identificación, ubicación, autoridades firmantes y escudo institucional optimizado a PNG.
- **Boleta PDF acumulativa pre-generada en cola:** una sola boleta por estudiante y periodo escolar (`UNIQUE (inscripcion_id)`) que se actualiza según el avance (`lapso_hasta`: `1` → `2` → `3` con revisiones/cierre anual), generada en cola `default` por sección o periodo completo, descarga individual (`?inline=1`), ZIP armado desde disco y detección automática de boletas `desactualizada` por hash canónico.
- **Publicación y sincronización en `mis-estudiantes`:** representantes solo consultan y descargan boletas `publicada` de sus estudiantes vinculados (`404` ante acceso ajeno o borrador), y la pestaña **Calificaciones** se sincroniza estrictamente con `boleta.lapso_hasta` publicada.
- **Documentos oficiales del MPPE en `.docx`:** 4 plantillas `.docx` base incluidas y gestionables desde el panel (descarga actual/base, subida validada con `TemplateProcessor`, marcadores `${...}` copiables y restauración a base), más emisión e historial paginado de **Resumen Final** (Media Técnica y Primaria, en cola `default`), **Notas Certificadas** (Media Técnica) y **Constancia de Estudios**.

### Fase 5 · Finanzas (hecha)

Diseño detallado en [fases/fase-5-finanzas.md](fases/fase-5-finanzas.md).

- **Aritmética monetaria exacta (`App\Support\Dinero`):** enteros de 64 bits (centavos y `tasa_x10000`), cero `float` y cero `bcmath`.
- **Configuración financiera y tasa oficial del BCV:** parámetros editables (moneda, vencimiento, días de gracia, umbral y alcance del bloqueo por mora, generación automática mensual y autoservicio de transferencias desactivado por defecto) + sincronización programada del BCV (`finanzas:sincronizar-bcv`) y carga manual histórica.
- **Conceptos, deudas y lotes masivos en cola:** deudas individuales (periodo escolar activo por defecto), generación automática mensual idempotente (`finanzas:generar-mensualidades`) y lotes manuales en cola `default` (`GenerarLoteDeudas`) con previsualización obligatoria, avance de cobro (`pagadas / total`) y vista agrupada **Por estudiante**.
- **Monederos y transferencias:** crédito escolar en USD referencial con libro mayor inmutable (*append-only*) que conserva la moneda, monto recibido y tasa BCV original de cada recarga, ajustes manuales (`auto_aplicar_deudas`) y transferencias bajo `lockForUpdate`.
- **Morosidad y autoservicio `mis-finanzas`:** retención global de boletas/notas por mora (configurable por estudiante o por representante) con exenciones auditadas, chip *Retenida por mora* en `BoletasTable`, avisos con enlace directo en `mis-estudiantes` y portal `/gedure/mis-finanzas` (*Por pagar* cronológico agrupado por hijo vs *Historial*).

### Fase 6 · Pagos (hecha)

Diseño detallado en [fases/fase-6-pagos.md](fases/fase-6-pagos.md).

- **Cuentas bancarias receptoras configurables:** CRUD en `/gedure/finanzas/configuracion?tab=cuentas` con datos de transferencia y Pago Móvil, perfil de parser (`bdv` por defecto, `bicentenario` o `generico_*`) y `parser_config` avanzado opcional.
- **Autoservicio de reporte en `mis-finanzas` (`/gedure/mis-finanzas?tab=pagos`):** tarjetas con datos bancarios y copia rápida, `ReportarPagoPanel` (`ResponsivePanel`, `banco_origen_codigo` obligatorio del catálogo Sudeban, `referencia` ≥ 6 caracteres, `DateInput` sin fechas futuras, estimado en USD con tasa BCV vigente, comprobante privado opcional ≤ 5 MB e interruptor `auto_aplicar_deudas`), historial paginado con `PaginationBar`, vista/descarga de comprobante y cancelación.
- **Parsers y conciliación automática en cola `default` (`ProcesarConciliacionBancaria`):** `BdvParser` (PDF digital de BDVenlínea vía `smalot/pdfparser` + `.xlsx`/`.xls`/`.csv`), `BicentenarioParser` (`.xlsx`/`.csv`/`.xls`-HTML) y `GenericoSpreadsheetParser` con plantilla descargable, previsualización síncrona obligatoria, deduplicación por `hash_deduplicacion` y emparejamiento 1:1 (en ambos sentidos: al cargar el estado de cuenta o al reportar el pago).
- **Revisión manual y acreditación con snapshot BCV:** pantalla `/gedure/finanzas/pagos` (*Pagos reportados*, *Conciliación bancaria* y *Movimientos bancarios*) para aprobar con vínculo sugerido o sin movimiento (observación obligatoria), rechazar con motivo, re-conciliar pendientes e ignorar/restaurar movimientos. Todo pago verificado se acredita al monedero con `TipoMovimientoMonedero::PagoVerificado` y aplicación FIFO opcional.

### Fase 7 · Comunicación (hecha)

Diseño detallado en [fases/fase-7-comunicacion.md](fases/fase-7-comunicacion.md).

- **Notificaciones en tiempo real y seguridad Reverb:** `GedureNotification` persistentes en BD (`cursorPaginate()` en `/notificaciones`), canales de presencia (`presence-App.Models.User.{id}` y `presence-academico.estado`, rechazando `private-`), `SessionRevoked` + `TerminateUserConnections`, endurecimiento de `config/reverb.php`, `RealtimeBridge` (Echo + `pusher-js` vía `import()` dinámico), `EchoStatus` (gracia 5 s / reconexión 3 s) y `NotificationsBell`.
- **Auditoría de caché RTK Query y sincronización en vivo:** cierre de brechas cruzadas en `baseApi`, reemplazo de sondeo de 2 s en los 5 banners de cola por `.trabajo.actualizado` (respaldo 4 s si cae el socket) y banner no destructivo en `PlanillaLapsoPage`/`CuadernoPage`.
- **Comunicados, noticias y soporte unificado:** módulo `modules/comunicacion/` (**Comunicados** con audiencia dirigida, preview, envío en cola `events` con correo opcional en `emails` y seguimiento de lecturas; **Noticias** públicas/privadas en disco privado `local` con portada, galería máx. 8 fotos y `MarkdownView` seguro conectado a la web pública; **Soporte** unificado con `/contactanos`, `throttle:contacto`, honeypot `website` y reportes internos en `/gedure/ayuda`), más cartelera en `PanelHome` y `/gedure/cartelera`.
- **Motor de guías interactivas y Mi cuenta:** guías versionadas en `user_tours` con carga diferida (`TourMount`, `TourSpotlight`, `TourCard`, `useAutoTours`) repetibles desde `/gedure/ayuda`, y sección personal `/gedure/cuenta` (*Perfil*, *Seguridad* con cambio de contraseña y sesiones activas, *Preferencias* con apariencia, guías y espacio reservado para Web Push en Fase 9).

### Fase 8 · Preselección (hecha)

Diseño detallado en [fases/fase-8-preseleccion.md](fases/fase-8-preseleccion.md).

- **Convocatorias y cupos:** una única convocatoria `abierta` a la vez vinculada a un `PeriodoEscolar` (`borrador` o `activo`), con fechas opcionales, descripción e instrucciones en Markdown seguro y matriz de cupos por plan de estudio y grado (`null` = sin límite).
- **Flujo público sin CAPTCHA:** formulario `/preseleccion` (`throttle:preseleccion`, honeypot `website`, cédula del aspirante opcional en Primaria y obligatoria en Media Técnica), consulta de estado `/preseleccion/consultar` vía `POST` (`codigo` + cédula del representante, `throttle:preseleccion.consulta`, `404` genérico), enlace en `navItems.js` y CTA condicional en `HomePage.jsx`.
- **Módulo administrativo `modules/preseleccion/`:** bandeja `/gedure/preseleccion` con chips de `resumen_estados`, filtros, deep link `?solicitud={id}`, exportación `.xlsx` en streaming (OpenSpout), expediente con alertas de coincidencias (`SolicitudDetallePanel`), edición previa a resolución, citas de entrevista, rechazo, cambio de estado con correo opcional (`SolicitudEstadoActualizadoMail`, desmarcado por defecto), guía `preseleccion.gestion` y permisos separados (`preseleccion.solicitud.revisar` vs `preseleccion.solicitud.aceptar`, catálogo **68 → 73**).
- **Aceptación atómica (`AceptarSolicitudService`):** transacción con bloqueos (`lockForUpdate`) que exige cédula única del aspirante, valida cupos (con opción auditada `forzar_cupo`), reutiliza representante activo o crea cuenta pendiente siguiendo `AplicadorFilaImportacion`, crea `Estudiante` vinculado como `principal = true`, permite inscripción opcional en sección activa y encola `SolicitudAceptadaMail`.
- **Notificaciones, preferencias y tiempo real:** `SolicitudPreseleccionRecibidaNotification` (`preseleccion_recibida`, cola `events`), preferencias por usuario en `/gedure/cuenta` (`users.notification_preferences`, `GedureNotification::via()`, `GET/PUT /api/v1/cuenta/notificaciones`) y montaje de `RealtimeBridge` / `EchoStatus` en `RootLayout` para mantener el WebSocket activo también en la web pública.

### Fase 9 · Web Push y PWA (hecha)

Diseño detallado en [fases/fase-9-webpush-pwa.md](fases/fase-9-webpush-pwa.md).

- **Infraestructura y backend Web Push (VAPID):** extensión PHP `gmp` en `Dockerfile.dev`, `Dockerfile.prod` y CI; `laravel-notification-channels/webpush` `^13.0` (`13.0.1`); `App\Providers\WebPushServiceProvider` aplicando `timeout: 5`, `connect_timeout: 3` y `allow_redirects: false` (evita el descarte en `PendingRequest::buildClient()` de Laravel ≥ 13.13); `push_subscriptions` (`endpoint` `1024` `ascii` único, FK `personal_access_token_id` con `cascadeOnDelete`, tope de 10 dispositivos); `App\Rules\PushEndpoint` anti-SSRF aplicada al suscribir y en `routeNotificationForWebPush()`; endpoints `POST /api/v1/webpush/subscribe` y `unsubscribe` (`throttle:webpush`); campo `webpush_server` en sesión con degradación limpia sin VAPID; integración de `WebPushChannel` en `GedureNotification` (cola `events`, payload mínimo con `TTL: 86400`, respetando `aceptaNotificacion()`); exclusión de `gedure-sw.js` y `site.webmanifest` en `routes/web.php` y `Cache-Control: no-cache` en ambos `Caddyfile`.
- **Service worker y cliente Web Push:** `public/gedure-sw.js` sin listener `fetch` (agrupación por `tag`, detección `AppleWebKit/` para PWA iOS, sanitización de `url`, `self.__gdsw` para pruebas en `node:vm`), `src/sw/pushClient.js`, `webpushServer` en `authReducer`, `unsubscribeBrowser()` desde `listenerMiddleware` (`store.js`) conservando `gd.push.user`, hooks `usePushSubscription` / `usePushSync` / `usePushClickBridge` en `RootLayout` y tarjeta **Notificaciones push (navegador)** activa en `PreferenciasTab.jsx`.
- **PWA instalable:** `meta mobile-web-app-capable` en `index.html`, `PwaInstallProvider` + `usePwaInstall` (`beforeinstallprompt`, `appinstalled`, `display-mode: standalone`, detección iOS, descarte de 14 días en `gd.pwa.installDismissedAt`), `PwaInstallBanner` discreto en `PanelHome.jsx`, tarjeta permanente **Aplicación (PWA)** en `PreferenciasTab.jsx` y exclusión de artefactos copiados por Vite en `backend/.gitignore`.
- Convención detallada en [backend/notificaciones.md](backend/notificaciones.md) y [frontend/notificaciones.md](frontend/notificaciones.md).

## Decisiones aprobadas

- **Owner por `Gate::before`:** pasa todo; solo otro owner da o quita el rol y siempre queda al menos uno.
- **`admin` es un rol editable** con todo el catálogo de permisos. Roles finales: `owner`, `admin`, `profesor`, `representante`.
- **Permisos** con nombre `modulo.recurso.accion`.
- **Dominio en español:** clases con tabla explícita, `PeriodoEscolar` y `Grado`, URLs en español.
- **Administración de usuarios y permisos** en `modules/usuarios/`.
- **Rutas públicas:** un módulo puede exportar `publicRoutes`.
- **Una sola API base de RTK Query** (`baseApi`) con `injectEndpoints` por módulo ([frontend/estado-y-api.md](frontend/estado-y-api.md)).
- **Representantes, estado de cuenta e importación (fase 1):** vínculo N:M con hasta un representante principal por estudiante (obligatorio en fase 5 para cobros), middleware `account.active` con suspensión/baja/cierre de sesiones y plantillas descargables `.xlsx`/`.csv` ([fases/fase-1-usuarios.md](fases/fase-1-usuarios.md#9-decisiones-aprobadas)).
- **Estructura académica y fechas (fase 2):** grados editables con plantilla 1.º–6.º, materias pendientes solo en Media Técnica con tope orientativo de 2, vista acotada del profesor (`SeccionPolicy`), copia idempotente de secciones entre periodos, ciclo de vida manual de periodos/lapsos y `SCHOOL_TIMEZONE=America/Caracas` con `timestamps` en `UTC` ([fases/fase-2-academico.md](fases/fase-2-academico.md#8-decisiones-aprobadas)).
- **Evaluación y carga de notas (fase 3):** Media Técnica `1–20` con mínima aprobatoria `10` y redondeo MPPE `≥ 0,5` sube (`PHP_ROUND_HALF_UP`), hasta 2 formas de revisión y 4 momentos de materias pendientes; Primaria exclusivamente literal `A–E` + descripción y cierre anual por docente guía; cuaderno de evaluaciones parciales opcional por porcentaje (suma `100%`) con volcado al lapso; auditoría inmutable en `notas_historial` y corrección post-cierre con motivo obligatorio ([fases/fase-3-notas.md](fases/fase-3-notas.md#8-decisiones-aprobadas)).
- **Boletas y documentos oficiales (fase 4):** documentos oficiales del MPPE entregados en `.docx` (sin LibreOffice en Docker) con 4 plantillas base editables desde el panel; una sola boleta PDF acumulativa por estudiante y periodo (`UNIQUE (inscripcion_id)`) pre-generada en cola `default` con ZIP desde disco y detección de `desactualizada`; configuración editable del plantel y escudo; `mis-estudiantes` sincronizado con la boleta publicada (control único para el bloqueo por morosidad de Fase 5) ([fases/fase-4-documentos.md](fases/fase-4-documentos.md#10-decisiones-aprobadas)).
- **Finanzas, monederos y morosidad (fase 5):** deudas en USD referencial pagaderas en Bs. a tasa BCV del día del pago; monedero como crédito escolar USD con respaldo inmutable de la moneda/monto/tasa BCV original por recarga; generación mensual automática idempotente (día 1, activable desde Configuración) y lotes manuales; bloqueo por mora global configurable (umbral `1`, `dias_gracia` `5`, alcance *por estudiante* o *por representante*) con exenciones auditadas; transferencias autoservicio desactivadas por defecto y administración en 4 pantallas + `mis-finanzas` ([fases/fase-5-finanzas.md](fases/fase-5-finanzas.md#9-decisiones-acordadas)).
- **Pagos y conciliación (fase 6):** perfil predeterminado **Banco de Venezuela (BDV `0102`)** con `BdvParser` (PDF digital vía `smalot/pdfparser` + hoja de cálculo), conservando `BicentenarioParser` y `GenericoSpreadsheetParser` como perfiles opcionales; reporte en `mis-finanzas` con banco origen obligatorio, referencia ≥ 6 caracteres, comprobante privado opcional e interruptor `auto_aplicar_deudas`; conciliación 1:1 automática en ambos sentidos (monto exacto en Bs., ventana `±N` días, banco origen y referencia completa o últimos 6 dígitos) sin distinguir canal transferencia/Pago Móvil; excepciones a `en_revision` y acreditación al monedero con snapshot BCV original ([fases/fase-6-pagos.md](fases/fase-6-pagos.md#9-decisiones-acordadas)).
- **Comunicación, tiempo real y cuenta (fase 7):** canales de presencia (`presence-*`, rechazando `private-`) con `SessionRevoked` + `TerminateUserConnections`, `cursorPaginate()` exclusivamente en notificaciones persistentes, `MarkdownView` declarativo sin `dangerouslySetInnerHTML`, imágenes de noticias en disco privado `local`, comunicados exclusivos de administración con correo opcional, soporte unificado (`/contactanos` + `/gedure/ayuda`), motor de guías propio sin dependencias externas y `/gedure/cuenta` con `username`/`email` de solo lectura ([fases/fase-7-comunicacion.md](fases/fase-7-comunicacion.md#9-decisiones-acordadas)).
- **Preselección y preferencias de notificaciones (fase 8):** sin subida de archivos en el formulario público (recaudos detallados en Markdown para consignación presencial), cédula del aspirante opcional en Primaria y obligatoria en Media Técnica / al aceptar, reutilización silenciosa de representante activo (anti-enumeración pública), inscripción en sección opcional al aceptar, separación de permisos `revisar` vs `aceptar` (73 permisos), consulta pública por `POST`, preferencias de notificación filtradas en `GedureNotification::via()` (en `/gedure/cuenta`), correo opcional en cambio de estado desmarcado por defecto y `RealtimeBridge`/`EchoStatus` en `RootLayout` ([fases/fase-8-preseleccion.md](fases/fase-8-preseleccion.md#8-decisiones-acordadas)).
- **PWA y Web Push (fase 9):** service worker clásico sin listener `fetch` ni caché offline, payload mínimo apto para pantalla bloqueada (`title`, `body`, `icon`, `badge`, `tag`, `{id, type, url}`, `TTL = 86400`), silenciado unificado por tipo en `GedureNotification::via()`, suscripciones ligadas a `personal_access_token_id` (`cascadeOnDelete`, tope de 10, `PushEndpoint` anti-SSRF al suscribir y al enviar), `WebPushServiceProvider` con timeouts/sin redirecciones, degradación limpia sin claves VAPID y banner de instalación PWA discreto en `PanelHome.jsx` con descarte de 14 días y opción permanente en `/gedure/cuenta` ([fases/fase-9-webpush-pwa.md](fases/fase-9-webpush-pwa.md#8-decisiones-acordadas)).

## Preguntas abiertas

Ninguna por ahora.
