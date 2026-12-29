# API: respuestas, códigos y validación

Convenciones HTTP de `/api/v1`. Son las que ya usa el módulo `Auth` (`AuthController`, `SecurityCodeController`, `bootstrap/app.php`), para que el frontend (`handleQueryError`, `notifyHttpStatus`) las trate igual en todos los módulos.

## Forma de la respuesta

Toda respuesta propia lleva `status` (el mismo código HTTP) y `msg` (texto en español, apto para un aviso):

```json
{ "status": 200, "msg": "Sesión cerrada" }
```

Datos adicionales van **al lado**, no anidados en otro sobre:

| Caso | Forma | Ejemplo real |
|---|---|---|
| Acción sin datos | `{status, msg}` | `POST /auth/logout` |
| Acción con datos | `{status, msg, ...campos}` | login: `{status, msg, user, token_can, permissions, roles, apiKey}` |
| Lectura de un recurso | `{status, data}` (Resource) | `GET /usuarios/{id}` |
| Listado paginado | `{status, data, next_cursor}` (`cursorPaginate`) o `{status, data, meta}` (`paginate`, si la UI necesita total de páginas) | `GET /notificaciones`, `GET /usuarios` |
| Creación | 201 `{status, msg, data}` | `POST /usuarios`, `POST /academico/secciones` |
| Error de dominio | `{status: 422, msg}` | "El lapso ya está cerrado" |
| Error de dominio ligado a un campo | `{status: 422, msg, errors: {campo: [msg]}}` | 2FA: `errors.otp` |
| Demasiados intentos | 429 `{status, msg}` + `Retry-After` (y `retry_after` en el reenvío del 2FA) | `AppServiceProvider` |

Respuestas que genera el framework y se dejan tal cual:

| Caso | Cuerpo |
|---|---|
| FormRequest inválido | 422 `{message, errors}` |
| Sin token / token caducado | 401 `{message: "Unauthenticated."}` |
| Error interno (`APP_DEBUG=false`) | 500 `{message: "Server Error"}` |

```php
// Controller típico de un módulo
public function store(StoreSeccionRequest $request, SeccionService $service): JsonResponse
{
    $seccion = $service->create($request->validated());

    return response()->json([
        'status' => 201,
        'msg' => __('academico.seccion_creada'),
        'data' => SeccionResource::make($seccion),
    ], 201);
}
```

## Significado de los códigos

| Código | Uso en Gedure |
|---|---|
| 400 | Credenciales incorrectas (login). |
| 401 | **Solo** "no autenticado". El frontend hace logout con cualquier 401: nunca se usa para "sin permiso". |
| 403 | Autenticado sin permiso (middleware `permission:`, Policy, token sin la ability). Siempre `{status, msg}`. |
| 404 | No existe **o** no pertenece a quien pregunta (un representante pidiendo la boleta de un estudiante ajeno recibe 404, no 403). |
| 409 | Conflicto de estado concurrente, si hace falta distinguirlo del 422. |
| 422 | Validación (campo) o regla de dominio (lapso cerrado, nota fuera de rango...). |
| 429 | Rate limiting, con `{status, msg}`. |

Orden de comprobaciones en una ruta sobre un registro: **middleware 403 → 404 → Policy 403 → `rules()` 422 → Service 422** (detalle en [permisos.md](permisos.md)).

## Validación

- Un **FormRequest por acción** en `app/Http/Requests/<Modulo>/` (`StoreXRequest`, `UpdateXRequest`, `XTargetRequest` como base de las acciones sobre `/{id}`).
- Sin `messages()`: los textos salen de `lang/es/validation.php`. **Cada campo nuevo se añade a `attributes`** (`'lapso_id' => 'lapso'`), así el mensaje sale natural ("El campo lapso es obligatorio.").
- `messages()` solo para un mensaje intencionadamente distinto del genérico.
- Reglas reutilizables en `app/Rules/` (p. ej. `Cedula`, `NotaLiteral`, `NotaNumerica`); el frontend replica las mismas reglas en `components/form/rules.js` o en el módulo.
- Reglas que dependen del estado (¿el lapso está abierto para carga?) no van en `rules()`: van en el Service, dentro de la transacción, como 422 de dominio.
- Mensajes de dominio en `lang/es/<modulo>.php`, nunca escritos a mano en el controller.

## Rutas

