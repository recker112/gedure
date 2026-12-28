# Documentación de Gedure

Convenciones técnicas y plan de la reescritura. Puesta en marcha (Docker, frontend, HTTPS) en el [README raíz](../README.md) y en [frontend/README.md](../frontend/README.md).

Aquí se documentan las convenciones estructurales del proyecto: capas, Redux/RTK Query, router con loaders, colas, tests, autenticación, sistema de permisos, diseño visual y dominio escolar de Gedure.

## Por dónde empezar

1. [Hoja de ruta](roadmap.md): fases, roles, reglas del dominio escolar, método de trabajo y preguntas abiertas.
2. [Guía de código, commits y PRs](guias/codigo-commits-prs.md): límites de tamaño, estilo, Conventional Commits y formato de títulos/descripciones de PR.
3. [Guía de diseño UI y responsive](guias/diseno-ui.md): uso de superficies, dos categorías de tabla, diálogos y reglas móviles (desde 375 px).
4. [Arquitectura del backend](backend/arquitectura.md) y [del frontend](frontend/arquitectura.md).
5. Antes de añadir un endpoint: [API](backend/api.md) y [permisos](backend/permisos.md).
6. Antes de añadir una pantalla: [módulos](frontend/modulos.md) y [estado y API](frontend/estado-y-api.md).
7. Antes de abrir un PR: [tests del backend](backend/tests.md) y [del frontend](frontend/tests.md).

## Diseño por fase

| Documento | Estado | Contenido |
|---|---|---|
| [fases/fase-1-usuarios.md](fases/fase-1-usuarios.md) | **Implementada** | Personas, activación, roles/permisos, estudiantes, vínculos N:M, `mis-estudiantes`, exportación Excel e importación masiva en cola. |
| [fases/fase-2-academico.md](fases/fase-2-academico.md) | **Implementada** | Periodos escolares y lapsos, planes de estudio y grados, catálogo de materias y pensum, secciones, asignaciones, inscripciones, materias pendientes y transición de periodo. |
| [fases/fase-3-notas.md](fases/fase-3-notas.md) | **Implementada** | Carga de notas por lapso (Media Técnica 1–20 y Primaria A–E), cuaderno de evaluaciones opcional, corrección post-cierre, historial, sábana digital + Excel, revisiones, final Primaria y consulta en `mis-estudiantes`. |
| [fases/fase-4-documentos.md](fases/fase-4-documentos.md) | **Implementada** | Configuración del plantel y escudo, boletas PDF acumulativas en cola + ZIP, 4 plantillas Word del MPPE editables, Resumen Final, Notas Certificadas, Constancia de Estudios y pestaña Boletas en `mis-estudiantes`. |
| [fases/fase-5-finanzas.md](fases/fase-5-finanzas.md) | **Implementada** | Configuración y tasa BCV, conceptos y tarifas, deudas individuales y lotes en cola (automáticos y manuales), monederos USD con snapshot BCV original, morosidad/exenciones y portal `mis-finanzas`. |
| [fases/fase-6-pagos.md](fases/fase-6-pagos.md) | **Implementada** | Cuentas bancarias receptoras, reporte de pagos con comprobante privado en `mis-finanzas`, `BdvParser` (PDF/hoja de cálculo) + `BicentenarioParser` + genérico, conciliación automática en cola `default` y revisión manual. |
| [fases/fase-7-comunicacion.md](fases/fase-7-comunicacion.md) | **Implementada** | Notificaciones persistentes + Reverb (`presence-*`) + `EchoStatus`, comunicados con audiencia y lecturas, noticias públicas/privadas con galería y `MarkdownView`, soporte unificado, motor de guías interactivas y `/gedure/cuenta`. |
| [fases/fase-8-preseleccion.md](fases/fase-8-preseleccion.md) | **Implementada** | Convocatorias y cupos por grado, formulario y consulta pública (`/preseleccion`), bandeja administrativa con exportación Excel, citas/correos (incl. cambio de estado opcional), aceptación atómica, preferencias de notificaciones en `/gedure/cuenta` y WebSocket en `RootLayout`. |
| [fases/fase-9-webpush-pwa.md](fases/fase-9-webpush-pwa.md) | **Implementada** | Web Push (VAPID) con `gmp`, `WebPushServiceProvider`, `push_subscriptions` ligada a sesión, `PushEndpoint` anti-SSRF, `gedure-sw.js`, hooks y tarjeta Push en `/gedure/cuenta`, más instalación PWA (`PwaInstallProvider`, `PwaInstallBanner` y tarjeta PWA). |

