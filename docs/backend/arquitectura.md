# Arquitectura del backend

Laravel 13 (PHP 8.5 en el runtime FrankenPHP), API **sin estado** con tokens Bearer de Sanctum, Reverb para tiempo real, Web Push (VAPID) y MariaDB. Este documento fija las capas y cómo se reparte un módulo funcional en carpetas. Las respuestas HTTP están en [api.md](api.md); los permisos, en [permisos.md](permisos.md).

## Capas: quién hace qué

| Capa | Dónde | Responsabilidad |
|---|---|---|
| Ruta | `routes/api/<modulo>/<recurso>.api.php` | URL, middleware (`auth.full`, `permission:`, `throttle:`), `whereNumber`. Sin lógica. |
| FormRequest | `app/Http/Requests/<Modulo>/` | Validación (422) y, si aplica, `authorize()` sobre el registro (404 → Policy 403). |
| Controller | `app/Http/Controllers/<Modulo>/` | **Orquesta**: recibe el Request validado, llama al Service, devuelve `{status, msg, ...}` o un Resource. |
| Service | `app/Services/<Modulo>/` | Reglas de dominio (422 de dominio), transacciones, `lockForUpdate`, eventos, bitácora. Se inyecta por DI en el método del controller. |
| Resource | `app/Http/Resources/<Modulo>/` | Forma de salida campo a campo (nunca `toArray()` del modelo). |
| Policy | `app/Policies/<Modulo>/` | Permiso sobre **un registro concreto** (p. ej. un profesor solo carga notas de sus secciones). |
| Model | `app/Models/<Modulo>/` | Relaciones, scopes, casts, estado derivado. Sin reglas de negocio de varios pasos. |
| Enum | `app/Enums/<Modulo>/` | Estados y catálogos cerrados (`EstadoLapso`, `TipoEvaluacion`...). |
| Job / Event / Listener / Notification / Mail | `app/{Jobs,Events,Listeners,Notifications,Mail}/<Modulo>/` | Trabajo asíncrono; cola fijada con `#[Queue(...)]` ([colas.md](colas.md)). |
| Support | `app/Support/` | Utilidades puras sin dueño de módulo (cálculo de promedios, formateo de cédula...). |

Regla: **el controller no toca la base de datos más allá de lo trivial** (una consulta de listado con su Resource). En cuanto hay una regla, una transacción o más de un modelo, va al Service.

## Módulos: un nombre, la misma subcarpeta en cada capa

Un módulo funcional (p. ej. `Academico`, `Notas`, `Pagos`) usa **el mismo nombre de subcarpeta** en todas las capas. Así `grep -r Academico` o abrir la subcarpeta en cada capa da el módulo completo.

```
backend/
├── app/
│   ├── Enums/Academico/               # EstadoLapso, NivelEducativo...
│   ├── Http/
│   │   ├── Controllers/Academico/     # PeriodoEscolarController, LapsoController, SeccionController...
│   │   ├── Requests/Academico/        # StoreSeccionRequest, AbrirLapsoRequest, SeccionTargetRequest...
│   │   └── Resources/Academico/       # SeccionResource, LapsoResource...
│   ├── Models/Academico/              # PeriodoEscolar, Lapso, PlanEstudio, Materia, Seccion...
│   ├── Policies/Academico/            # SeccionPolicy...
│   ├── Services/Academico/            # LapsoService (ciclo de vida), TransicionPeriodoService...
│   ├── Events/Academico/  Jobs/Academico/  Notifications/Academico/  Mail/Academico/
├── database/
│   ├── migrations/                    # planas (Laravel no admite subcarpetas sin configurarlo)
│   ├── factories/Academico/           # LapsoFactory...
│   └── seeders/                       # PermissionsSeeder, DatabaseSeeder, DemoSeeder (solo desarrollo)
├── lang/es/academico.php              # mensajes de dominio (`__('academico.lapso_cerrado')`)
├── routes/api/academico/
│   ├── periodos.api.php
│   ├── lapsos.api.php
│   └── secciones.api.php
└── tests/
    ├── Feature/Academico/             # un archivo por recurso o flujo
    ├── Unit/Academico/                # lógica pura (cálculos, enums)
    └── Helpers/Academico.php          # helpers compartidos entre archivos del módulo
```

### Módulos implementados