- Un archivo por recurso en `routes/api/<modulo>/<recurso>.api.php` (convención que ya usa `routes/api/auth/`).
- `routes/api.php` es el índice: las privadas se incluyen **dentro** de `Route::middleware('auth.full')`. `auth:sanctum` a secas solo en el flujo de login (aceptaría el token temporal del 2FA).
- Nombres de ruta `<modulo>.<recurso>.<accion>` (`academico.secciones.store`); los tests usan `route(...)`.
- Parámetros numéricos con `whereNumber('id')`; rutas estáticas (`/lapsos/actual`) antes que `/{id}`.
- URLs en español, plural y kebab-case: `/academico/periodos`, `/academico/planes-estudio`, `/notas/cargas`.

```php
// routes/api.php
Route::middleware('auth.full')->group(function () {
    Route::prefix('academico')->group(function () {
        require __DIR__.'/api/academico/periodos.api.php';
        require __DIR__.'/api/academico/lapsos.api.php';
    });
});

// routes/api/academico/lapsos.api.php
Route::post('/lapsos/{id}/cerrar', [LapsoController::class, 'cerrar'])
    ->whereNumber('id')
    ->middleware('permission:'.Permission::AcademicoLapsoCerrar->value)
    ->name('academico.lapsos.cerrar');
```

### Cómo añadir una ruta

1. Archivo en `routes/api/<modulo>/` e `include` en `routes/api.php` dentro de `auth.full` (si es privada).
2. FormRequest + `attributes` en `lang/es/validation.php`.
3. Permiso en `App\Enums\Permission` y `->middleware('permission:...')` ([permisos.md](permisos.md)).
4. Si es pública, envía correos o acepta códigos: limitador por IP en `AppServiceProvider` y `throttle:<nombre>`.
5. Respuesta `{status, msg}` (+ `data`).
6. Tests: caso feliz, 401/403, 404, 422 y la regla de dominio; añádela a `tests/Datasets/RutasPrivadas.php` (`CoberturaRutasPrivadasTest` falla si falta alguna ruta de `auth.full`) ([tests.md](tests.md)).
7. `docker compose exec app php artisan route:list --path=api`.

## Endpoints existentes

