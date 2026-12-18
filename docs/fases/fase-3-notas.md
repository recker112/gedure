# Fase 3 · Carga de notas (documento de diseño)

> **Estado: implementada (2026-12-18).** Todos los PRs del §7 están implementados y verificados (backend Pest + Pint y frontend Vitest + Oxlint). Ver [roadmap.md](../roadmap.md#fase-3--carga-de-notas-hecha).

## 1. Objetivo y alcance

Implementar la evaluación académica completa sobre la estructura de la Fase 2 (periodos, lapsos, planes, pensum, secciones, asignaciones e inscripciones): carga rápida de la nota final de cada lapso sin fricción, cuaderno de evaluaciones parciales opcional (enfoque híbrido), cálculo de definitiva anual con redondeo oficial MPPE, evaluaciones de revisión/recuperación y materias pendientes, apreciación final de Primaria, sábana digital por sección (con exportación `.xlsx`), historial de cambios inmutable y consulta de notas por el representante.

| Dentro de la fase 3 | Fuera (fase en la que llega) |
|---|---|
| **Carga de nota final por lapso** (dato obligatorio): numérica `1–20` en Media Técnica (incluyendo 6.º año / pasantía profesional) y literal `A–E` + descripción cualitativa en Primaria (**nunca números**). | Generación de boletas PDF y documentos oficiales Word del ministerio (resumen final, notas certificadas) — fase 4. |
| **Cuaderno de evaluaciones opcional (híbrido):** evaluaciones parciales ponderadas por porcentaje (suma 100%, nota `1–20`) dentro de un lapso, con cálculo automático y volcado en un clic a las definitivas del lapso. | Publicación formal de boletas con control de visibilidad/descarga — fase 4. |
| **Definitiva anual en Media Técnica:** promedio de los 3 lapsos redondeado al entero con `≥ 0,5` hacia arriba (`PHP_ROUND_HALF_UP`); mínima aprobatoria **`10`**. | Bloqueo de boletas por morosidad financiera — fase 5. |
| **Revisión / recuperación (Media Técnica):** al cierre del año escolar, hasta **2 formas de revisión** (`1` y `2`, escala `1–20`); la última forma rendida **sustituye la definitiva anual** conservando el promedio original para historial/documentos. | Notificaciones push / en tiempo real al abrir carga o publicar notas — fase 7. |
| **Evaluación de materias pendientes (Media Técnica):** hasta 4 momentos de evaluación (escala `1–20`, mínima `10`); aprobar actualiza automáticamente `MateriaPendiente.estado = aprobada` y `resuelta_at`. | |
| **Apreciación final anual de Primaria:** literal `A–E` + apreciación descriptiva confirmada por el docente guía al cierre del año (con sugerencia automática a partir de los 3 lapsos). | |
| **Sábana digital por sección:** vista consolidada estudiantes × materias × lapsos (L1, L2, L3, Promedio, Revisión, Definitiva) + exportación `.xlsx` en streaming (OpenSpout). | |
| **Corrección post-cierre y bitácora (`notas_historial`):** permiso propio `notas.nota.corregir` con motivo obligatorio y registro inmutable de cada creación, edición o corrección. | |
| **Integración con Fases 1 y 2:** consulta de calificaciones en `mis-estudiantes`, bloqueo 422 al borrar inscripciones/asignaciones con notas, y enriquecimiento de la previsualización de `TransicionPeriodoService` con materias reprobadas/pendientes sugeridas. | |

## 2. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): clases y tablas en español ASCII con `#[Table]` explícita; `restrictOnDelete()` en FKs que resguardan historial académico. Todos los modelos viven en `App\Models\Notas\` y los enums en `App\Enums\Notas\`.

### 2.1 `notas_lapso` (`Notas\NotaLapso`)

Nota definitiva oficial de un estudiante en una materia durante un lapso concreto.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`) | |
| `materia_id` | `foreignId` → `materias` (`restrictOnDelete`) | Debe pertenecer al pensum del grado de la inscripción. |
| `lapso_id` | `foreignId` → `lapsos` (`restrictOnDelete`) | Debe pertenecer al mismo `periodo_escolar_id` de la inscripción. |
| `nota_numerica` | `unsignedTinyInteger`, nullable | Solo `EscalaEvaluacion::Numerica` (`1..20`); `null` en Primaria. |
| `nota_literal` | `string(1)`, nullable | Solo `EscalaEvaluacion::Literal` (`A`..`E`, enum `NotaLiteral`); `null` en Media Técnica. |
| `descripcion` | `text`, nullable | Descripción cualitativa del desempeño en Primaria (máx. 2000 caracteres); opcional en Media Técnica como observación. |
| `origen` | `string(20)` | Enum `OrigenNota`: `directa` \| `cuaderno` \| `correccion`. |
| `cargada_por` | `foreignId` → `users` (`restrictOnDelete`) | Última persona que cargó o corrigió esta nota. |
| `timestamps` | | |

- **Índice único:** `UNIQUE (inscripcion_id, materia_id, lapso_id)`.
- **Índices:** `(lapso_id, materia_id)`, `inscripcion_id`.
- **Regla de escala estricta:** en `Primaria` (`literal`) se exige `nota_literal` (`A–E`) y `descripcion` (obligatoria), y `nota_numerica` debe ser `null`. En `Media Técnica` (`numerica`) se exige `nota_numerica` (`1–20`), y `nota_literal` debe ser `null`.

### 2.2 `evaluaciones_parciales` (`Notas\EvaluacionParcial`) — cuaderno opcional

Actividades evaluativas opcionales que un profesor configura dentro de un lapso para una sección y materia (solo escala `numerica` en cálculo ponderado; el profesor que carga la definitiva directa nunca crea filas aquí).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `seccion_id` | `foreignId` → `secciones` (`restrictOnDelete`) | |
| `materia_id` | `foreignId` → `materias` (`restrictOnDelete`) | |
| `lapso_id` | `foreignId` → `lapsos` (`restrictOnDelete`) | |
| `titulo` | `string(100)` | Ej. `Taller práctico 1`, `Examen escrito`, `Proyecto`. |
| `fecha` | `date`, nullable | Fecha referencial de la evaluación. |
| `porcentaje` | `unsignedTinyInteger` | Peso `1..100`. La suma de porcentajes de `(seccion_id, materia_id, lapso_id)` no puede superar `100`. |
| `orden` | `unsignedSmallInteger` | Orden visual en la planilla del cuaderno. |
| `creada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `timestamps` | | |

- **Índice:** `(seccion_id, materia_id, lapso_id, orden)`.

### 2.3 `calificaciones_parciales` (`Notas\CalificacionParcial`) — cuaderno opcional

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `evaluacion_parcial_id` | `foreignId` → `evaluaciones_parciales` (`cascadeOnDelete`) | Si se borra una evaluación parcial sin volcar, se limpian sus celdas. |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`) | |
| `nota_numerica` | `decimal(5, 2)` | Rango `0.00..20.00` (permite `0` por inasistencia/no entrega en un parcial; al volcar la definitiva del lapso se acota a `1..20`). |
| `observacion` | `string(255)`, nullable | |
| `cargada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `timestamps` | | |

- **Índice único:** `UNIQUE (evaluacion_parcial_id, inscripcion_id)`.

### 2.4 `revisiones_finales` (`Notas\RevisionFinal`) — recuperación Media Técnica

Evaluación de revisión/recuperación al cierre del año escolar (solo `EscalaEvaluacion::Numerica`). Hasta **2 formas** por `(inscripcion_id, materia_id)`.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`) | |
| `materia_id` | `foreignId` → `materias` (`restrictOnDelete`) | |
| `forma` | `unsignedTinyInteger` | `1` (1.ª forma de revisión) o `2` (2.ª forma de revisión). |
| `nota_numerica` | `unsignedTinyInteger` | `1..20`. Aprobatoria `≥ 10`. |
| `fecha` | `date`, nullable | Fecha de aplicación (por defecto «hoy» en `config('app.school_timezone')`). |
| `observaciones` | `string(255)`, nullable | |
| `registrada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `timestamps` | | |

- **Índice único:** `UNIQUE (inscripcion_id, materia_id, forma)`.
- **Reglas de negocio:**
  - Solo aplica a Media Técnica cuando el estudiante **reprobó** el promedio anual (`< 10`, habiendo completado los 3 lapsos) o en los casos que la administración registre explícitamente tras el cierre del 3.er lapso.
  - La **2.ª forma** (`forma = 2`) solo puede registrarse si existe la 1.ª forma y resultó reprobada (`< 10`).
  - La nota de la última forma rendida **sustituye la definitiva anual** de la materia (sin sobrescribir los 3 lapsos ni el promedio original).

### 2.5 `evaluaciones_pendientes` (`Notas\EvaluacionPendiente`) — momentos de materias pendientes

Registra las evaluaciones de una `MateriaPendiente` (Media Técnica). En el sistema venezolano existen hasta **4 momentos** por año escolar; al obtener `≥ 10` la materia pendiente queda resuelta (`estado = aprobada`, `resuelta_at = now()`).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `materia_pendiente_id` | `foreignId` → `materias_pendientes` (`restrictOnDelete`) | |
| `momento` | `unsignedTinyInteger` | `1..4` (1.er a 4.º momento). |
| `nota_numerica` | `unsignedTinyInteger` | `1..20`. Aprobatoria `≥ 10`. |
| `fecha` | `date`, nullable | |
| `observaciones` | `string(255)`, nullable | |
| `registrada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `timestamps` | | |

- **Índice único:** `UNIQUE (materia_pendiente_id, momento)`.
- **Regla de negocio:** no se pueden registrar nuevos momentos si la materia pendiente ya fue aprobada (salvo corrección con `notas.nota.corregir`). Al registrar `nota_numerica ≥ 10`, actualiza `MateriaPendiente` a `estado = aprobada` y `resuelta_at = now()`; si se reprueba el 4.º momento (`< 10`), marca `estado = reprobada` y `resuelta_at = now()`.

### 2.6 `calificaciones_finales_primaria` (`Notas\CalificacionFinalPrimaria`)

Calificación final anual de Primaria confirmada por el docente guía (o administración) al final del año escolar.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`), `unique` | Una por estudiante y periodo en Primaria. |
| `nota_literal` | `string(1)` | Enum `NotaLiteral` (`A`..`E`). |
| `apreciacion_final` | `text` | Informe descriptivo final del año (máx. 3000 caracteres). |
| `confirmada_por` | `foreignId` → `users` (`restrictOnDelete`) | Docente guía o administrador que confirmó el literal final. |
| `confirmada_at` | `timestamp` | |
| `timestamps` | | |