## Backend

| Documento | Contenido |
|---|---|
| [backend/arquitectura.md](backend/arquitectura.md) | Capas (ruta, FormRequest, Controller, Service, Resource, Policy, Model), cómo se reparte un módulo en carpetas, módulos previstos, `bootstrap/app.php`, servicios. |
| [backend/api.md](backend/api.md) | Forma `{status, msg}`, códigos HTTP, validación, rutas (`routes/api/<modulo>/*.api.php`), cómo añadir una ruta, endpoints de auth. |
| [backend/permisos.md](backend/permisos.md) | spatie, catálogo `modulo.recurso.accion`, roles (owner, admin, profesor, representante), `permissions:sync`, Policies, delegación, endpoints de administración. |
| [backend/colas.md](backend/colas.md) | `QueueName`, prioridad, `#[Queue]`, trabajos pesados previstos, scheduler. |
| [backend/tests.md](backend/tests.md) | Pest con `test()`, trampa de `phpunit.xml`, helpers, qué probar por endpoint. |
| [backend/notificaciones.md](backend/notificaciones.md) | Implementado en fases 7–9 (`GedureNotification`, canales de presencia, `SessionRevoked`, `/notificaciones`, preferencias por usuario, Web Push VAPID y `WebPushChannel`). |
| [backend/convenciones.md](backend/convenciones.md) | Idioma de los identificadores, glosario del dominio, nombres de clases y tablas. |

## Frontend

| Documento | Contenido |
|---|---|
| [frontend/arquitectura.md](frontend/arquitectura.md) | Estructura de `src/`, regla `core/` (solo lo esencial) frente a `apps/` y `modules/`, convenciones, migración pendiente. |
| [frontend/modulos.md](frontend/modulos.md) | Anatomía de un módulo, `config.js` (menú y permisos), `routes.js`, registro (`src/apps/`), cómo añadir uno. |
| [frontend/rutas.md](frontend/rutas.md) | Árbol de rutas, loaders de sesión frente a guards, rama privada del panel. |
| [frontend/estado-y-api.md](frontend/estado-y-api.md) | Store, `baseQuery`, `handleQueryError`, patrón de la API de un módulo, invalidación. |
| [frontend/permisos.md](frontend/permisos.md) | `useCanAccess`, guards, y el flujo de la pantalla de administración de roles y permisos. |
| [frontend/ui.md](frontend/ui.md) | Tema MUI de La Candelaria, carcasa del panel, estados de pantalla, formularios. |
| [frontend/notificaciones.md](frontend/notificaciones.md) | Implementado en fases 7–9 (`NotificationsBell`, `RealtimeBridge`, `EchoStatus`, `gedure-sw.js`, Web Push e instalación PWA). |
| [frontend/tests.md](frontend/tests.md) | Build, oxlint, Vitest + Testing Library, `mockRoutes` y guardia de red. |

## Estado

Implementadas las **Fases 0 a 9** (hoja de ruta completa): autenticación + 2FA, roles y permisos, usuarios/estudiantes/importaciones, estructura académica, carga de notas/cuaderno/sábana/cierre, boletas PDF + documentos oficiales MPPE, finanzas/monederos/morosidad/`mis-finanzas`, pagos/conciliación bancaria, comunicación/tiempo real/guías/cuenta, preselección de nuevos ingresos y Web Push (VAPID) + PWA instalable.