| Módulo (namespace) | Carpeta de rutas | Fase | Contenido |
|---|---|---|---|
| `Auth` | `auth/`, `webpush.api.php` | 0, 9 | Login, 2FA, activación, sesión, códigos de seguridad y suscripciones Web Push. |
| `Usuarios` | `usuarios/`, `mis-estudiantes/` | 1 | Usuarios (`owner`, `admin`, `profesor`, `representante`), roles y permisos, estudiantes y vínculos N:M, `mis-estudiantes`, exportación/importación masiva, bitácora. |
| `Academico` | `academico/` | 2 | Periodos escolares, lapsos, planes de estudio, grados, materias, pensum, secciones, asignaciones, inscripción y transición. |
| `Notas` | `notas/` | 3 | Carga de notas, cuaderno opcional, revisiones, materias pendientes, cierre, correcciones, historial y sábana digital. |
| `Documentos` | `documentos/` | 4 | Configuración del plantel, boletas PDF acumulativas en cola, plantillas Word MPPE y documentos oficiales. |
| `Finanzas` | `finanzas/`, `mis-finanzas/` | 5, 6 | Configuración y tasa BCV, conceptos, deudas, lotes, monederos USD, morosidad, cuentas bancarias, reporte de pagos, conciliación automática y revisión manual. |
| `Comunicacion` | `comunicacion/`, `publico.api.php`, `ayuda.api.php`, `notificaciones.api.php` | 7 | Comunicados con audiencia y lecturas, noticias públicas/privadas, notificaciones persistentes/Reverb, cartelera y soporte unificado. |
| `Preseleccion` | `preseleccion/`, `publico.api.php` | 8 | Convocatorias y cupos por grado, formulario y consulta pública, bandeja administrativa, exportación Excel, citas/correos y aceptación atómica. |
| `Cuenta` | `cuenta.api.php` | 7, 8 | Perfil propio, cambio de contraseña, sesiones activas, guías interactivas y preferencias de notificaciones. |

Lo transversal (usuario, roles, notificaciones base) no se duplica: `App\Models\User` se queda en la raíz de `Models/` (lo usa Sanctum y todos los módulos).

### Dependencias entre módulos

- Un módulo puede **leer** modelos de otro (p. ej. `Notas` usa `Academico\Seccion`), pero **las escrituras de otro módulo pasan por su Service** (p. ej. cerrar un lapso es `Academico\LapsoService`, aunque lo pida la pantalla de notas).
- Las reacciones entre módulos van por eventos (`Academico\LapsoCerrado` → listener en `Documentos` que prepara boletas), no llamando a mano a todos los interesados.

## `bootstrap/app.php`

- `withRouting`: `routes/api.php` (prefijo `api` y, dentro, `Route::prefix('v1')`), `routes/web.php` (catch-all de la SPA con `PreventSpaCache`), `routes/console.php` (scheduler), `health: '/up'`.
- Middleware global: `AddAppVersionHeader` añade `X-App-Version` con `config('app.version')` en todas las respuestas de `api/*` (incluye errores y rutas inexistentes) cuando `APP_VERSION` está definida; `config/cors.php` la incluye en `exposed_headers`.
- `withBroadcasting`: `POST /api/broadcasting/auth` con `auth.full`; canales en `routes/channels.php`.
- `trustProxies` solo con rangos privados (Nginx Proxy Manager → Caddy). **Nunca `'*'`**: anularía el rate limiting por IP.
- Un solo `$middleware->alias([...])` (cada llamada reemplaza la anterior): `abilities`, `ability`, `tfa.completed`, `account.active` (`app/Http/Middleware/EnsureAccountActive.php`). Los de spatie (`permission`, `role`, `role_or_permission`) ya están en esa misma llamada (`bootstrap/app.php`).
- Grupo `auth.full` = `auth:sanctum` + `tfa.completed` + `account.active`. Es el middleware de **toda** ruta privada.
- `redirectGuestsTo`: `null` en `api/*` (401 JSON aunque no llegue `Accept`).
- Excepciones: JSON en `api/*`; `AccessDeniedHttpException` → 403 `{status, msg}` (nunca 401).

`bootstrap/providers.php` registra `AppServiceProvider` y `WebPushServiceProvider` (después del provider del paquete, para aplicar `webpush.client_options` al cliente Guzzle).

## Modelos

- Atributos de Laravel 13: `#[Fillable]`, `#[Hidden]`, `#[Table]`, `#[UsePolicy]`, `#[Scope]`; `casts()` como método.
- Con nombres en español el plural automático falla (`Seccion` → `seccions`): **declara siempre la tabla** con `#[Table('secciones')]`.
- Estado **derivado** cuando se pueda (p. ej. `User::estado()`); estado **guardado** solo si tiene ciclo de vida administrado por personas (p. ej. `Lapso.estado`, que se abre y cierra a mano, ver [roadmap](../roadmap.md)).
- Nada de `$guarded = []`.

## Servicios en ejecución

Misma imagen con cuatro roles (`docker/prod/entrypoint.sh`): `app` (FrankenPHP + Caddy), `worker` (`queue:work --queue=high,events,default,emails`), `reverb` y `schedule` (`schedule:work`). No hay PHP en el host: `docker compose exec app php artisan ...`.