- **Sugerencia automática en UI/API:** a partir de los literales de los 3 lapsos (`A=5, B=4, C=3, D=2, E=1`), se calcula el promedio ordinal redondeado `HALF_UP` y se ofrece como `literal_sugerido` editable antes de confirmar.

### 2.7 `notas_historial` (`Notas\NotaHistorial`) — auditoría inmutable

Registro append-only de cada alta, edición o corrección sobre notas oficiales (`NotaLapso`, `RevisionFinal`, `EvaluacionPendiente`, `CalificacionFinalPrimaria`).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `entidad_tipo` | `string(40)` | `nota_lapso` \| `revision_final` \| `evaluacion_pendiente` \| `calificacion_final_primaria`. |
| `entidad_id` | `unsignedBigInteger` | ID del registro modificado. |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`) | Desnormalizado para consultar rápido el historial por estudiante/sección. |
| `materia_id` | `foreignId` → `materias` (`restrictOnDelete`), nullable | `null` para `calificacion_final_primaria`. |
| `lapso_id` | `foreignId` → `lapsos` (`restrictOnDelete`), nullable | `null` para revisiones, pendientes o final de Primaria. |
| `accion` | `string(20)` | `creada` \| `actualizada` \| `corregida` \| `volcada_cuaderno`. |
| `valor_anterior` | `json`, nullable | Snapshot previo (`{nota_numerica, nota_literal, descripcion}`). |
| `valor_nuevo` | `json` | Snapshot nuevo. |
| `motivo` | `string(255)`, nullable | **Obligatorio** cuando `accion = corregida` (lapso/carga cerrada). |
| `actor_id` | `foreignId` → `users` (`restrictOnDelete`) | |
| `created_at` | `timestamp` | Sin `updated_at`: tabla inmutable. |

- **Índices:** `(entidad_tipo, entidad_id)`, `(inscripcion_id, created_at)`.

## 3. Reglas de cálculo y permisos

### 3.1 Cálculo oficial (servicio puro `CalculadorDefinitiva`)

- **Media Técnica (escala `numerica`, `1–20`, mínima `10`):**
  - Promedio exacto cuando existen los 3 lapsos: `promedio_raw = (L1 + L2 + L3) / 3`.
  - Redondeo oficial MPPE: `promedio_final = (int) round($promedioRaw, 0, PHP_ROUND_HALF_UP)` (ej. `9.50` → `10`, `14.50` → `15`, `14.33` → `14`).
  - **Definitiva anual:** si existe `RevisionFinal` para esa `(inscripcion, materia)`, la definitiva vigente es la `nota_numerica` de la **forma más alta** (`forma = 2` si existe, si no `forma = 1`); en caso contrario, es `promedio_final`.
  - `aprobada = definitiva !== null && definitiva >= 10`.
  - **Cuaderno de evaluaciones (volcado al lapso):** cuando los porcentajes suman exactamente `100%` y el estudiante tiene calificaciones en todas las evaluaciones del lapso (o las faltantes se cuentan como `0` si el docente lo confirma): `acumulado = SUM(nota_parcial * porcentaje / 100)`, `nota_lapso = max(1, min(20, (int) round($acumulado, 0, PHP_ROUND_HALF_UP)))`.
- **Primaria (escala `literal`, `A–E`):**
  - `NotaLiteral` enum: `A`, `B`, `C`, `D`, `E` (con sus descripciones estándar de referencia en `lang/es/notas.php`).
  - Nunca almacena ni muestra números en la boleta/sábana.
  - La calificación final anual la confirma el docente guía en `calificaciones_finales_primaria` (con `literal_sugerido` calculado por promedio ordinal `A=5..E=1` redondeado `HALF_UP` sobre los 3 lapsos).

### 3.2 Permisos (`App\Enums\Permission`)

Se añaden **5 permisos** del módulo `notas` (catálogo total: 36):

| Permiso | Rol inicial | Qué habilita |
|---|---|---|
| `notas.nota.show` | `admin` | Ver todas las notas, cuadernos, sábanas e historial de cualquier sección. |
| `notas.nota.update` | `admin`, `profesor` | Cargar y editar notas definitivas del lapso y cuaderno de evaluaciones en sus secciones/materias asignadas mientras `lapso.carga_abierta = true` (y confirmar calificación final de Primaria siendo docente guía). |
| `notas.nota.corregir` | `admin` | Corregir cualquier nota con `carga_abierta = false` o lapso/periodo cerrado (exige `motivo` obligatorio y deja registro `accion = corregida` en `notas_historial`). |
| `notas.revision.update` | `admin` | Registrar/editar notas de revisión (1.ª y 2.ª forma) y momentos de materias pendientes. |
| `notas.sabana.exportar` | `admin` | Exportar la sábana digital de una sección a `.xlsx`. |

### 3.3 Acotación por `NotaPolicy`

- **Profesor** (tiene `notas.nota.update` pero NO `notas.nota.show` ni `notas.nota.corregir`):
  - **Cargar notas / usar cuaderno:** solo en `(seccion_id, materia_id)` donde tenga una `Asignacion` activa — o, en **Primaria**, también si es `docente_guia_id` de la sección.
  - **Confirmar calificación final anual de Primaria:** solo si es `docente_guia_id` de esa sección.
  - **Ver sábana digital:** solo si es `docente_guia_id` de esa sección (ve todas las materias de su sección guiada) o para las materias donde tiene `Asignacion`.
  - **403** en cualquier otra sección o materia ajena.
- **Administración / Owner:** acceso global según sus permisos.
- **Representante (`mis-estudiantes.estudiante.show`):** consulta de solo lectura sobre las notas de **sus** estudiantes vinculados (404 si no es suyo).

## 4. Endpoints (`/api/v1/notas`, dentro de `auth.full`)

### 4.1 Carga de notas de lapso (`routes/api/notas/notas.api.php`)

| Método y ruta | Permiso / Policy | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` | `notas.nota.show` o `notas.nota.update` + `NotaPolicy` | — | Devuelve planilla de carga: metadatos de sección, materia, lapso (`estado`, `carga_abierta`), `escala`, `puede_editar`, `puede_corregir`, si tiene cuaderno configurado, y lista ordenada de estudiantes activos con su nota actual del lapso. |
| `PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` | `notas.nota.update` + `NotaPolicy` | `{notas: [{inscripcion_id, nota_numerica?, nota_literal?, descripcion?}]}` | Guarda en lote (transacción) las notas de la planilla. **422** si `lapso.carga_abierta = false`, lapso no está `activo`, periodo cerrado, materia fuera del pensum o formato incompatible con la escala. Registra `notas_historial` solo para las filas que realmente cambiaron. |
| `PATCH /notas/lapso/{id}/corregir` | `notas.nota.corregir` | `{nota_numerica?, nota_literal?, descripcion?, motivo}` | Corrige una nota existente (o `POST /notas/corregir` si nunca se cargó) cuando la carga o el lapso están cerrados. Exige `motivo` (`min:5, max:255`). Registra `accion = corregida` en `notas_historial`. |
| `GET /notas/secciones/{seccionId}/historial` | `notas.nota.show` o `notas.nota.update` + `NotaPolicy` | `materia_id?`, `lapso_id?`, `inscripcion_id?`, `cursor?` | Bitácora paginada por cursor de `notas_historial` (actor, estudiante, materia, lapso, acción, valor anterior/nuevo, motivo, fecha). |