| Método y ruta | Middleware | Qué hace |
|---|---|---|
| `POST /auth/login` | `throttle:auth.login` | Credenciales (`login` = usuario/cédula o correo) → token temporal `2fa_required` (15 min) y código por correo. |
| `POST /auth/2fa` | `auth:sanctum`, `abilities:2fa_required`, throttle | Canjea el temporal por el definitivo. |
| `POST /auth/2fa/resend` | idem | Reenvía el código (25 s entre códigos). |
| `POST /auth/relogin` | `auth:sanctum` | Payload de sesión (también con el temporal). |
| `POST /auth/logout` | `auth:sanctum` | Borra el token actual. |
| `POST /auth/security/email/send` | throttle por IP | Código de restablecimiento (respuesta idéntica exista o no la cuenta). |
| `POST /auth/security/password/update` | throttle por IP | Cambia la contraseña con el código. |
| `GET /usuarios`, `GET /usuarios/{id}`, `GET /usuarios/{id}/actividad`, `GET /usuarios/{id}/estudiantes`, `GET /roles`, `GET /permisos` | `auth.full`, `permission:usuarios.usuario.show` | Personas (listado paginado con filtros, ficha, bitácora por cursor, estudiantes vinculados) y catálogo de roles y permisos. Detalle en [fase 1 §4.2-4.3](../fases/fase-1-usuarios.md#42-personas). |
| `POST /usuarios`, `POST /usuarios/{id}/activacion` | `auth.full`, `permission:usuarios.usuario.create` | Alta de una persona (contraseña aleatoria, `activated_at` null) y (re)envío del enlace de activación (rota el token; 422 si ya está activada, de baja o suspendida). |
| `PATCH /usuarios/{id}`, `POST /usuarios/{id}/suspender`, `POST /usuarios/{id}/reactivar`, `DELETE /usuarios/{id}/sesiones` | `auth.full`, `permission:usuarios.usuario.update` | Datos (solo lo enviado), suspensión con motivo opcional, reactivación y cierre de todas sus sesiones (revoca todos sus tokens). |
| `DELETE /usuarios/{id}`, `POST /usuarios/{id}/restaurar` | `auth.full`, `permission:usuarios.usuario.destroy` | Baja (SoftDeletes, nunca borra) y restauración. 422 si es uno mismo o el último owner. |
| `GET /auth/activacion/{token}`, `POST /auth/activacion/{token}` | `throttle:auth.activacion` (por IP, públicas) | Página de activación: GET devuelve `{name, email enmascarado}`; POST guarda los datos de contacto (`telefono`, `sexo`, `direccion`) y la contraseña y activa la cuenta (sin abrir sesión). 404 token desconocido o con forma inválida; 410 `{status, msg}` usado (o cuenta ya activada), caducado, de baja o suspendida. |
| `PUT /usuarios/{id}/roles`, `POST /usuarios/roles/bloque` | `auth.full`, `permission:usuarios.rol.update` | Reemplaza los roles de una persona / añade y quita roles a varias (nunca `owner`; `{updated, failed}`). Reglas en [permisos.md](permisos.md#endpoints-de-administración-y-reglas-de-owner-fase-1). |
| `PUT /usuarios/{id}/permisos` | `auth.full`, `permission:usuarios.permiso.update` | Reemplaza los permisos directos de una persona. Mismas reglas. |
| `GET /estudiantes`, `GET /estudiantes/{id}` | `auth.full`, `permission:usuarios.estudiante.show` | Listado paginado de estudiantes (`q`, `estado`, `sin_representante`) y ficha con representantes vinculados. |
| `POST /estudiantes`, `PATCH /estudiantes/{id}`, `DELETE /estudiantes/{id}` | `auth.full`, `permission:usuarios.estudiante.{create,update,destroy}` | Alta (con vínculos iniciales opcionales), edición parcial y eliminación de altas erróneas. |
| `POST /estudiantes/{id}/representantes`, `PATCH /estudiantes/{id}/representantes/{userId}`, `DELETE /estudiantes/{id}/representantes/{userId}` | `auth.full`, `permission:usuarios.estudiante.update` | Gestión de vínculos N:M con representantes (parentesco, representante principal único bajo `lockForUpdate`, bitácora del representante). |
| `GET /estudiantes/exportar` | `auth.full`, `permission:usuarios.estudiante.exportar` | Exportación `.xlsx` en streaming (OpenSpout) con los mismos filtros del listado y el representante principal. |
| `GET /mis-estudiantes`, `GET /mis-estudiantes/{id}`, `GET /mis-estudiantes/{id}/notas`, `GET /mis-estudiantes/{id}/boletas`, `GET /mis-estudiantes/{id}/boletas/{boletaId}/descargar` | `auth.full`, `permission:mis-estudiantes.estudiante.show` | Vista de solo lectura del representante sobre sus estudiantes vinculados: ficha, calificaciones sincronizadas con `boleta.lapso_hasta` publicada y listado/descarga de boletas PDF pre-generadas (`?inline=1`). `404` para estudiantes ajenos o boletas en borrador. Aplica retención por morosidad (`bloqueo_morosidad`, `403 BOLETA_BLOQUEADA_MOROSIDAD` al descargar). |
| `GET /importaciones/plantilla`, `GET /importaciones`, `POST /importaciones`, `GET /importaciones/{id}`, `GET /importaciones/{id}/filas`, `POST /importaciones/{id}/confirmar`, `DELETE /importaciones/{id}`, `GET /importaciones/{id}/errores` | `auth.full`, `permission:usuarios.usuario.importar` | Plantillas descargables (`.xlsx`/`.csv`, incluyendo columna opcional `seccion`/`curso` para inscribir en el periodo activo), subida y validación en cola (`ValidarImportacion`), previsualización de filas, confirmación idempotente en cola (`AplicarImportacion`, con `GrantGuard` 403), descarte y CSV de errores. Detalle en [fase 1 §4.7](../fases/fase-1-usuarios.md#47-importación). |
| `GET /academico/periodos`, `GET /academico/periodos/{id}`, `POST /academico/periodos`, `PATCH /academico/periodos/{id}`, `DELETE /academico/periodos/{id}`, `POST /academico/periodos/{id}/activar`, `POST /academico/periodos/{id}/cerrar` | `auth.full`, `permission:academico.periodo.{show,create,update,destroy}` | CRUD y ciclo de vida manual de periodos escolares (creación con 3 lapsos, único periodo activo, cierre solo con los 3 lapsos cerrados, borrado solo en borrador sin secciones). Detalle en [fase 2 §4.1](../fases/fase-2-academico.md#41-periodos-escolares-y-lapsos-periodosapiphp-lapsosapiphp). |
| `GET /academico/periodos/{id}/transicion`, `POST /academico/periodos/{id}/transicion`, `POST /academico/periodos/{id}/copiar-secciones` | `auth.full`, `permission:academico.periodo.update` / `academico.seccion.create` | Previsualización y ejecución idempotente de transición de periodo (promoción, elección de mención para 6.º grado de Primaria, egreso, repitiente y materias pendientes con advertencia > 2) y clonado idempotente de secciones activas (con guías y asignaciones opcionales). |
| `PATCH /academico/lapsos/{id}`, `POST /academico/lapsos/{id}/activar`, `POST /academico/lapsos/{id}/abrir-carga`, `POST /academico/lapsos/{id}/cerrar-carga`, `POST /academico/lapsos/{id}/cerrar` | `auth.full`, `permission:academico.periodo.update` / `academico.lapso.{abrir,cerrar}` | Edición de fechas/nombre dentro del periodo y ciclo de vida secuencial de los 3 lapsos (`pendiente` → `activo` → `cerrado`) más apertura/cierre de carga de notas. |
| `GET /academico/planes-estudio`, `GET /academico/planes-estudio/{id}`, `POST /academico/planes-estudio`, `PATCH /academico/planes-estudio/{id}`, `DELETE /academico/planes-estudio/{id}`, `POST /academico/planes-estudio/{id}/grados`, `POST /academico/planes-estudio/{id}/grados/plantilla`, `PATCH /academico/grados/{id}`, `DELETE /academico/grados/{id}`, `PUT /academico/grados/{id}/pensum` | `auth.full`, `permission:academico.plan.{show,create,update,destroy}` | Planes de estudio (Primaria + menciones dinámicas de Media Técnica con código del ministerio), grados editables con plantilla rápida 1.º–6.º y sincronización de pensum. Detalle en [fase 2 §4.2](../fases/fase-2-academico.md#42-planes-de-estudio-grados-materias-y-pensum-planesapiphp-materiasapiphp). |
| `GET /academico/materias`, `POST /academico/materias`, `PATCH /academico/materias/{id}`, `DELETE /academico/materias/{id}` | `auth.full`, `permission:academico.plan.{show,create,update,destroy}` | Catálogo único de materias (incluyendo marca `es_pasantia`, bloqueo 422 al borrar si está en uso). |
| `GET /academico/secciones`, `GET /academico/secciones/{id}`, `POST /academico/secciones`, `PATCH /academico/secciones/{id}`, `DELETE /academico/secciones/{id}`, `PUT /academico/secciones/{id}/asignaciones` | `auth.full`, `permission:academico.seccion.{show,create,update,destroy}` (+ `SeccionPolicy`) | Secciones por periodo/grado y sincronización de profesores por materia del pensum. Acotado a las secciones asignadas o guiadas para profesores con solo `academico.seccion.show`. Detalle en [fase 2 §4.3](../fases/fase-2-academico.md#43-secciones-asignaciones-inscripciones-y-materias-pendientes-seccionesapiphp-inscripcionesapiphp). |
| `GET /academico/secciones/{id}/inscripciones`, `POST /academico/secciones/{id}/inscripciones`, `POST /academico/secciones/{id}/inscripciones/ordenar-lista`, `PATCH /academico/inscripciones/{id}`, `DELETE /academico/inscripciones/{id}`, `POST /academico/inscripciones/{id}/materias-pendientes`, `PATCH /academico/materias-pendientes/{id}`, `DELETE /academico/materias-pendientes/{id}` | `auth.full`, `permission:academico.seccion.show` / `academico.inscripcion.{create,update,destroy}` | Inscripción individual o en bloque (`{created, failed}`), ordenamiento alfabético de lista, traslado en el mismo periodo, retiro, borrado (422 si existen notas asociadas) y gestión de materias pendientes en Media Técnica (aviso si supera 2). |
| `GET /notas/panel`, `GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`, `PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`, `PATCH /notas/lapso/{id}/corregir`, `POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir`, `GET /notas/secciones/{seccionId}/historial` | `auth.full`, `permission:notas.nota.{show,update,corregir}` (+ `NotaPolicy`) | Hub de carga por periodo/lapso, planilla numérica (1–20) o cualitativa de Primaria (A–E + descripción), guardado en lote con carga abierta, corrección post-cierre con motivo obligatorio y bitácora inmutable paginada por cursor (`notas_historial`). Detalle en [fase 3 §4.1](../fases/fase-3-notas.md#41-carga-de-notas-de-lapso-corrección-e-historial-routesapinotasnotasapiphp). |
| `GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`, `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones`, `PATCH /notas/cuaderno/evaluaciones/{id}`, `DELETE /notas/cuaderno/evaluaciones/{id}`, `PUT /notas/cuaderno/evaluaciones/{id}/calificaciones`, `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar` | `auth.full`, `permission:notas.nota.{show,update}` (+ `NotaPolicy`) | Cuaderno de evaluaciones parciales opcional (Media Técnica): ponderación hasta 100%, calificaciones parciales `0–20`, proyección en vivo y volcado en un clic a `notas_lapso` (`origen = cuaderno`). Detalle en [fase 3 §4.2](../fases/fase-3-notas.md#42-cuaderno-de-evaluaciones-opcional-routesapinotascuadernoapiphp). |
| `GET /notas/secciones/{seccionId}/revisiones`, `PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision`, `POST /notas/materias-pendientes/{id}/evaluaciones`, `GET /notas/secciones/{seccionId}/final-primaria`, `PUT /notas/secciones/{seccionId}/final-primaria` | `auth.full`, `permission:notas.nota.{show,update}` / `notas.revision.update` (+ `NotaPolicy`) | Revisiones finales (1.ª y 2.ª forma) y momentos `1..4` de materias pendientes en Media Técnica; confirmación en lote del literal final anual y apreciación descriptiva de Primaria. Detalle en [fase 3 §4.3](../fases/fase-3-notas.md#43-revisión-materias-pendientes-y-final-de-primaria-routesapinotascierreapiphp). |
| `GET /notas/secciones/{seccionId}/sabana`, `GET /notas/secciones/{seccionId}/sabana/exportar` | `auth.full`, `permission:notas.nota.{show,update,corregir}` (+ `NotaPolicy`) / `notas.sabana.exportar` | Sábana digital consolidada de la sección (L1/L2/L3, promedio, revisión, definitiva, pendientes / final Primaria) y exportación `.xlsx` en streaming (OpenSpout). Detalle en [fase 3 §4.4](../fases/fase-3-notas.md#44-sábana-digital-y-consulta-del-representante-routesapinotassabanaapiphp-y-mis-estudiantesapiphp). |
| `GET /documentos/plantel`, `PUT /documentos/plantel`, `GET/POST/DELETE /documentos/plantel/escudo` | `auth.full`, `permission:documentos.plantel.update` (lectura también con `boleta.show` \| `oficial.show`) | Configuración institucional del plantel (nombre, código DEA, RIF, ubicación, autoridades firmantes) y escudo PNG optimizado. Detalle en [fase 4 §7.1](../fases/fase-4-documentos.md#71-configuración-del-plantel). |
| `GET /documentos/boletas/secciones/{seccionId}`, `POST /documentos/boletas/{secciones\|periodos}/{id}/lotes`, `GET /documentos/boletas/lotes/{loteId}`, `POST /documentos/boletas/inscripciones/{inscripcionId}`, `POST /documentos/boletas/{secciones\|periodos}/{id}/{publicar\|despublicar}`, `POST /documentos/boletas/{boletaId}/{publicar\|despublicar}`, `GET /documentos/boletas/{boletaId}/descargar`, `GET /documentos/boletas/secciones/{seccionId}/zip` | `auth.full`, `permission:documentos.boleta.{show,generar,publicar}` (+ `BoletaPolicy`) | Boletas PDF acumulativas por estudiante y periodo (`UNIQUE (inscripcion_id)`), pre-generadas en cola `default`, publicación controlada, descarga individual (`?inline=1`), ZIP desde disco y detección de `desactualizada`. Detalle en [fase 4 §7.2](../fases/fase-4-documentos.md#72-boletas-pdf). |
| `GET /documentos/plantillas`, `POST/DELETE /documentos/plantillas/{plantillaId}/archivo`, `GET /documentos/plantillas/{plantillaId}/descargar` | `auth.full`, `permission:documentos.plantilla.update` (lectura también con `oficial.generar`) | Gestión de las 4 plantillas Word (`.docx`) oficiales del MPPE: catálogo de marcadores `${...}`, descarga actual o base (`?base=1`), subida validada con `TemplateProcessor` y restauración a base. Detalle en [fase 4 §7.3](../fases/fase-4-documentos.md#73-plantillas-word-del-ministerio). |
| `GET /documentos/oficiales`, `GET /documentos/oficiales/{documentoId}`, `POST /documentos/oficiales/{resumen-final\|notas-certificadas\|constancia-estudios}`, `GET /documentos/oficiales/{documentoId}/descargar` | `auth.full`, `permission:documentos.oficial.{show,generar}` | Emisión `.docx` de Resumen Final (en cola `default`), Notas Certificadas y Constancia de Estudios (descarga inmediata), historial paginado y descarga autenticada. Detalle en [fase 4 §7.4](../fases/fase-4-documentos.md#74-documentos-oficiales-docx). |
| `GET/PUT /finanzas/configuracion`, `GET/POST /finanzas/tasas`, `POST /finanzas/tasas/sincronizar`, `GET/POST/PUT /finanzas/conceptos` | `auth.full`, `permission:finanzas.{configuracion,tasa,concepto}.update` (lecturas compartidas con `deuda.show`/`monedero.show`/`deuda.create`) | Parámetros financieros, política de morosidad, generación automática mensual, tasa oficial del BCV (sincronización + manual + historial) y catálogo de conceptos de cobro y tarifas. Detalle en [fase 5 §6.1](../fases/fase-5-finanzas.md#61-administración-financiera-apiv1finanzas). |
| `GET /finanzas/resumen`, `GET /finanzas/deudas`, `GET /finanzas/deudas/por-estudiante`, `GET /finanzas/representantes`, `POST /finanzas/deudas`, `GET /finanzas/deudas/{id}`, `POST /finanzas/deudas/{id}/{abonos\|exonerar\|anular}` | `auth.full`, `permission:finanzas.deuda.{show,create,update}` | Resumen de cartera, deudas individuales (periodo activo por defecto), filtros `lote_id` y `estado=abiertas\|cerradas` (orden cronológico en abiertas), vista agrupada por estudiante, búsqueda de representantes, abonos (`taquilla`/`monedero`), exoneración y anulación con reverso automático de monedero. |
| `POST /finanzas/lotes/previsualizar`, `GET/POST /finanzas/lotes`, `GET /finanzas/lotes/{id}` | `auth.full`, `permission:finanzas.deuda.{show,create}` | Previsualización síncrona, encolado en `default` (`202`), seguimiento con conteo de cobro (`pagadas`/`abiertas`/`exoneradas`) e incidencias por estudiante. |
| `GET /finanzas/monederos`, `GET /finanzas/monederos/{userId}`, `POST /finanzas/monederos/{userId}/ajuste`, `POST /finanzas/monederos/transferir` | `auth.full`, `permission:finanzas.monedero.{show,update,transferir}` | Monederos en USD referencial, libro mayor inmutable con snapshot BCV original por recarga, ajustes manuales (`auto_aplicar_deudas`) y transferencias bajo `lockForUpdate`. |
| `GET /finanzas/morosidad`, `POST /finanzas/exenciones`, `DELETE /finanzas/exenciones/{id}` | `auth.full`, `permission:finanzas.deuda.{show,update}` | Listado de estudiantes morosos (alineado con `bloquear_alcance`: `estudiante` o `representante`) y gestión de exenciones/convenios de pago auditados. |
| `GET /mis-finanzas/resumen`, `GET /mis-finanzas/deudas`, `POST /mis-finanzas/deudas/{id}/pagar`, `GET /mis-finanzas/movimientos`, `GET /mis-finanzas/transferencias/destinatario`, `POST /mis-finanzas/transferencias` | `auth.full`, `permission:mis-finanzas.{cuenta.show,monedero.transferir}` (`throttle` en transferencias) | Autoservicio financiero del representante: resumen con hijos y tasa BCV, deudas propias (`estado=abiertas\|cerradas`, `mes_correspondiente`), pago desde monedero (`404` si ajena), movimientos propios y transferencia por `username` exacto cuando está habilitada. Detalle en [fase 5 §6.2](../fases/fase-5-finanzas.md#62-autoservicio-del-representante-apiv1mis-finanzas). |
| `GET/POST /finanzas/cuentas-bancarias`, `PUT /finanzas/cuentas-bancarias/{id}` | `auth.full`, `permission:finanzas.configuracion.update` (lectura también con `pago.show` \| `conciliacion.create`) | CRUD de cuentas bancarias receptoras del plantel (transferencia, Pago Móvil, perfil `bdv`/`bicentenario`/`generico_*` y `parser_config`). Detalle en [fase 6 §6.1](../fases/fase-6-pagos.md#61-administración-financiera-apiv1finanzas). |
| `GET /finanzas/pagos`, `GET /finanzas/pagos/{id}`, `GET /finanzas/pagos/{id}/comprobante`, `POST /finanzas/pagos/{id}/{aprobar\|rechazar}` | `auth.full`, `permission:finanzas.pago.{show,verificar}` | Listado paginado con resumen, detalle con movimientos candidatos y tasa sugerida, entrega privada del comprobante (`nosniff`, `no-store`), aprobación manual (`auto_aplicar_deudas`, observación obligatoria sin movimiento) y rechazo con motivo. |
| `GET /finanzas/conciliaciones/plantilla`, `POST /finanzas/conciliaciones/previsualizar`, `GET/POST /finanzas/conciliaciones`, `GET /finanzas/conciliaciones/{id}`, `POST /finanzas/conciliaciones/reconciliar`, `GET /finanzas/movimientos-bancarios`, `POST /finanzas/movimientos-bancarios/{id}/{ignorar\|restaurar}` | `auth.full`, `permission:finanzas.{conciliacion.create,pago.show,pago.verificar}` | Plantilla genérica (`.xlsx`/`.csv`), previsualización síncrona, encolado de `ProcesarConciliacionBancaria` (BDV PDF/Excel, Bicentenario o genérico), re-conciliación y gestión de movimientos importados (ignorar/restaurar). |
| `GET /mis-finanzas/cuentas-bancarias`, `GET/POST /mis-finanzas/pagos`, `GET /mis-finanzas/pagos/{id}/comprobante`, `POST /mis-finanzas/pagos/{id}/cancelar` | `auth.full`, `permission:mis-finanzas.{cuenta.show,pago.create}` | Cuentas bancarias activas + catálogo `bancos_ve`, historial propio, reporte (`multipart/form-data`, banco origen obligatorio, referencia ≥ 6 caracteres, comprobante opcional ≤ 5 MB, auto-conciliación inmediata), descarga privada y cancelación (`404` ante pagos ajenos). Detalle en [fase 6 §6.2](../fases/fase-6-pagos.md#62-autoservicio-del-representante-apiv1mis-finanzas). |
| `GET /publico/noticias`, `GET /publico/noticias/{slug}`, `GET /publico/noticias/{slug}/portada`, `GET /publico/noticias/{slug}/imagenes/{imagen}`, `POST /publico/contacto` | públicas (`throttle:contacto` en contacto) | Noticias públicas publicadas con portada/galería privada entregada por controlador (`nosniff`) y formulario público de contacto (honeypot `website`, correlativo `SOP-YYYY-NNNN`). Detalle en [fase 7 §5.1](../fases/fase-7-comunicacion.md#51-públicas-sin-autenticación). |
| `GET /notificaciones`, `GET /notificaciones/no-leidas`, `POST /notificaciones/{notificacion}/leer`, `POST /notificaciones/leer-todas` | `auth.full` | Feed persistente de notificaciones paginado con `cursorPaginate()` (`created_at DESC, id DESC`), contador de no leídas y marcado individual/masivo. |
| `GET/PUT /cuenta/perfil`, `PUT /cuenta/password`, `POST /cuenta/email/{solicitar\|confirmar}`, `GET/DELETE /cuenta/sesiones`, `DELETE /cuenta/sesiones/{token}`, `PUT/DELETE /cuenta/tours`, `GET/PUT /cuenta/notificaciones` | `auth.full` | Perfil propio (`username` de solo lectura), cambio de contraseña (revoca las demás sesiones + `PasswordChangedMail`), cambio de correo propio verificado (contraseña actual + código al correo nuevo en cola `high`, revoca las demás sesiones y avisa al correo anterior), listado/revocación de sesiones activas (`SessionRevocation`; incluye dispositivo `desktop`/`mobile`/`tablet`, navegador, SO e IP ofuscada), persistencia/reinicio de guías interactivas vistas (tope 300) y preferencias de notificaciones por usuario (`users.notification_preferences`). |
| `GET/POST /ayuda/reportes` | `auth.full` | Historial propio y creación de reportes internos de soporte (duda, error o sugerencia) con código `SOP-YYYY-NNNN`. |
| `GET /comunicacion/cartelera/comunicados`, `GET /comunicacion/cartelera/comunicados/{comunicado}`, `GET /comunicacion/cartelera/noticias`, `GET /comunicacion/cartelera/noticias/{slug}`, `.../portada`, `.../imagenes/{imagen}` | `auth.full` | Cartelera interna: comunicados dirigidos al usuario (marcado automático de lectura al abrir) y noticias publicadas (públicas y privadas) con portada y galería. |
| `GET/POST/PUT/DELETE /comunicacion/comunicados`, `POST /comunicacion/comunicados/preview-audiencia`, `POST /comunicacion/comunicados/{comunicado}/{publicar\|archivar}`, `GET /comunicacion/comunicados/{comunicado}/lecturas` | `auth.full`, `permission:comunicacion.comunicado.{show,create,update,destroy}` | Gestión de comunicados: borradores, vista previa de audiencia destinataria, publicación asíncrona en cola `events` (`EnviarComunicado`, `202`, correo opcional en `emails`), archivado y seguimiento paginado de lecturas. |
| `GET/POST/PUT/DELETE /comunicacion/noticias`, `POST /comunicacion/noticias/{noticia}/{publicar\|archivar}`, `GET/POST/DELETE /comunicacion/noticias/{noticia}/portada`, `POST/GET/DELETE /comunicacion/noticias/{noticia}/imagenes`, `PATCH /comunicacion/noticias/{noticia}/imagenes/orden` | `auth.full`, `permission:comunicacion.noticia.{show,create,update,destroy}` | Gestión de noticias públicas/privadas en disco privado `local`: metadatos, publicación/archivado, portada y galería de hasta 8 imágenes con reordenamiento y pies de foto. |
| `GET /comunicacion/soporte`, `GET /comunicacion/soporte/{reporte}`, `PATCH /comunicacion/soporte/{reporte}` | `auth.full`, `permission:comunicacion.soporte.{show,update}` | Bandeja unificada de reportes internos (`panel`) y mensajes web (`contacto_web`), cambio de estado y respuesta con notificación/correo opcional. |
| `GET /publico/preseleccion/activa`, `POST /publico/preseleccion/solicitudes`, `POST /publico/preseleccion/consultar` | públicas (`throttle:preseleccion`, `throttle:preseleccion.consulta`) | Convocatoria abierta y grados activos, envío de solicitud con honeypot `website` (`SolicitudRecibidaMail` + `preseleccion_recibida`) y consulta pública por `POST` (`codigo` + cédula del representante). Detalle en [fase 8 §5.1](../fases/fase-8-preseleccion.md#51-públicos-routesapipublicoapiphp-sin-autenticación). |
| `GET/POST /preseleccion/convocatorias`, `GET/PUT/DELETE /preseleccion/convocatorias/{convocatoria}`, `POST /preseleccion/convocatorias/{convocatoria}/{abrir\|cerrar}` | `auth.full`, `permission:preseleccion.convocatoria.{show,update}` | CRUD y ciclo de vida de convocatorias y matriz de cupos por grado (máximo una `abierta` a la vez). Detalle en [fase 8 §5.2](../fases/fase-8-preseleccion.md#52-administración-routesapipreseleccionapiphp-authfull--permisos-preseleccion). |
| `GET /preseleccion/solicitudes`, `GET /preseleccion/solicitudes/exportar`, `GET /preseleccion/solicitudes/{solicitud}`, `PATCH/DELETE /preseleccion/solicitudes/{solicitud}`, `POST /preseleccion/solicitudes/{solicitud}/{estado\|citar\|rechazar\|aceptar}` | `auth.full`, `permission:preseleccion.solicitud.{show,revisar,aceptar}` | Bandeja filtrada con `resumen_estados`, exportación `.xlsx` (OpenSpout), expediente con coincidencias, edición previa, cambio de estado (correo opcional desmarcado por defecto), citas, rechazo y aceptación atómica con inscripción opcional. |
| `POST /webpush/subscribe`, `POST /webpush/unsubscribe` | `auth.full`, `throttle:webpush` | Registro/actualización y baja de suscripciones Web Push ligadas al token Sanctum actual (tope 10, `PushEndpoint` anti-SSRF). Detalle en [fase 9 §4](../fases/fase-9-webpush-pwa.md#4-endpoints-de-la-api-apiv1-y-sesión). |

Los enlaces que se envían por correo (activación: `/auth/activar/{token}`) se construyen con `FRONTEND_URL` (`config('app.frontend_url')`, por defecto `APP_URL`), la URL pública de la SPA. Detalle de la activación en [fase 1 §4.4](../fases/fase-1-usuarios.md#44-activación-pública-routesapiauthactivacionapiphp-fuera-de-authfull).

Payload de sesión: `{status, msg, user: {id, name, username, email, tiene_estudiantes, tiene_finanzas, unread_notifications_count}, token_can, permissions: {"modulo.recurso.accion": true}, roles: ["admin"], is_owner: false, tours: {}, webpush_server: null|"...", apiKey?}`. `permissions` es siempre un objeto (directos y por rol; el owner trae `{}` porque pasa por `Gate::before`, así que el cliente usa `is_owner`). Con el token temporal del 2FA el acceso va vacío: `permissions: {}`, `roles: []`, `is_owner: false`, `tours: {}`, `webpush_server: null`. `user.tiene_estudiantes` y `user.tiene_finanzas` (que incluye deudas, monedero o pagos reportados propios) controlan la visibilidad de los menús «Mis estudiantes» y «Mis finanzas». Ver [permisos.md](permisos.md).

## Idioma y zona horaria

`APP_LOCALE=es` por defecto. `msg`, comentarios, correos y nombres de tests en español. Identificadores de código: ver [convenciones.md](convenciones.md). La BD y `APP_TIMEZONE` se mantienen en `UTC` para los `timestamps`, y `SCHOOL_TIMEZONE=America/Caracas` (`config('app.school_timezone')`) define la fecha «hoy» del colegio para inscripciones y transiciones.
