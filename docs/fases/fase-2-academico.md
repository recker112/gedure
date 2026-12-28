# Fase 2 · Estructura académica (documento de diseño)

> **Estado: implementada (2026-12-17).** Implementada por PRs según el §7 (método de trabajo en [roadmap.md](../roadmap.md#método-de-trabajo-por-fase)).

## 1. Objetivo y alcance

Dar al colegio la estructura académica completa sobre la que operarán la carga de notas (Fase 3), las boletas y documentos oficiales (Fase 4) y las mensualidades/deudas (Fase 5): periodos escolares y lapsos con ciclo de vida administrado, planes de estudio con código del ministerio (Primaria y menciones dinámicas de Media Técnica), catálogo único de materias, pensum por grado, secciones, asignaciones profesor–materia–sección, inscripciones y transición de periodo escolar con promoción y materias pendientes.

| Dentro de la fase 2 | Fuera (fase en la que llega) |
|---|---|
| Periodos escolares (uno activo a la vez) y sus 3 lapsos con ciclo de vida (`activar`, `abrir-carga`, `cerrar-carga`, `cerrar`) | Carga y modificación de notas por lapso, recuperación y registro de cambios de notas (fase 3) |
| **Transición de periodo escolar:** promoción masiva al grado siguiente, egreso de 6.º año, elección de mención al pasar de Primaria a 1.º año y registro de materias pendientes | Cálculo automático de promedios y promoción condicionada por notas reales (se integra en fase 3 sobre este mismo motor) |
| **Planes de estudio** con código del ministerio: **Primaria** (1.º–6.º grado) y **N menciones dinámicas de Media Técnica** (1.º–6.º año, p. ej. Telemática, Administración, Contabilidad; sin media general) | Generación de boletas PDF, resumen final y notas certificadas en Word del ministerio (fase 4) |
| **Grados editables por plan** con plantilla rápida (1.º–6.º) y orden explícito de promoción | Deudas, lotes de mensualidades y cobros por inscripción (fase 5) |
| **Catálogo único de materias** y **pensum por grado** (incluyendo marca de `es_pasantia` para 6.º año) | Pre-inscripción pública de nuevos ingresos (fase 8) |
| **Secciones** por periodo y grado, **asignaciones** profesor–materia–sección y vista acotada para profesores (`academico.seccion.show`) | Notificaciones persistentes / tiempo real al abrir carga de notas (fase 7) |
| **Inscripciones** manuales y en bloque desde Secciones, numeración alfabética de lista, cambio de sección, retiro y **materias pendientes** (Media Técnica) | |
| Columna opcional `seccion` (alias `curso`) en la importación masiva de `representantes_estudiantes` (inscribe en el periodo activo) | |
| Bloqueo 422 al borrar un estudiante con inscripciones (`DELETE /estudiantes/{id}`) y resumen de inscripción actual en ficha de estudiante y `mis-estudiantes` | |

## 2. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): clases y tablas en español ASCII con `#[Table]` explícita; FKs con `restrictOnDelete()` por defecto en datos académicos para que nunca se borre en cascada un historial escolar.

### 2.1 `periodos_escolares` (`Academico\PeriodoEscolar`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `nombre` | `string(30)` **unique** | Ej. `2026-2027`. |
| `fecha_inicio`, `fecha_fin` | `date` | `fecha_fin > fecha_inicio`. |
| `estado` | `string(20)` (enum `EstadoPeriodo`: `borrador`, `activo`, `cerrado`) | **Como mucho un periodo `activo` a la vez** (garantizado por Service con `lockForUpdate`). Índice. |
| `abierto_at`, `cerrado_at` | `timestamp` nullable | |
| `cerrado_por` | FK `users` nullable, `nullOnDelete` | |
| `timestamps` | | |

Reglas de ciclo de vida:
- Al crear un periodo nace en `borrador` y se crean automáticamente sus **3 lapsos** (`1.er Lapso`, `2.º Lapso`, `3.er Lapso`) en estado `pendiente` (repartiendo sus fechas de forma equitativa dentro del rango del periodo, editables luego).
- **Activar (`borrador` → `activo`):** 422 si ya existe otro periodo `activo`.
- **Cerrar (`activo` → `cerrado`):** 422 si algún lapso no está `cerrado`.
- **Eliminar (`DELETE`):** solo en `borrador` y sin secciones registradas (422 en caso contrario).

### 2.2 `lapsos` (`Academico\Lapso`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `periodo_escolar_id` | FK `periodos_escolares`, `cascadeOnDelete` | Solo se borra en cascada cuando el periodo en `borrador` se elimina sin datos. |
| `numero` | `unsignedTinyInteger` | `1`, `2` o `3`. Único `(periodo_escolar_id, numero)`. |
| `nombre` | `string(40)` | Ej. `1.er Lapso`. |
| `fecha_inicio`, `fecha_fin` | `date` | Dentro del rango del periodo; `fecha_fin >= fecha_inicio`. |
| `estado` | `string(20)` (enum `EstadoLapso`: `pendiente`, `activo`, `cerrado`) | Como mucho un lapso `activo` por periodo. |
| `carga_abierta` | `boolean` default `false` | Solo puede ser `true` mientras `estado = activo`. |
| `activado_at`, `cerrado_at` | `timestamp` nullable | |
| `cerrado_por` | FK `users` nullable, `nullOnDelete` | |
| `timestamps` | | |

Ciclo de vida del lapso (en `PeriodoService` / `LapsoService` bajo `lockForUpdate` sobre el periodo):
1. **Activar lapso (`pendiente` → `activo`):** exige que el periodo esté `activo`, que no haya otro lapso `activo` y que el lapso anterior (`numero - 1`) ya esté `cerrado` (si `numero > 1`). Arranca con `carga_abierta = false`.
2. **Abrir carga de notas:** exige `estado = activo` y `carga_abierta = false`.
3. **Cerrar carga de notas:** exige `estado = activo` y `carga_abierta = true`. (Reversible: se puede volver a abrir mientras el lapso siga `activo`.)
4. **Cerrar lapso (`activo` → `cerrado`):** exige `estado = activo`; fuerza `carga_abierta = false`, registra `cerrado_at` y `cerrado_por`. En Fase 3 bloquea la edición de notas del lapso.

### 2.3 `planes_estudio` (`Academico\PlanEstudio`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `nombre` | `string(100)` **unique** | Ej. `Educación Primaria`, `Telemática`, `Administración`, `Contabilidad`. |
| `codigo_ministerio` | `string(30)` **unique** | Código oficial MPPE (usado en resúmenes finales y certificaciones de Fase 4). |
| `nivel` | `string(20)` (enum `NivelEducativo`: `primaria`, `media_tecnica`) | Sin media general: primaria es 1.º–6.º grado y cada mención técnica cubre 1.º–6.º año. |
| `escala` | `string(20)` (enum `EscalaEvaluacion`: `literal`, `numerica`) | `literal` (A–E) en primaria, `numerica` (1–20) en media técnica. |
| `activo` | `boolean` default `true` | Desactivar impide crear nuevas secciones con este plan sin romper el historial. |
| `timestamps` | | |

### 2.4 `grados` (`Academico\Grado`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `plan_estudio_id` | FK `planes_estudio`, `restrictOnDelete` | |
| `orden` | `unsignedTinyInteger` | Posición dentro del plan (`1`, `2`, `3`...). Define la secuencia de promoción (`orden + 1`). Único `(plan_estudio_id, orden)`. |
| `nombre` | `string(60)` | Ej. `1.er Grado`, `3.er Año`. |
| `nombre_corto` | `string(20)` | Ej. `1G`, `3A`. |
| `es_egreso` | `boolean` default `false` | `true` en el grado terminal que egresa del plantel (p. ej. 6.º año de mención). En 6.º grado de Primaria es `false` porque el estudiante promueve a 1.º año de una mención. |
| `timestamps` | | |

**Plantilla rápida (decisión 1):** los grados son editables por plan, con una acción `POST /academico/planes-estudio/{id}/grados/plantilla` (y opción al crear el plan) que genera 1.º–6.º grado para Primaria (`es_egreso = false`) o 1.º–6.º año para Media Técnica (`es_egreso = true` en el 6.º año).

### 2.5 `materias` (`Academico\Materia`)

Catálogo único del plantel (una materia como `Matemática` existe una sola vez y se vincula a cada grado por el pensum).

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `codigo` | `string(20)` **unique** | Normalizado en mayúsculas ASCII (ej. `MAT`, `CAST`, `PROG1`, `PAS`). |
| `nombre` | `string(120)` **unique** | |
| `nombre_corto` | `string(40)` | Para tablas, boletas y columnas compactas. |
| `area` | `string(80)` nullable | Agrupación informativa (Ciencias, Humanidades, Técnica…). |
| `es_pasantia` | `boolean` default `false` | Marca la pasantía profesional de 6.º año (Fase 3/4). |
| `activa` | `boolean` default `true` | |
| `timestamps` | | |

### 2.6 `pensum_materias` (`Academico\PensumMateria`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `grado_id` | FK `grados`, `cascadeOnDelete` | |
| `materia_id` | FK `materias`, `restrictOnDelete` | |
| `orden` | `unsignedTinyInteger` default `1` | Orden de aparición en listas y boletas. |
| `horas_semanales` | `unsignedTinyInteger` nullable | Informativo (horarios/ministerio). |
| `obligatoria` | `boolean` default `true` | |
| `timestamps` | | |

Único `(grado_id, materia_id)`. No se permite quitar del pensum una materia que ya tenga asignaciones activas en secciones de ese grado (422).

### 2.7 `secciones` (`Academico\Seccion`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `periodo_escolar_id` | FK `periodos_escolares`, `restrictOnDelete` | |
| `grado_id` | FK `grados`, `restrictOnDelete` | |
| `letra` | `string(10)` | Normalizada en mayúsculas (ej. `A`, `B`, `U`). Único `(periodo_escolar_id, grado_id, letra)`. |
| `codigo` | `string(30)` nullable | Código corto único por periodo (ej. `3A-TEL`, `1G-A`) para búsquedas y la columna `seccion`/`curso` de la importación masiva. Único `(periodo_escolar_id, codigo)`. |
| `capacidad` | `unsignedSmallInteger` nullable | Cupo orientativo (aviso en UI si se supera, no bloqueo duro). |
| `docente_guia_id` | FK `users` nullable, `nullOnDelete` | Profesor guía opcional (debe tener rol `profesor` y no estar de baja). |
| `activa` | `boolean` default `true` | |
| `timestamps` | | |

### 2.8 `asignaciones` (`Academico\Asignacion`)

Relación profesor–materia–sección.

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `seccion_id` | FK `secciones`, `restrictOnDelete` | |
| `materia_id` | FK `materias`, `restrictOnDelete` | Debe pertenecer al pensum de `seccion.grado_id` (regla del Service, 422). |
| `profesor_id` | FK `users`, `restrictOnDelete` | Debe tener rol `profesor` y no estar de baja (422). |
| `timestamps` | | |

Único `(seccion_id, materia_id)` e índice `(profesor_id, seccion_id)`. Si cambia el docente en mitad de año, se actualiza `profesor_id` sobre la misma asignación (en Fase 3 las notas ya cargadas siguen ligadas a la sección/materia).

### 2.9 `inscripciones` (`Academico\Inscripcion`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `periodo_escolar_id` | FK `periodos_escolares`, `restrictOnDelete` | Redundante con `seccion.periodo_escolar_id` a propósito para garantizar `UNIQUE (estudiante_id, periodo_escolar_id)` en BD. |
| `seccion_id` | FK `secciones`, `restrictOnDelete` | |
| `estudiante_id` | FK `estudiantes`, `restrictOnDelete` | Solo estudiantes con `estado = activo` al inscribir (422 si está retirado o egresado). |
| `numero_lista` | `unsignedSmallInteger` nullable | Se asigna al inscribir o se recalcula alfabéticamente por `(apellidos, nombres)` con una acción explícita. |
| `estado` | `string(20)` (enum `EstadoInscripcion`: `activa`, `promovida`, `repitiente`, `egresada`, `retirada`) | Por defecto `activa`. Índice `(seccion_id, estado)`. |
| `fecha_inscripcion` | `date` | Por defecto hoy. |
| `inscrito_por` | FK `users` nullable, `nullOnDelete` | |
| `retirado_at` | `timestamp` nullable | |
| `observaciones` | `string(255)` nullable | |
| `timestamps` | | |

Restricciones e integración con Fase 1:
- Único `(estudiante_id, periodo_escolar_id)`: un estudiante no puede estar inscrito en dos secciones del mismo periodo escolar (cambiarlo de sección actualiza `seccion_id` dentro del mismo periodo).
- `EstudianteService::eliminar()` ahora comprueba `$estudiante->inscripciones()->exists()` y responde **422** (*«No se puede eliminar un estudiante con historial académico»*).

### 2.10 `materias_pendientes` (`Academico\MateriaPendiente`)

| Columna | Tipo | Nota |
|---|---|---|
| `id` | PK | |
| `inscripcion_id` | FK `inscripciones`, `restrictOnDelete` | Inscripción del nuevo periodo donde el estudiante arrastra la pendiente. |
| `estudiante_id` | FK `estudiantes`, `restrictOnDelete` | Índice `(estudiante_id, estado)`. |
| `materia_id` | FK `materias`, `restrictOnDelete` | Materia que quedó pendiente. |
| `grado_origen_id` | FK `grados`, `restrictOnDelete` | Grado de origen en el que reprobó la materia. |
| `estado` | `string(20)` (enum `EstadoMateriaPendiente`: `pendiente`, `aprobada`, `reprobada`) | Por defecto `pendiente`. |
| `resuelta_at` | `timestamp` nullable | |
| `observaciones` | `string(255)` nullable | |
| `timestamps` | | |

Único `(inscripcion_id, materia_id)`.
- **Regla aprobada (decisión 2):** solo aplica cuando el grado de origen pertenece a `NivelEducativo::MediaTecnica` (422 si se intenta registrar una pendiente en Primaria). Tope orientativo de **2 materias pendientes** por inscripción: si se superan, el endpoint acepta el registro y devuelve `advertencias` en la respuesta para mostrar un aviso claro en la UI (sin bloqueo duro ante casos excepcionales autorizados).

### 2.11 Relaciones y enums nuevos

```php
// App\Models\Usuarios\Estudiante (se añaden)
inscripciones(): HasMany<Academico\Inscripcion>
inscripcionActual(): HasOne<Academico\Inscripcion>    // del periodo activo
materiasPendientes(): HasMany<Academico\MateriaPendiente>

// App\Models\User (se añaden)
asignaciones(): HasMany<Academico\Asignacion>         // FK profesor_id
seccionesGuiadas(): HasMany<Academico\Seccion>        // FK docente_guia_id
```

Enums en `app/Enums/Academico/`: `EstadoPeriodo`, `EstadoLapso`, `NivelEducativo`, `EscalaEvaluacion`, `EstadoInscripcion`, `EstadoMateriaPendiente`.

## 3. Permisos (`App\Enums\Permission`)

Se añaden 18 permisos en el módulo `academico` (`modulo.recurso.accion`):

| Permiso | Para qué | admin | profesor | representante |
|---|---|---|---|---|
| `academico.periodo.show` | Ver periodos escolares y lapsos | ✔ | | |
| `academico.periodo.create` | Crear periodo escolar (con sus 3 lapsos) | ✔ | | |
| `academico.periodo.update` | Editar periodo, activarlo, cerrarlo y ejecutar transición de periodo | ✔ | | |
| `academico.periodo.destroy` | Eliminar periodo en borrador sin secciones | ✔ | | |
| `academico.lapso.abrir` | Activar un lapso y abrir la carga de notas | ✔ | | |
| `academico.lapso.cerrar` | Cerrar la carga de notas y cerrar un lapso | ✔ | | |
| `academico.plan.show` | Ver planes de estudio, grados, catálogo de materias y pensum | ✔ | | |
| `academico.plan.create` | Crear planes, grados y materias | ✔ | | |
| `academico.plan.update` | Editar planes, grados, pensum y catálogo de materias | ✔ | | |
| `academico.plan.destroy` | Eliminar planes, grados o materias sin uso | ✔ | | |
| `academico.seccion.show` | Listar y ver secciones; si el usuario **no** tiene `academico.seccion.update` ni `academico.inscripcion.show`, solo ve **sus secciones asignadas** (`SeccionPolicy`) | ✔ | ✔ | |
| `academico.seccion.create` | Crear secciones | ✔ | | |
| `academico.seccion.update` | Editar secciones y gestionar asignaciones profesor–materia | ✔ | | |
| `academico.seccion.destroy` | Eliminar secciones sin inscripciones ni asignaciones | ✔ | | |
| `academico.inscripcion.show` | Ver todas las inscripciones y materias pendientes | ✔ | | |
| `academico.inscripcion.create` | Inscribir estudiantes (individual y en bloque) y registrar materias pendientes | ✔ | | |
| `academico.inscripcion.update` | Cambiar sección, recalcular n.º de lista, retirar o resolver materias pendientes | ✔ | | |
| `academico.inscripcion.destroy` | Borrar una inscripción errónea sin notas | ✔ | | |

- `admin` sigue recibiendo `P::cases()` automáticamente vía `permissions:sync`.
- `profesor` recibe **`academico.seccion.show`** (decisión 4): en `GET /academico/secciones` y `GET /academico/secciones/{id}` (con `SeccionPolicy::view`), un profesor sin permisos administrativos de gestión/inscripción **solo ve las secciones donde tiene al menos una asignación o es docente guía**, junto con su lista de estudiantes y las materias que imparte (403 sobre cualquier otra sección).
- `representante` no necesita permisos de `academico`: consulta la inscripción actual de sus representados desde `/mis-estudiantes`.

## 4. Endpoints (`/api/v1/academico/...`)

Todos en `routes/api/academico/*.api.php`, dentro de `auth.full`, con prefijo `/academico`, `->middleware('permission:…')`, `whereNumber('id')` y nombre `academico.<recurso>.<accion>`.

### 4.1 Periodos, lapsos y transición (`periodos.api.php`, `lapsos.api.php`)

| Método y ruta | Permiso | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /academico/periodos` | `periodo.show` | `estado?` | `{status, data: Periodo[]}` con sus 3 `lapsos` y contadores (`secciones_count`, `inscripciones_count`), más reciente primero. |
| `GET /academico/periodos/{id}` | `periodo.show` | — | `{status, data: Periodo}` (con `lapsos`). 404. |
| `POST /academico/periodos` | `periodo.create` | `{nombre, fecha_inicio, fecha_fin}` | 201 `{status, msg, data: Periodo}` en `borrador` con 3 lapsos generados. |
| `PATCH /academico/periodos/{id}` | `periodo.update` | `{nombre?, fecha_inicio?, fecha_fin?}` | 422 si está `cerrado`. |
| `DELETE /academico/periodos/{id}` | `periodo.destroy` | — | 422 si no está en `borrador` o ya tiene secciones. |
| `POST /academico/periodos/{id}/activar` | `periodo.update` | — | `borrador` → `activo`. 422 si no está en `borrador` o ya hay otro `activo`. |
| `POST /academico/periodos/{id}/cerrar` | `periodo.update` | — | `activo` → `cerrado`. 422 si no está `activo` o algún lapso no está `cerrado`. |
| `PATCH /academico/lapsos/{id}` | `periodo.update` | `{nombre?, fecha_inicio?, fecha_fin?}` | 422 si el lapso está `cerrado` o fechas fuera del periodo. |
| `POST /academico/lapsos/{id}/activar` | `lapso.abrir` | — | `pendiente` → `activo`. 422 si el periodo no está `activo`, hay otro lapso `activo` o el lapso anterior no está `cerrado`. |
| `POST /academico/lapsos/{id}/abrir-carga` | `lapso.abrir` | — | `carga_abierta = true`. 422 si el lapso no está `activo` o ya estaba abierta. |
| `POST /academico/lapsos/{id}/cerrar-carga` | `lapso.cerrar` | — | `carga_abierta = false`. 422 si el lapso no está `activo` o ya estaba cerrada. |
| `POST /academico/lapsos/{id}/cerrar` | `lapso.cerrar` | — | `activo` → `cerrado` (`carga_abierta = false`). 422 si no está `activo`. |
| `GET /academico/periodos/{id}/transicion` | `periodo.update` | `periodo_destino_id` | **Previsualización:** lista las secciones e inscripciones `activa` del periodo origen `{id}` sugiriendo destino (`orden + 1` del mismo plan, `egresada` si `es_egreso`, o `elegir_plan` si es el último grado de Primaria) y las secciones disponibles en `periodo_destino_id`. |
| `POST /academico/periodos/{id}/transicion` | `periodo.update` | `{periodo_destino_id, decisiones: [{inscripcion_id, resultado: promovida\|repitiente\|egresada\|retirada, seccion_destino_id?, materias_pendientes?: int[]}]}` | Ejecuta la transición en una transacción por inscripción (o lote atómico con `failed[]` como el bloque de roles): actualiza `estado` de la inscripción origen, crea la nueva `Inscripcion` en `periodo_destino_id` (si promueve o repite), marca `Estudiante.estado = egresado` si egresa, y crea `MateriaPendiente` (solo Media Técnica; devuelve `advertencias` si supera 2). Es idempotente: una inscripción que ya fue procesada no se duplica. |
| `POST /academico/periodos/{id}/copiar-secciones` | `seccion.create` | `{periodo_origen_id, incluir_docente_guia?: bool, incluir_asignaciones?: bool}` | Copia de forma idempotente las secciones activas de planes activos desde `periodo_origen_id` hacia `{id}`, omitiendo las que ya existan (422 si `{id}` está `cerrado` o coincide con `periodo_origen_id`). |

### 4.2 Planes de estudio, grados, materias y pensum (`planes.api.php`, `materias.api.php`)

| Método y ruta | Permiso | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /academico/planes-estudio` | `plan.show` | `activo?`, `nivel?` | `{status, data: PlanEstudio[]}` con sus `grados` ordenados y `pensum_count`. |
| `GET /academico/planes-estudio/{id}` | `plan.show` | — | `{status, data: PlanEstudio}` con `grados` y `pensum` (materias ordenadas). |
| `POST /academico/planes-estudio` | `plan.create` | `{nombre, codigo_ministerio, nivel, crear_grados_plantilla?: bool}` | 201. Deriva `escala` del `nivel`. Si `crear_grados_plantilla = true`, genera los 6 grados del nivel. |
| `PATCH /academico/planes-estudio/{id}` | `plan.update` | `{nombre?, codigo_ministerio?, activo?}` | `nivel` y `escala` no se cambian si ya tiene secciones/inscripciones (422). |
| `DELETE /academico/planes-estudio/{id}` | `plan.destroy` | — | 422 si alguno de sus grados tiene secciones. |
| `POST /academico/planes-estudio/{id}/grados` | `plan.create` | `{orden, nombre, nombre_corto, es_egreso?}` | 201. 422 si `orden` ya existe en el plan. |
| `POST /academico/planes-estudio/{id}/grados/plantilla` | `plan.create` | — | Crea los grados 1.º–6.º estándar del nivel; 422 si el plan ya tiene grados. |
| `PATCH /academico/grados/{id}` | `plan.update` | `{orden?, nombre?, nombre_corto?, es_egreso?}` | 422 si `orden` choca dentro del plan. |
| `DELETE /academico/grados/{id}` | `plan.destroy` | — | 422 si tiene secciones o materias pendientes referenciándolo. |
| `PUT /academico/grados/{id}/pensum` | `plan.update` | `{materias: [{materia_id, orden, horas_semanales?, obligatoria?}]}` | Sincroniza el pensum del grado. 422 si se intenta retirar una materia que ya tiene asignaciones en secciones de ese grado. |
| `GET /academico/materias` | `plan.show` | `q?`, `activa?` | `{status, data: Materia[]}` ordenado por nombre. |
| `POST /academico/materias` | `plan.create` | `{codigo, nombre, nombre_corto, area?, es_pasantia?}` | 201. Normaliza `codigo` a mayúsculas. |
| `PATCH /academico/materias/{id}` | `plan.update` | `{codigo?, nombre?, nombre_corto?, area?, es_pasantia?, activa?}` | |
| `DELETE /academico/materias/{id}` | `plan.destroy` | — | 422 si está en algún pensum, asignación o materia pendiente. |

### 4.3 Secciones, asignaciones, inscripciones y materias pendientes (`secciones.api.php`, `inscripciones.api.php`)

| Método y ruta | Permiso | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /academico/secciones` | `seccion.show` | `periodo_escolar_id?` (por defecto periodo activo o último), `plan_estudio_id?`, `grado_id?`, `q?` | `{status, data: Seccion[]}` con `grado`, `plan`, `docente_guia`, `inscripciones_count`, `asignaciones_count`, `pensum_count`. **Acotado:** si el usuario solo tiene `seccion.show` (profesor), devuelve únicamente sus secciones asignadas o guiadas. |
| `GET /academico/secciones/{id}` | `seccion.show` + `SeccionPolicy::view` | — | `{status, data: Seccion}` con `pensum`, `asignaciones` (con profesor) e `inscripciones` activas (ordenadas por `numero_lista`, apellidos). 403 si es profesor ajeno a la sección. |
| `POST /academico/secciones` | `seccion.create` | `{periodo_escolar_id, grado_id, letra, codigo?, capacidad?, docente_guia_id?}` | 201. 422 si el periodo está `cerrado`, el plan está inactivo, la letra/código se repite o el docente guía no es profesor activo. |
| `PATCH /academico/secciones/{id}` | `seccion.update` | `{letra?, codigo?, capacidad?, docente_guia_id?, activa?}` | 422 si el periodo está `cerrado`. |
| `DELETE /academico/secciones/{id}` | `seccion.destroy` | — | 422 si tiene inscripciones o asignaciones. |
| `PUT /academico/secciones/{id}/asignaciones` | `seccion.update` | `{asignaciones: [{materia_id, profesor_id}]}` | Reemplaza/sincroniza el mapa de profesores por materia de la sección en transacción. 422 si el periodo está `cerrado`, la materia no pertenece al pensum del grado o el usuario no tiene rol `profesor` activo. |
| `GET /academico/secciones/{id}/inscripciones` | `seccion.show` + `SeccionPolicy::view` | `estado?` (`activa` por defecto, `todos`) | `{status, data: Inscripcion[]}` con `estudiante` y `materias_pendientes`. |
| `POST /academico/secciones/{id}/inscripciones` | `inscripcion.create` | `{estudiante_ids: int[] (1..100), fecha_inscripcion?}` | Inscribe uno o varios estudiantes en bloque (una transacción por estudiante, devolviendo `{created, failed}`, igual que `bulkRoles`). 422 si el periodo está `cerrado`; por estudiante falla si no está `activo` o ya tiene inscripción en ese periodo. |
| `POST /academico/secciones/{id}/inscripciones/ordenar-lista` | `inscripcion.update` | — | Recalcula `numero_lista` (`1..N`) alfabéticamente por `(apellidos, nombres)` para las inscripciones activas de la sección. |
| `PATCH /academico/inscripciones/{id}` | `inscripcion.update` | `{seccion_id?, estado?, numero_lista?, observaciones?}` | Cambiar `seccion_id` exige que la nueva sección sea del **mismo periodo escolar** y no esté cerrada. Cambiar `estado` a `retirada` registra `retirado_at`. |
| `DELETE /academico/inscripciones/{id}` | `inscripcion.destroy` | — | Corrige una inscripción errónea (422 si tiene materias pendientes o notas en Fase 3, o si el periodo está `cerrado`). |
| `POST /academico/inscripciones/{id}/materias-pendientes` | `inscripcion.create` | `{materia_id, grado_origen_id, observaciones?}` | 201 `{status, msg, data, advertencias: string[]}`. 422 si el grado de origen es Primaria o ya existe esa materia pendiente en la inscripción. Añade advertencia si el estudiante supera 2 materias pendientes. |
| `PATCH /academico/materias-pendientes/{id}` | `inscripcion.update` | `{estado?, observaciones?}` | Marca `aprobada`/`reprobada` (setea `resuelta_at`) o actualiza observaciones. |
| `DELETE /academico/materias-pendientes/{id}` | `inscripcion.destroy` | — | Borra una materia pendiente registrada por error. |

### 4.4 Extensión de importación masiva (decisión 3)

En `PlantillaImportacion` (`representantes_estudiantes`):
- Se añade la columna opcional **`seccion`** (alias **`curso`**): código de sección (ej. `3A-TEL`) o identificador único `grado letra` en el periodo escolar **activo**.
- En `ValidarImportacion`: si la celda viene con valor, comprueba que exista un periodo `activo` y que el valor resuelva sin ambigüedad a una sección activa de ese periodo (si no, marca error en `seccion`).
- En `AplicarImportacion`: si la fila trae `seccion` resuelta, inscribe idempotentemente al estudiante en esa sección (si ya estaba inscrito en el periodo activo, no duplica; solo cambia de sección si `actualizar_existentes = true`).

## 5. Frontend (`modules/academico/`)

Siguiendo la estructura modular por subdominios validada en Fase 1 (componentes compactos ≤ ~220 líneas, `api/` por subdominio):

```text
modules/academico/
├── config.js  routes.js  academicoApi.js
├── api/
│   ├── periodos/        getPeriodos, getPeriodo, createPeriodo, updatePeriodo, deletePeriodo,
│   │                    activarPeriodo, cerrarPeriodo, updateLapso, activarLapso,
│   │                    abrirCargaLapso, cerrarCargaLapso, cerrarLapso,
│   │                    getTransicionPeriodo, ejecutarTransicionPeriodo
│   ├── planes/          getPlanes, getPlan, createPlan, updatePlan, deletePlan,
│   │                    createGrado, crearPlantillaGrados, updateGrado, deleteGrado, syncPensum,
│   │                    getMaterias, createMateria, updateMateria, deleteMateria
│   └── secciones/       getSecciones, getSeccion, createSeccion, updateSeccion, deleteSeccion,
│                        syncAsignaciones, getInscripciones, createInscripciones,
│                        ordenarListaSeccion, updateInscripcion, deleteInscripcion,
│                        createMateriaPendiente, updateMateriaPendiente, deleteMateriaPendiente
├── periodos/            PeriodosPage, PeriodoCard, LapsoRow, NuevoPeriodoPanel, TransicionPage
├── planes/              PlanesPage, PlanPanel, GradosList, PensumEditor, MateriasTab, MateriaPanel
├── secciones/           SeccionesPage, SeccionesToolbar, SeccionesGrid, NuevaSeccionPanel,
│                        SeccionPage, InscripcionesTab, InscribirEstudiantesPanel,
│                        AsignacionesTab, MateriasPendientesDialog
├── academicoLabels.js
└── test/                academicoBackend.js, fixtures.js, ...
```

### 5.1 Menú y rutas (`config.js` y `routes.js`)

`permission` del módulo `academico`: `["academico.periodo.show", "academico.plan.show", "academico.seccion.show"]`.

| Entrada | Ruta | Permiso | Pantalla |
|---|---|---|---|
| Periodos y lapsos (`index`) | `/gedure/academico`, `/gedure/academico/periodos/:id/transicion` | `academico.periodo.show` | `PeriodosPage`, `TransicionPage` |
| Planes y materias | `/gedure/academico/planes` | `academico.plan.show` | `PlanesPage` |
| Secciones | `/gedure/academico/secciones`, `/gedure/academico/secciones/:id` | `academico.seccion.show` | `SeccionesPage`, `SeccionPage` |

*(Un profesor con `academico.seccion.show` ve el módulo **Académico** en el menú con la única entrada **Secciones**, donde aparecen sus secciones asignadas y sus estudiantes.)*

### 5.2 Pantallas clave

- **Periodos y lapsos (`/gedure/academico`):** periodo activo destacado arriba con sus 3 lapsos y botones explícitos de ciclo de vida (`Activar lapso`, `Abrir carga de notas`, `Cerrar carga`, `Cerrar lapso`, `Cerrar periodo`, `Transición al siguiente periodo`), cada cambio irreversible con `ConfirmDialog`. Debajo, historial de periodos en borrador/cerrados.
- **Transición de periodo (`/gedure/academico/periodos/:id/transicion`):** selector de periodo destino, tabla agrupada por sección origen con acción pre-calculada por estudiante (`Promover a …`, `Repite`, `Egresa`, `Retirado`), selector de mención para egresados de 6.º grado de Primaria, selector de materias pendientes (solo Media Técnica, con aviso visible si se marcan > 2) y confirmación con resumen de resultados.
- **Planes y materias (`/gedure/academico/planes`):** dos pestañas limpias: **Planes de estudio** (tarjetas/tabla de Primaria + menciones con código del ministerio, panel lateral con sus grados, botón "Generar grados 1.º–6.º" y editor de pensum por grado) y **Catálogo de materias** (búsqueda, alta/edición, marca de pasantía).
- **Secciones (`/gedure/academico/secciones` y `:id`):** filtros por periodo (activo por defecto), plan y grado. En la ficha `SeccionPage`:
  - **Estudiantes:** lista ordenada por `numero_lista`, botón "Inscribir estudiantes" (panel con buscador y selección múltiple de estudiantes activos no inscritos en el periodo), "Ordenar lista A–Z", cambiar de sección, retirar y diálogo de materias pendientes.
  - **Profesores:** tabla del pensum del grado donde cada materia tiene su selector (`Autocomplete`) de usuarios con rol `profesor`, con borrador + `SaveBar`.
  - **Datos:** letra, código para importación, capacidad, profesor guía y estado.
- **Integración visual en Fase 1:** mostrar la sección actual (`3.er Año A · Telemática`) en la ficha del estudiante (`EstudiantePanel`) y en `MisEstudiantesPage`/`MiEstudiantePage`.

### 5.3 RTK Query

Tags nuevos en `store/services/baseApi.js`: `Periodo`, `PlanEstudio`, `Materia`, `Seccion`, `Inscripcion`.
Las inscripciones y transiciones también invalidan `Estudiante:LIST` y `MisEstudiantes` cuando cambia la sección actual o el estado (`egresado`) del estudiante.

## 6. Tests

- **Backend (Pest, `tests/Feature/Academico/`):**
  - `PeriodosYLapsosTest`: creación con 3 lapsos, único periodo activo, secuencia estricta de lapsos (1 → 2 → 3), `carga_abierta` solo en lapso activo, cierre de periodo solo con los 3 lapsos cerrados, borrado solo en borrador sin secciones.
  - `PlanesYMateriasTest`: CRUD de planes (Primaria + menciones dinámicas, código único), plantilla rápida de grados, orden único, pensum y bloqueo 422 al retirar materia con asignaciones.
  - `SeccionesYAsignacionesTest`: CRUD de secciones, unicidad por periodo/grado/letra y código, validación de materia en pensum y rol `profesor` activo, `SeccionPolicy` (profesor solo ve sus secciones; 403 en ajenas).
  - `InscripcionesTest`: alta individual y en bloque (fallos parciales), unicidad por periodo, orden alfabético de lista, cambio de sección dentro del mismo periodo, retiro, bloqueo 422 de `DELETE /estudiantes/{id}` con inscripciones, materias pendientes (422 en Primaria, advertencia si > 2 en Media Técnica).
  - `TransicionPeriodoTest`: previsualización, promoción automática `orden + 1`, paso de 6.º grado a mención elegida, egreso de 6.º año (marca `Estudiante.estado = egresado`), repitiente, materias pendientes e idempotencia.
  - Extensión de `ImportacionTest` (columna `seccion`/`curso`) y `MisEstudiantesTest` (`inscripcion_actual`), más todas las rutas nuevas en `Datasets/RutasPrivadas.php`.
- **Frontend (Vitest + Testing Library + `mockRoutes`):**
  - `PeriodosPage.test.jsx`, `TransicionPage.test.jsx`, `PlanesPage.test.jsx`, `SeccionesPage.test.jsx`, `SeccionPage.test.jsx` (incluyendo vista acotada de profesor), actualización de `apps/registry.test.js`.

## 7. Plan de PRs (contra `next`)

| # | PR | Contenido |
|---|---|---|
| 0 | `docs: diseño de la fase 2 (estructura académica)` | Este documento (aprobado antes de escribir código). |
| 1 | `feat(academico): permisos, periodos escolares y lapsos` | 18 permisos en `Permission` (incluyendo `academico.seccion.show` en `Role::Profesor`), `config('app.school_timezone')` (`SCHOOL_TIMEZONE=America/Caracas`), tablas `periodos_escolares` y `lapsos`, enums, modelos, `PeriodoService`, `LapsoService`, endpoints + tests + `RutasPrivadas`. |
| 2 | `feat(academico): planes de estudio, grados, materias y pensum` | Tablas `planes_estudio`, `grados`, `materias`, `pensum_materias`, plantilla rápida de grados, sincronización de pensum, endpoints + tests + `RutasPrivadas`. |
| 3 | `feat(academico): secciones y asignaciones de profesores` | Tablas `secciones` y `asignaciones`, `SeccionPolicy` (acotación del profesor), endpoints + tests + `RutasPrivadas`. |
| 4 | `feat(academico): inscripciones y materias pendientes` | Tablas `inscripciones` y `materias_pendientes`, alta en bloque, orden de lista, bloqueo 422 en `DELETE /estudiantes/{id}`, `inscripcion_actual` en `EstudianteResource` y `MiEstudianteResource`, columna `seccion`/`curso` en importación + tests. |
| 5 | `feat(academico): transición de periodo escolar` | `TransicionPeriodoService`, previsualización y ejecución (promoción, cambio de Primaria a mención, egreso, repitiente y materias pendientes con advertencia > 2) + tests. |
| 6 | `feat(front-academico): registro del módulo, periodos y lapsos` | Helper compartido `components/utils/dates.js`, registro en `apps/registry.js` y `apps/routes.js`, tags en `baseApi.js`, `academicoApi.js`, `PeriodosPage` + ciclo de vida de lapsos + tests. |
| 7 | `feat(front-academico): planes de estudio, grados, materias y pensum` | `PlanesPage`, `PlanPanel`, plantilla rápida de grados, `PensumEditor`, `MateriasTab` + tests. |
| 8 | `feat(front-academico): secciones, asignaciones e inscripciones` | `SeccionesPage`, `SeccionPage` (pestañas Estudiantes, Profesores y Datos), inscripción en bloque, materias pendientes, vista acotada del profesor, badge de sección actual en `EstudiantePanel` y `mis-estudiantes` + tests. |
| 9 | `feat(academico): copia de secciones y asistente de transición de periodo` | Endpoint `POST /academico/periodos/{id}/copiar-secciones`, `CopiarSeccionesDialog` y `TransicionPage` con previsualización, elección de mención para 6.º grado, materias pendientes y resumen final + tests. |
| 10 | `docs: fase 2 implementada` | Actualizar `backend/permisos.md`, `backend/api.md`, `frontend/permisos.md`, `README.md` y `docs/roadmap.md`. |

## 8. Decisiones aprobadas

1. **Grados por plan:** editables libremente por plan, con plantilla rápida para generar los 6 estándar del nivel (1.º–6.º grado en Primaria, 1.º–6.º año en cada mención de Media Técnica). Sin media general.
2. **Materias pendientes:** solo aplican a Media Técnica (1.º–6.º año); tope orientativo de **2 materias pendientes** por inscripción (advertencia en API y UI, sin bloqueo duro para casos excepcionales).
3. **Inscripciones:** manual y en bloque desde la pantalla de Secciones, más soporte opcional de la columna `seccion` (alias `curso`) en la importación masiva de `representantes_estudiantes` sobre el periodo activo.
4. **Visibilidad del profesor:** en Fase 2 solo ve las secciones donde tiene materias asignadas (o es docente guía) y su lista de estudiantes, mediante `academico.seccion.show` + `SeccionPolicy`.
5. **Unicidad de inscripción:** un estudiante solo puede tener una inscripción por periodo escolar (`UNIQUE (estudiante_id, periodo_escolar_id)`), y no se puede eliminar un estudiante si ya posee historial de inscripciones (422).
6. **Borrado seguro:** `restrictOnDelete()` en las tablas académicas; un periodo solo se borra en `borrador` sin secciones y una sección solo sin inscripciones ni asignaciones.
7. **Fechas y zona horaria:** el ciclo de vida de periodos y lapsos es **manual** (las fechas son de planificación/documentos oficiales y no abren ni cierran automáticamente). La BD y `APP_TIMEZONE` siguen en `UTC` para los `timestamps`, y se añade `SCHOOL_TIMEZONE=America/Caracas` (`config('app.school_timezone')`) para calcular el «hoy» del colegio en el backend (sin `users.timezone` por persona). En el frontend, `components/utils/dates.js` centraliza el formato de fechas `YYYY-MM-DD` (sin desfase UTC) y de `timestamps` en español.

No quedan preguntas abiertas.