### 4.2 Cuaderno de evaluaciones opcional (`routes/api/notas/cuaderno.api.php`)

| Método y ruta | Permiso / Policy | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}` | `notas.nota.show` o `notas.nota.update` + `NotaPolicy` | — | Devuelve `evaluaciones` (con `porcentaje_total`), `estudiantes` con sus calificaciones parciales, acumulado ponderado y nota proyectada (`1–20`), más la nota oficial actual del lapso para comparar. |
| `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/evaluaciones` | `notas.nota.update` + `NotaPolicy` | `{titulo, fecha?, porcentaje, orden?}` | 201. Crea una evaluación parcial. **422** si escala es `literal`, lapso cerrado o la suma de porcentajes supera `100`. |
| `PATCH /notas/cuaderno/evaluaciones/{id}` | `notas.nota.update` + `NotaPolicy` | `{titulo?, fecha?, porcentaje?, orden?}` | Actualiza evaluación parcial validando suma `≤ 100`. |
| `DELETE /notas/cuaderno/evaluaciones/{id}` | `notas.nota.update` + `NotaPolicy` | — | Elimina la evaluación parcial y sus celdas (`cascadeOnDelete`). 422 si el lapso está cerrado. |
| `PUT /notas/cuaderno/evaluaciones/{id}/calificaciones` | `notas.nota.update` + `NotaPolicy` | `{calificaciones: [{inscripcion_id, nota_numerica, observacion?}]}` | Guarda en lote las calificaciones de una evaluación parcial (o una matriz completa del cuaderno). |
| `POST /notas/cuaderno/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/volcar` | `notas.nota.update` + `NotaPolicy` | `{inscripcion_ids?: int[], tratar_vacias_como_cero?: bool}` | Calcula la nota ponderada de cada estudiante y la vuelca en `notas_lapso` con `origen = cuaderno` y `notas_historial` (`accion = volcada_cuaderno`). **422** si `lapso.carga_abierta = false` o `porcentaje_total !== 100`. |

### 4.3 Revisión, materias pendientes y final de Primaria (`routes/api/notas/cierre.api.php`)

| Método y ruta | Permiso / Policy | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /notas/secciones/{seccionId}/revisiones` | `notas.nota.show` o `notas.revision.update` | — | Lista los estudiantes de Media Técnica con materias reprobadas (`promedio < 10`) y sus revisiones registradas (1.ª y 2.ª forma). |
| `PUT /notas/inscripciones/{inscripcionId}/materias/{materiaId}/revision` | `notas.revision.update` | `{forma: 1\|2, nota_numerica, fecha?, observaciones?}` | Registra/actualiza la revisión (1.ª o 2.ª forma). Valida Media Técnica, periodo no cerrado, y que para `forma = 2` exista `forma = 1` reprobada. Registra `notas_historial`. |
| `POST /notas/materias-pendientes/{id}/evaluaciones` | `notas.revision.update` | `{momento: 1..4, nota_numerica, fecha?, observaciones?}` | 201. Registra un momento de evaluación de materia pendiente. Si `nota_numerica ≥ 10`, actualiza `MateriaPendiente` a `aprobada`; si es momento 4 y `< 10`, a `reprobada`. Registra `notas_historial`. |
| `GET /notas/secciones/{seccionId}/final-primaria` | `notas.nota.show` o `notas.nota.update` + `NotaPolicy` | — | Solo Primaria. Devuelve cada estudiante con sus literales de L1/L2/L3, `literal_sugerido` y su registro en `calificaciones_finales_primaria` (si ya fue confirmado). |
| `PUT /notas/secciones/{seccionId}/final-primaria` | `notas.nota.update` + `NotaPolicy` (docente guía o admin) | `{calificaciones: [{inscripcion_id, nota_literal, apreciacion_final}]}` | Confirma en lote el literal final y apreciación anual de Primaria. Registra `notas_historial`. |

### 4.4 Sábana digital y consulta del representante (`routes/api/notas/sabana.api.php` y `mis-estudiantes.api.php`)

| Método y ruta | Permiso / Policy | Cuerpo / query | Respuesta y reglas |
|---|---|---|---|
| `GET /notas/secciones/{seccionId}/sabana` | `notas.nota.show` o `notas.nota.update` + `NotaPolicy` | — | Matriz consolidada de la sección: `seccion`, `lapsos`, `materias` del pensum y por cada estudiante sus notas L1/L2/L3, promedio exacto/redondeado, revisiones, definitiva vigente, materias pendientes y (en Primaria) calificación final anual. |
| `GET /notas/secciones/{seccionId}/sabana/exportar` | `notas.sabana.exportar` | — | Descarga `.xlsx` en streaming (OpenSpout) con la sábana digital de la sección (encabezado institucional, estudiantes × materias × L1/L2/L3/Definitiva). |
| `GET /mis-estudiantes/{id}/notas` | `mis-estudiantes.estudiante.show` (pertenencia → 404) | `periodo_escolar_id?` (activo por defecto) | Resumen de notas por lapso, promedio, revisión, materias pendientes y apreciación final de Primaria del estudiante vinculado al representante. |

### 4.5 Integración con Fases 1 y 2

- **Protección de borrado:** `InscripcionService::eliminar` y `GradoService::sincronizarPensum` / `AsignacionService::sincronizar` bloquean con 422 si existen `notas_lapso` o `calificaciones_finales_primaria` asociadas.
- **Transición inteligente (`TransicionPeriodoService::previsualizar`):** cuando el periodo origen tiene los 3 lapsos evaluados en Media Técnica, calcula las materias reprobadas por estudiante (considerando revisiones) y sugiere automáticamente `materias_pendientes_sugeridas` (y `repitiente` si supera las 2 materias reprobadas, editable por el admin antes de confirmar).

## 5. Frontend (`modules/notas/`)

Siguiendo la estructura modular por subdominios (componentes compactos ≤ ~220 líneas, `api/` por subdominio, `baseApi.injectEndpoints`):

```text
modules/notas/
├── config.js  routes.js  notasApi.js  notasLabels.js
├── api/
│   ├── carga/       getPlanillaLapso, saveNotasLapso, corregirNotaLapso, getHistorialNotas
│   ├── cuaderno/    getCuadernoLapso, createEvaluacionParcial, updateEvaluacionParcial,
│   │                deleteEvaluacionParcial, saveCalificacionesParciales, volcarCuadernoLapso
│   ├── cierre/      getRevisionesSeccion, saveRevisionFinal, createEvaluacionPendiente,
│   │                getFinalPrimaria, saveFinalPrimaria
│   └── sabana/      getSabanaSeccion, exportarSabanaSeccion
├── carga/           NotasPage, PlanillaCargaPage, PlanillaNumericaTable, PlanillaPrimariaList,
│                    CorregirNotaDialog, HistorialNotasDrawer
├── cuaderno/        CuadernoTab, EvaluacionParcialDialog, VolcarCuadernoDialog
├── sabana/          SabanaPage, SabanaTable, RevisionesTab, FinalPrimariaTab
└── test/            notasBackend.js, fixtures.js, ...
```

### 5.1 Menú y rutas (`config.js` y `routes.js`)

`permission` del módulo `notas`: `["notas.nota.show", "notas.nota.update"]`.

| Entrada | Ruta | Permiso | Pantalla |
|---|---|---|---|
| Carga de notas (`index`) | `/gedure/notas` | `["notas.nota.show", "notas.nota.update"]` | `NotasPage` (selector de periodo, lapso y tarjetas de secciones/materias accesibles; para el profesor muestra directo sus materias asignadas y si la carga está abierta) |
| Planilla de carga + Cuaderno | `/gedure/notas/secciones/:seccionId/materias/:materiaId` | `["notas.nota.show", "notas.nota.update"]` | `PlanillaCargaPage` (pestañas **Notas del lapso** y **Cuaderno de evaluaciones** opcional en Media Técnica, más selector de lapso e historial) |
| Sábana y cierre de sección | `/gedure/notas/secciones/:seccionId/sabana` | `["notas.nota.show", "notas.nota.update"]` | `SabanaPage` (pestañas **Sábana digital** con botón exportar `.xlsx`, **Revisión / recuperación** en Media Técnica o **Calificación final** en Primaria, e **Historial**) |

### 5.2 Pantallas clave

- **Hub de Notas (`/gedure/notas`):** muestra el estado del lapso activo (banner claro indicando si la carga está abierta o cerrada) y la lista de secciones/materias del usuario (para profesores, solo sus asignaciones; para admin, filtrable por periodo/plan/sección), con indicador de progreso (`18/25 cargadas`) y accesos directos a **Cargar notas** y **Sábana**.
- **Planilla de carga (`/gedure/notas/secciones/:seccionId/materias/:materiaId`):**
  - En **Media Técnica**: tabla limpia de rápida digitación (navegación con `Enter`/`Tab` por input `1–20`, resaltado automático de aprobada/reprobada `< 10`, estado de borrador + `SaveBar`). Si el lapso está cerrado, modo solo lectura con botón **Corregir** (con motivo obligatorio) para quienes tienen `notas.nota.corregir`.
  - En **Primaria**: lista editorial con selector de literal (`A`–`E`) y campo multilínea de descripción cualitativa por estudiante + `SaveBar`.
  - Pestaña **Cuaderno de evaluaciones (opcional, Media Técnica):** barra de progreso de porcentaje asignado (`0%` → `100%`), alta/edición/eliminación de evaluaciones parciales, matriz editable de calificaciones parciales (`0–20`), columna en vivo de **Definitiva proyectada** y botón **"Volcar a definitivas del lapso"** (habilitado al llegar a `100%` con carga abierta).
- **Sábana digital (`/gedure/notas/secciones/:seccionId/sabana`):**
  - Tabla consolidada (scroll horizontal con columna de estudiante fija) mostrando por materia `L1 · L2 · L3 · Prom · Rev · Def`, conteo de aprobadas/reprobadas y materias pendientes; botón **Exportar Excel (`.xlsx`)**.
  - Pestaña **Revisión** (Media Técnica): lista de estudiantes con materias `< 10` para registrar 1.ª y 2.ª forma de revisión y momentos de materias pendientes.
  - Pestaña **Calificación final** (Primaria): tabla con L1, L2, L3, literal sugerido y confirmación del literal final + apreciación anual por el docente guía.
- **Integración en `MiEstudiantePage` (`/gedure/mis-estudiantes/:id`):** nueva pestaña o sección **Calificaciones** mostrando las notas por lapso, promedio, revisión, materias pendientes y apreciación final del periodo activo.

### 5.3 RTK Query

Tags nuevos en `store/services/baseApi.js`: `Nota`, `Cuaderno`, `Sabana`.

## 6. Tests

- **Backend (Pest, `tests/Feature/Notas/` y `tests/Unit/`):**
  - `CalculadorDefinitivaTest` (Unit): redondeo MPPE (`9.50 → 10`, `9.33 → 9`, `14.50 → 15`), sustitución por 1.ª/2.ª revisión, cálculo ponderado del cuaderno (acotado `1..20`), sugerencia de literal en Primaria.
  - `NotasLapsoTest`: carga en lote Media Técnica y Primaria, bloqueo por escala cruzada, bloqueo 422 con `carga_abierta = false` o lapso cerrado, `NotaPolicy` (profesor solo sus asignaciones/sección guiada, 403 en ajenas), corrección post-cierre con `motivo` obligatorio y `notas_historial`.
  - `CuadernoEvaluacionesTest`: CRUD de evaluaciones parciales, límite `≤ 100%`, guardado en lote de parciales y volcado a `notas_lapso` (exige `100%` y `carga_abierta = true`).
  - `RevisionesYFinalPrimariaTest`: 1.ª y 2.ª forma de revisión (bloqueo de 2.ª si aprobó 1.ª), momentos `1..4` de materias pendientes (cambia estado a `aprobada`/`reprobada`), confirmación de calificación final de Primaria (docente guía y admin), y bloqueo 422 al borrar inscripción con notas.
  - `SabanaYMisNotasTest`: sábana consolidada por sección, exportación `.xlsx` (OpenSpout), `GET /mis-estudiantes/{id}/notas` (404 en estudiante ajeno), integración de materias reprobadas en `TransicionPeriodoService`, y cobertura en `RutasPrivadas.php`.
- **Frontend (Vitest + Testing Library + `mockRoutes`):**
  - `NotasPage.test.jsx`, `PlanillaCargaPage.test.jsx` (Media Técnica + Primaria + Cuaderno + corrección post-cierre), `SabanaPage.test.jsx` (sábana, exportación, revisiones, final Primaria), extensión de `MisEstudiantesPage.test.jsx` y `registry.test.js`.

## 7. Plan de PRs (contra `next`)

| # | PR | Contenido |
|---|---|---|
| 0 | `docs: diseño de la fase 3 (carga de notas)` | Este documento (aprobado antes de escribir código). |
| 1 | `feat(notas): permisos, tablas de notas, calculador y carga de lapso` | 5 permisos `notas.*` (`notas.nota.update` en `Role::Profesor`), enums (`NotaLiteral`, `OrigenNota`), migraciones y modelos (`notas_lapso`, `notas_historial`), `CalculadorDefinitiva`, `NotaPolicy`, `NotaLapsoService`, endpoints de carga/corrección/historial + tests + `RutasPrivadas`. |
| 2 | `feat(notas): cuaderno de evaluaciones opcional` | Tablas `evaluaciones_parciales` y `calificaciones_parciales`, `CuadernoService` (CRUD, calificaciones en lote, volcado ponderado al 100%) + endpoints + tests + `RutasPrivadas`. |
| 3 | `feat(notas): revisiones, materias pendientes y final de primaria` | Tablas `revisiones_finales`, `evaluaciones_pendientes` y `calificaciones_finales_primaria`, servicios de cierre, bloqueos 422 en `InscripcionService`/`GradoService`, enriquecimiento de `TransicionPeriodoService` + endpoints + tests. |
| 4 | `feat(notas): sábana digital, exportación Excel y notas en mis-estudiantes` | `SabanaService`, `ExportadorSabana` (OpenSpout `.xlsx`), `GET /mis-estudiantes/{id}/notas` + tests + `RutasPrivadas`. |
| 5 | `feat(front-notas): registro del módulo, hub de notas y planilla de carga` | Registro en `apps/registry.js` y `apps/routes.js`, tags en `baseApi.js`, `notasApi.js`, `NotasPage`, `PlanillaCargaPage` (Media Técnica + Primaria + `SaveBar` + `CorregirNotaDialog` + `HistorialNotasDrawer`) + tests. |
| 6 | `feat(front-notas): cuaderno de evaluaciones opcional` | `CuadernoTab`, `EvaluacionParcialDialog`, `VolcarCuadernoDialog` con proyección en vivo + tests. |
| 7 | `feat(front-notas): sábana digital, revisiones, final de primaria y mis-estudiantes` | `SabanaPage` (`SabanaTable`, exportación `.xlsx`, `RevisionesTab`, `FinalPrimariaTab`) y sección de calificaciones en `MiEstudiantePage` + tests. |
| 8 | `docs: fase 3 implementada` | Actualizar `docs/backend/permisos.md`, `docs/backend/api.md`, `docs/frontend/permisos.md`, `README.md` y `docs/roadmap.md`. |

## 8. Decisiones aprobadas

1. **Media Técnica (1–20):** mínima aprobatoria **`10`**; definitiva anual = promedio de los 3 lapsos redondeado al entero con **`≥ 0,5` sube** (`PHP_ROUND_HALF_UP`, estándar MPPE).
2. **Revisión / recuperación (Media Técnica):** al cierre del año escolar, hasta **2 formas de revisión** (`1` y `2`), sustituyendo la definitiva anual (sin perder el promedio original en el historial). Para **materias pendientes**, hasta 4 momentos de evaluación que actualizan automáticamente su estado (`aprobada`/`reprobada`).
3. **Primaria (literal `A–E` + descripción):** nunca números; al final del año el **docente guía** (o administración) confirma el literal final anual y la apreciación descriptiva a partir de una sugerencia calculada sobre los 3 lapsos.
4. **Cuaderno de evaluaciones opcional (híbrido):** evaluaciones parciales ponderadas por **porcentaje** (suma `100%`, cada evaluación calificada sobre `1–20`) con volcado en un clic a las definitivas del lapso; totalmente opcional para el profesor que prefiera cargar solo la definitiva.
5. **Auditoría:** toda creación, edición, volcado desde cuaderno o corrección post-cierre (con motivo obligatorio) queda registrada en `notas_historial` de forma inmutable.

No quedan preguntas abiertas.
