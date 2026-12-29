# Fase 4 · Boletas y documentos oficiales (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-4--boletas-y-documentos-oficiales-hecha).

## 1. Objetivo y alcance

Emitir las **boletas escolares en PDF** con identidad visual propia de Gedure («Marbete Escolar») y los **documentos oficiales del MPPE en `.docx`** (Resumen Final de Evaluación, Certificación de Calificaciones / Notas Certificadas y Constancia de Estudios) a partir de los datos académicos y notas construidos en las Fases 1–3, con gestión editable de los datos del plantel y de las plantillas Word oficiales desde el panel.

| Dentro de la fase 4 | Fuera (fase en la que llega) |
|---|---|
| **Configuración institucional del plantel** editable desde el panel (nombre oficial, código DEA, RIF, dirección, CDCE/zona educativa, director/a, coordinador/a de evaluación, escudo). | Retención / bloqueo individual de boletas por morosidad financiera — fase 5 (Finanzas). |
| **Una boleta PDF acumulativa y actualizable por estudiante y periodo escolar** (`dompdf`), pre-generada en cola (`default`) para proteger CPU/RAM del VPS: se emite en **L1**, se actualiza con **L1 + L2** y se cierra con **L1 + L2 + L3 + Definitiva / Revisión / Final de Primaria**. | Notificaciones en tiempo real / correo / push al publicar boletas — fases 7 y 9. |
| **Generación masiva en cola** (por sección o por periodo escolar completo, procesando sección a sección en el worker) + generación individual, descarga en ZIP (desde los PDFs ya generados en disco) y detección automática de boletas desactualizadas tras corrección de notas o registro de revisiones. | Conversión automática de `.docx` a `.pdf` (LibreOffice) — descartada para mantener 100 % de fidelidad con las plantillas oficiales y la imagen Docker liviana. |
| **Publicación controlada de boletas** por sección o por periodo escolar para que el representante consulte y descargue solo las boletas `publicada` de sus estudiantes desde `mis-estudiantes`. | Firma electrónica o código QR de verificación pública externa — futuro opcional. |
| **Documentos oficiales MPPE en `.docx`** (`PhpWord TemplateProcessor`): **Resumen Final** (Primaria y Media Técnica), **Notas Certificadas** (Media Técnica) y **Constancia de Estudios**, con **plantillas `.docx` base incluidas** y gestión desde el panel para subir/reemplazar el `.docx` oficial del ministerio y restaurar la plantilla base. | |

---

## 2. Dependencias técnicas e infraestructura

| Componente | Elección | Motivo |
|---|---|---|
| Generación de boletas PDF | `barryvdh/laravel-dompdf` | PHP puro + vistas Blade HTML/CSS, sin Chrome ni binarios externos; liviano y determinista en tests. Al ejecutarse en cola (`default`), las descargas de representantes sirven PDFs ya generados en disco sin cargar CPU/RAM del VPS. |
| Relleno de plantillas Word | `phpoffice/phpword` (`TemplateProcessor`) | Conserva intactos estilos, tablas, márgenes y encabezados del `.docx` oficial del MPPE; soporta variables `${campo}` y clonación de filas (`cloneRowAndSetValues`). |
| Extensión PHP en Docker | Añadir `gd` a `Dockerfile.dev` y `Dockerfile.prod` | Necesaria para incrustar el escudo PNG/JPG/WebP en PDFs con DomPDF y validar imágenes subidas en Configuración del plantel. `zip`, `xml`, `dom` y `mbstring` ya vienen instalados. |
| Escudo por defecto | `backend/resources/assets/escudo.png` | Copia PNG del escudo del plantel (`frontend/src/assets/img/escudo.webp`) para compatibilidad directa con DomPDF sin depender del build de Vite. |
| Almacenamiento | Disco privado `local` (`storage/app/private/documentos/...`) | Nunca en `public/`: cada descarga pasa por controlador autenticado y autorizado (`Policy` / pertenencia → 404). |

---

## 3. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): tablas en español ASCII, `#[Table]` explícito, `restrictOnDelete()` en FKs académicas. Modelos en `App\Models\Documentos\` y enums en `App\Enums\Documentos\`.

### 3.1 `configuracion_plantel` (`Documentos\ConfiguracionPlantel`)

Registro singleton (`id = 1`, creado por seeder con defaults de *Complejo Educativo Privado APEP «La Candelaria»*) con los datos que alimentan encabezados y firmas de boletas y documentos oficiales.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | Registro único (`1`). |
| `nombre` | `string(160)` | Nombre oficial del plantel. |
| `nombre_corto` | `string(80)` | Ej. `C.E.P. APEP La Candelaria`. |
| `codigo_dea` | `string(30)`, nullable | Código DEA del MPPE (ej. `PD00000000`). |
| `rif` | `string(25)`, nullable | Ej. `J-00000000-0`. |
| `dependencia` | `string(40)` | Ej. `Privada` / `Privada subvencionada`. |
| `entidad_federal` | `string(80)`, nullable | Estado (ej. `Miranda` / `Distrito Capital`). |
| `municipio` | `string(80)`, nullable | |
| `parroquia` | `string(80)`, nullable | |
| `ciudad` | `string(80)`, nullable | Usada en fecha/lugar de constancias. |
| `zona_educativa` | `string(120)`, nullable | CDCE / Zona Educativa correspondiente. |
| `direccion` | `string(255)`, nullable | |
| `telefono` | `string(40)`, nullable | |
| `correo` | `string(120)`, nullable | |
| `director_nombre` | `string(120)`, nullable | Nombre completo del/la Director(a). |
| `director_cedula` | `string(25)`, nullable | Cédula del/la Director(a) (ej. `V-12.345.678`). |
| `coordinador_evaluacion_nombre` | `string(120)`, nullable | Nombre del/la Coordinador(a) de Control de Estudio y Evaluación. |
| `coordinador_evaluacion_cedula` | `string(25)`, nullable | |
| `escudo_archivo` | `string(255)`, nullable | Ruta en disco `local` (`documentos/plantel/escudo.png`); si es `null`, usa el escudo institucional incluido en `resources/assets/escudo.png`. |
| `actualizada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `timestamps` | | |

### 3.2 `boletas` (`Documentos\Boleta`)

**Una única boleta acumulativa por inscripción** (`inscripcion_id` único), que se actualiza a lo largo del año escolar conforme avanzan los lapsos (1 → 2 → 3 y revisiones/cierre anual).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `inscripcion_id` | `foreignId` → `inscripciones` (`restrictOnDelete`), `unique` | Una sola boleta por estudiante y periodo escolar. |
| `seccion_id` | `foreignId` → `secciones` (`restrictOnDelete`) | Desnormalizado para filtrar, generar y publicar por sección. |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`) | |
| `lapso_hasta` | `unsignedTinyInteger` | `1`, `2` o `3`: indica hasta qué lapso está consolidado el PDF actual (`1` = solo L1; `2` = L1 + L2; `3` = L1 + L2 + L3 + cierre anual/revisiones). |
| `estado` | `string(20)` | Enum `EstadoBoleta`: `borrador` \| `publicada`. |
| `archivo` | `string(255)` | Ruta en disco `local` (`documentos/boletas/{periodo_id}/{seccion_id}/{inscripcion_id}.pdf`). |
| `hash_datos` | `string(64)` | SHA-256 canónico de las notas (hasta `lapso_hasta`), revisiones/final anual y datos del estudiante usados al renderizar el PDF. Permite detectar en UI si una boleta quedó **desactualizada**. |
| `observacion` | `text`, nullable | Nota institucional u observación opcional al pie de la boleta (máx. 1000 caracteres). |
| `generada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `generada_at` | `timestamp` | |
| `publicada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `publicada_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Índices:** `(seccion_id, estado)`, `(periodo_escolar_id, estado)`.
- **Actualización / regeneración:** regenerar una boleta existente reemplaza su PDF en disco, actualiza `lapso_hasta`, `hash_datos`, `generada_por` y `generada_at`. Conserva su `estado` (`borrador` o `publicada`), o pasa a `publicada` si se solicitó `publicar_al_terminar = true`. (Si un estudiante cambia de sección dentro del mismo periodo, se sincroniza `seccion_id` al regenerar.)

### 3.3 `boleta_lotes` (`Documentos\BoletaLote`)

Seguimiento de cada generación masiva en cola por sección (análogo a `Importacion` en Fase 1, para sondeo de progreso desde el frontend hasta que lleguen notificaciones en Fase 7). Cuando el administrador solicita generar **todo el periodo**, se crea un `BoletaLote` por cada sección con inscripciones activas y se encolan en `default` para que el worker los procese secuencialmente sin sobrecargar el VPS.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `seccion_id` | `foreignId` → `secciones` (`restrictOnDelete`) | |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`) | |
| `lapso_hasta` | `unsignedTinyInteger` | `1`, `2` o `3` (corte hasta el cual se generan las boletas del lote). |
| `estado` | `string(20)` | Enum `EstadoLoteDocumento`: `pendiente` \| `procesando` \| `completado` \| `fallido`. |
| `publicar_al_terminar` | `boolean` default `false` | Solo permitido si el actor también tiene `documentos.boleta.publicar`. |
| `observacion` | `text`, nullable | Observación institucional opcional aplicada al lote. |
| `total` | `unsignedSmallInteger` default `0` | Inscripciones activas de la sección al iniciar el lote. |
| `procesadas` | `unsignedSmallInteger` default `0` | |
| `fallidas` | `unsignedSmallInteger` default `0` | |
| `error` | `text`, nullable | |
| `solicitado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `completado_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Índices:** `(seccion_id, created_at)`, `(periodo_escolar_id, estado)`, `estado`.
- **Concurrencia:** no se permite encolar un segundo lote para la misma `seccion_id` mientras exista uno en estado `pendiente` o `procesando` (responde `409 Conflict`; en generación por periodo completo, omite las secciones que ya tengan un lote activo e informa el resumen).

### 3.4 `plantillas_documento` (`Documentos\PlantillaDocumento`)

Catálogo fijo de los 4 tipos/ámbitos de plantillas `.docx` que gestiona el sistema. Se siembra al migrar/ejecutar seeder; cada entrada apunta por defecto a la plantilla `.docx` base del repositorio y permite subir el `.docx` oficial del MPPE desde el panel.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `tipo` | `string(30)` | Enum `TipoDocumentoOficial`: `resumen_final` \| `notas_certificadas` \| `constancia_estudios`. |
| `ambito` | `string(20)` | Enum `AmbitoPlantilla`: `primaria` \| `media_tecnica` \| `general`. |
| `nombre` | `string(120)` | Nombre legible en el panel. |
| `descripcion` | `string(255)`, nullable | Breve explicación de cuándo se usa. |
| `archivo` | `string(255)`, nullable | Ruta en disco `local` (`documentos/plantillas/{tipo}_{ambito}.docx`) cuando el colegio subió su propia plantilla; `null` = usa plantilla base del sistema. |
| `nombre_original` | `string(180)`, nullable | Nombre del archivo `.docx` subido. |
| `es_personalizada` | `boolean` default `false` | `true` cuando usa un `.docx` subido por el colegio. |
| `variables_detectadas` | `json`, nullable | Marcadores `${...}` extraídos con `TemplateProcessor::getVariables()` al validar el `.docx`. |
| `actualizada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `timestamps` | | |

- **Índice único:** `UNIQUE (tipo, ambito)`.
- **Slots iniciales (4):**
  1. `resumen_final` + `media_tecnica` — Resumen Final de Evaluación (Media Técnica).
  2. `resumen_final` + `primaria` — Resumen Final de Evaluación (Primaria).
  3. `notas_certificadas` + `media_tecnica` — Certificación de Calificaciones (Media Técnica).
  4. `constancia_estudios` + `general` — Constancia de Estudios / Inscripción.

### 3.5 `documentos_emitidos` (`Documentos\DocumentoEmitido`)

Historial y almacenamiento privado de cada documento oficial `.docx` generado. Implementa `Prunable` para limpiar archivos emitidos con más de `documentos.retencion_dias` días (por defecto `90`), borrando el `.docx` en disco en `pruning()`.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `tipo` | `string(30)` | Enum `TipoDocumentoOficial`. |
| `plantilla_id` | `foreignId` → `plantillas_documento` (`nullOnDelete`), nullable | |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`), nullable | Obligatorio en `resumen_final` y `constancia_estudios`; opcional en `notas_certificadas` (abarca varios periodos). |
| `seccion_id` | `foreignId` → `secciones` (`restrictOnDelete`), nullable | Obligatorio en `resumen_final`. |
| `estudiante_id` | `foreignId` → `estudiantes` (`restrictOnDelete`), nullable | Obligatorio en `notas_certificadas` y `constancia_estudios`. |
| `estado` | `string(20)` | Enum `EstadoLoteDocumento`: `pendiente` \| `procesando` \| `completado` \| `fallido`. |
| `archivo` | `string(255)`, nullable | Ruta en disco `local` (`documentos/oficiales/{id}.docx`). |
| `nombre_descarga` | `string(180)` | Nombre amigable al descargar (ej. `resumen-final-3ero-A-2025-2026.docx`). |
| `parametros` | `json`, nullable | Parámetros usados al emitir (ver §5). |
| `error` | `text`, nullable | |
| `emitido_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `emitido_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Índices:** `(tipo, created_at)`, `seccion_id`, `estudiante_id`, `estado`.

---

## 4. Diseño de las boletas PDF propias de Gedure

### 4.1 Modelo acumulativo (`lapso_hasta`: 1 → 2 → 3)

Cada estudiante tiene **una sola boleta por periodo escolar**, que evoluciona a medida que avanza el año:

1. **Media Técnica (`escala = numerica`, `1–20`, mínima `10`):**
   - La tabla principal siempre muestra la estructura completa del año escolar: `Materia | 1.º Lapso | 2.º Lapso | 3.º Lapso | Promedio | Revisión | Definitiva | Estado`.
   - **Emitida hasta Lapso 1 (`lapso_hasta = 1`):** rellena `1.º Lapso` y muestra promedio parcial del 1.º lapso; las columnas de L2, L3 y definitiva anual quedan con `—`.
   - **Actualizada hasta Lapso 2 (`lapso_hasta = 2`):** conserva `1.º Lapso` y agrega `2.º Lapso` (con promedios parciales de L1 y L2); L3 y definitiva anual quedan con `—`.
   - **Actualizada hasta Lapso 3 (`lapso_hasta = 3`):** muestra `L1 | L2 | L3`, calcula **Promedio** (`PHP_ROUND_HALF_UP`), incluye **Revisión** (1.ª y/o 2.ª forma si aplica), **Definitiva** y **Estado** (*Aprobada* / *Reprobada*), además del resumen de materias aprobadas/reprobadas. Si luego de cerrar L3 un estudiante presenta revisión (1.ª o 2.ª forma), la boleta se marca automáticamente como **Desactualizada** para regenerarla y actualizar su definitiva.
   - En todos los cortes muestra bloque de **Materias pendientes** (si el estudiante tiene alguna registrada en el periodo, con sus momentos rendidos y estado).
2. **Primaria (`escala = literal`, `A–E` — nunca números):**
   - **Tabla resumen acumulativa por área:** `Área de formación | 1.º Lapso | 2.º Lapso | 3.º Lapso` mostrando los literales (`A–E`) hasta `lapso_hasta` (las columnas posteriores con `—`).
   - **Informes descriptivos por lapso:** bloque ordenado por lapso incluido (`1.º Lapso`, y al actualizar se suman `2.º Lapso` y `3.º Lapso`) con la descripción cualitativa de cada área, conservando el historial completo del año en el mismo documento.
   - **Cierre anual (cuando `lapso_hasta = 3` y existe `CalificacionFinalPrimaria`):** bloque destacado de **Calificación Final Anual** con el literal confirmado (`A–E`) y la apreciación descriptiva final del docente guía.
   - Pie con leyenda oficial MPPE de significados `A`–`E`.
3. **Identidad visual («Marbete Escolar»):**
   - Hoja tamaño Carta (`letter`), tipografía limpia sans-serif (`DejaVu Sans`), encabezado con escudo, nombre oficial, código DEA, RIF, dirección y título (`Boletín Informativo · Periodo YYYY–YYYY · Actualizado hasta N.º Lapso`).
   - Ficha compacta del estudiante: apellidos y nombres, cédula, grado/año, sección, plan/mención, n.º de lista, periodo escolar y docente guía.
   - Pie institucional con 3 espacios de firma (Director/a, Coordinador/a de Evaluación o Docente Guía, Representante), fecha de emisión en `SCHOOL_TIMEZONE` (`America/Caracas`) y código corto de control (`substr(hash_datos, 0, 10)`).
4. **Publicación, actualización y protección del VPS:**
   - **Pre-generación en cola (`default`):** el job `GenerarBoletasSeccion` procesa los estudiantes de una sección secuencialmente (actualizando `procesadas` y liberando memoria de DomPDF entre estudiantes). Las descargas de representantes sirven directamente el archivo estático desde `storage/app/private` sin consumir CPU ni RAM.
   - **Publicación controlada:** se publica/despublica por **sección** o por **periodo escolar completo** (también existe la acción en una boleta puntual si administración lo necesita). Al generar un lote, el administrador puede marcar `publicar_al_terminar = true` (si tiene `documentos.boleta.publicar`). Si una sección ya estaba publicada en L1 y se regenera hasta L2, la UI avisa claramente que el PDF publicado se actualizará al terminar (o permite despublicar antes si prefieren revisarlo en privado).
   - **Detección de desactualización:** al listar boletas en administración, se compara `boleta.hash_datos` contra el hash actual de las notas hasta `lapso_hasta` (incluyendo revisiones/pendientes/final de Primaria) y se expone `desactualizada: bool`.
   - **Descarga en ZIP por sección:** empaqueta directamente los PDFs ya pre-generados en disco (sin renderizar nada), por lo que es casi instantáneo y de bajísimo costo en el VPS.
   - **Representantes:** en `mis-estudiantes`, cada estudiante muestra **una tarjeta por periodo escolar** con su boleta publicada (indicando hasta qué lapso está actualizada y fecha de emisión). Si el estudiante no pertenece al representante o su boleta sigue en `borrador`, responde **`404`**. Además, la pestaña **Calificaciones** de `mis-estudiantes` queda sincronizada con la boleta publicada como espejo móvil: solo muestra notas hasta `boleta.lapso_hasta` cuando la boleta está `publicada` (y se oculta si no hay boleta publicada o se despublica). La retención individual por morosidad se integrará sobre este punto único en la **Fase 5 (Finanzas)**.
   - **Nota sobre `LapsoCerrado`:** la generación se dispara explícitamente desde administración (no automáticamente al cerrar un lapso) para que el equipo decida el momento exacto tras revisar sábanas, revisiones o apreciaciones de Primaria.

---

## 5. Documentos oficiales del MPPE (`.docx` con `PhpWord`)

### 5.1 Flujo de generación

- **Resumen Final de Evaluación (`resumen_final`):** procesa toda una sección (`periodo_escolar_id`, `seccion_id`, `tipo_evaluacion`: `final` | `revision` | `materia_pendiente`, `mes_ano` opcional). Corre en cola **`default`** (`GenerarDocumentoOficial`), con sondeo en UI hasta `completado` y descarga del `.docx`.
- **Certificación de Calificaciones / Notas Certificadas (`notas_certificadas`):** por estudiante de Media Técnica (`estudiante_id`, `periodo_ids` opcional para filtrar años o todos los cursados en el plantel, `lugar_fecha` opcional). Se genera al instante (1 estudiante, < 200 ms) y queda registrado en `documentos_emitidos` listo para descargar y re-descargar desde el historial.
- **Constancia de Estudios (`constancia_estudios`):** por estudiante y periodo (`estudiante_id`, `periodo_escolar_id`, `destinatario` / `motivo` opcional, `fecha_emision` opcional). Generación síncrona inmediata con registro en `documentos_emitidos`.

### 5.2 Plantillas base incluidas y gestión de `.docx` oficial

- El repositorio incluye **4 plantillas `.docx` base** limpias y funcionales en `backend/resources/documentos/plantillas/`:
  - `resumen_final_media_tecnica.docx`
  - `resumen_final_primaria.docx`
  - `notas_certificadas_media_tecnica.docx`
  - `constancia_estudios_general.docx`
- Desde el panel (**Documentos › Plantillas Word**), el administrador puede:
  1. Ver el **catálogo exacto de marcadores `${...}`** admitidos por cada tipo (con botón para copiar cada marcador).
  2. **Descargar la plantilla actual** (o la base) como referencia para adaptarla al formato oficial del MPPE.
  3. **Subir su `.docx` oficial** (validando extensión/MIME `.docx`, tamaño máx. 5 MB y legibilidad con `TemplateProcessor`; se extraen y guardan `variables_detectadas` para informar al instante qué marcadores reconoce el archivo y si hay alguno desconocido).
  4. **Restaurar la plantilla base** en cualquier momento.

### 5.3 Marcadores estándar soportados (`${...}`)

**Comunes del plantel (en todas las plantillas):**
- `${plantel_nombre}`, `${plantel_nombre_corto}`, `${plantel_codigo_dea}`, `${plantel_rif}`, `${plantel_dependencia}`, `${plantel_entidad}`, `${plantel_municipio}`, `${plantel_parroquia}`, `${plantel_ciudad}`, `${plantel_zona_educativa}`, `${plantel_direccion}`, `${plantel_telefono}`, `${plantel_correo}`
- `${director_nombre}`, `${director_cedula}`, `${coordinador_nombre}`, `${coordinador_cedula}`
- `${fecha_emision}`, `${fecha_emision_larga}`, `${mes_emision}`, `${ano_emision}`

**Resumen Final — Media Técnica (`resumen_final` / `media_tecnica`):**
- Encabezado: `${periodo_nombre}`, `${plan_nombre}`, `${plan_codigo_ministerio}`, `${grado_nombre}`, `${seccion_nombre}`, `${tipo_evaluacion}`, `${mes_ano}`, `${total_estudiantes}`, `${total_masculino}`, `${total_femenino}`
- Bloques repetibles:
  - Filas de estudiantes (`cloneRowAndSetValues` sobre `${est_num}`): `${est_num}`, `${est_cedula}`, `${est_apellidos}`, `${est_nombres}`, `${est_nombre_completo}`, `${est_sexo}`, `${est_fecha_nacimiento}`, `${est_lugar_nacimiento}`, `${est_estado_nacimiento}`, `${est_mat_1}`..`${est_mat_15}`, `${est_aprobadas}`, `${est_reprobadas}`, `${est_observacion}`
  - Filas de materias del pensum (`cloneRowAndSetValues` sobre `${mat_num}`): `${mat_num}`, `${mat_codigo}`, `${mat_nombre}`, `${mat_nombre_corto}`, `${mat_docente_nombre}`, `${mat_docente_cedula}`

**Resumen Final — Primaria (`resumen_final` / `primaria`):**
- Encabezado común + `${docente_guia_nombre}`, `${docente_guia_cedula}`
- Filas de estudiantes (`${est_num}`): `${est_num}`, `${est_cedula}`, `${est_apellidos}`, `${est_nombres}`, `${est_sexo}`, `${est_fecha_nacimiento}`, `${est_literal_l1}`, `${est_literal_l2}`, `${est_literal_l3}`, `${est_literal_final}`, `${est_apreciacion_final}`, `${est_situacion}`

**Notas Certificadas — Media Técnica (`notas_certificadas` / `media_tecnica`):**
- Datos del estudiante y plan: `${est_cedula}`, `${est_nacionalidad}`, `${est_apellidos}`, `${est_nombres}`, `${est_fecha_nacimiento}`, `${est_lugar_nacimiento}`, `${est_estado_nacimiento}`, `${plan_nombre}`, `${plan_codigo_ministerio}`
- Filas de calificaciones por grado/materia (`cloneRowAndSetValues` sobre `${fila_grado}`): `${fila_grado}`, `${fila_periodo}`, `${fila_materia}`, `${fila_nota_num}`, `${fila_nota_letras}` (ej. `DIECIOCHO`), `${fila_tipo_eval}` (`F` Final / `R` Revisión / `P` Pendiente), `${fila_mes_ano}`, `${fila_plantel_codigo}`

**Constancia de Estudios (`constancia_estudios` / `general`):**
- `${est_cedula}`, `${est_nacionalidad}`, `${est_apellidos}`, `${est_nombres}`, `${est_nombre_completo}`, `${est_fecha_nacimiento}`, `${grado_nombre}`, `${seccion_nombre}`, `${plan_nombre}`, `${periodo_nombre}`, `${destinatario}`, `${motivo}`

> `TemplateProcessor` ignora silenciosamente los marcadores del diccionario que no aparezcan en el `.docx` subido, así el colegio puede usar solo las variables que correspondan a la versión oficial del formato MPPE sin romper la generación.

---

## 6. Permisos y autorización

7 permisos nuevos en `App\Enums\Permission` (catálogo total: 36 → **43 permisos**).

| Permiso | Qué autoriza | Rol por defecto |
|---|---|---|
| `documentos.boleta.show` | Listar boletas, consultar lotes y descargar PDFs/ZIPs (si se asigna a un profesor, `BoletaPolicy` lo acota a las secciones donde es docente guía). | `admin` |
| `documentos.boleta.generar` | Generar o actualizar boletas PDF (individual, por sección o por periodo escolar). | `admin` |
| `documentos.boleta.publicar` | Publicar y despublicar boletas para representantes. | `admin` |
| `documentos.oficial.show` | Ver historial y descargar documentos oficiales `.docx` emitidos. | `admin` |
| `documentos.oficial.generar` | Emitir Resumen Final, Notas Certificadas y Constancias de Estudios. | `admin` |
| `documentos.plantilla.update` | Gestionar plantillas `.docx` (ver detalle, descargar, subir reemplazo, restaurar base). | `admin` |
| `documentos.plantel.update` | Consultar y editar los datos del plantel, autoridades y escudo. | `admin` |

**Representantes:** siguen usando `mis-estudiantes.estudiante.show` (sin permisos `documentos.*`). `MisEstudiantesController` verifica pertenencia `estudiante → representante` y estado `boleta.estado === EstadoBoleta::Publicada`, devolviendo **`404`** si no pertenece o no está publicada.

---

## 7. Endpoints API

Todas las rutas bajo `/api/documentos/...` (`routes/documentos.php`) con `auth:sanctum` y `account.active`, más 2 rutas en `/api/mis-estudiantes/...`.

### 7.1 Configuración del plantel

| Método y ruta | Permiso | Respuesta |
|---|---|---|
| `GET /documentos/plantel` | `documentos.plantel.update` \| `documentos.boleta.show` \| `documentos.oficial.show` | `{status, data: ConfiguracionPlantel}` |
| `PUT /documentos/plantel` | `documentos.plantel.update` | Actualiza datos institucionales y autoridades. |
| `POST /documentos/plantel/escudo` | `documentos.plantel.update` | Sube escudo (PNG/JPG/WebP, máx. 2 MB), guarda versión optimizada en `local`. |
| `DELETE /documentos/plantel/escudo` | `documentos.plantel.update` | Restaura escudo institucional por defecto. |
| `GET /documentos/plantel/escudo` | `documentos.plantel.update` | Devuelve la imagen actual del escudo (para vista previa en el formulario). |

### 7.2 Boletas PDF

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /documentos/boletas/secciones/{seccionId}` | `documentos.boleta.show` \| `generar` \| `publicar` (+ `BoletaPolicy`) | Devuelve `seccion`, `lapsos`, `lapso_sugerido` (último lapso cerrado o activo), `lote_activo` (último lote de la sección), `resumen` (`total_estudiantes`, `generadas`, `publicadas`, `desactualizadas`) y filas por estudiante con estado de su boleta (`lapso_hasta`, `estado`, `desactualizada`, `generada_at`). |
| `POST /documentos/boletas/secciones/{seccionId}/lotes` | `documentos.boleta.generar` | Body: `{lapso_hasta: 1\|2\|3, observacion?, publicar_al_terminar?}`. Encola `GenerarBoletasSeccion` (`default`) y devuelve `202` con `BoletaLote` (o `409` si ya hay un lote en curso para esa sección). |
| `POST /documentos/boletas/periodos/{periodoId}/lotes` | `documentos.boleta.generar` | Body: `{lapso_hasta: 1\|2\|3, observacion?, publicar_al_terminar?}`. Crea y encola un `BoletaLote` en `default` por cada sección del periodo con inscripciones activas (omitiendo secciones ya en cola) y devuelve `202` con resumen + lista de lotes creados. |
| `GET /documentos/boletas/lotes/{loteId}` | `documentos.boleta.show` \| `generar` | Estado/progreso del lote (sondeo cada 2 s desde UI mientras `pendiente` \| `procesando`). |
| `POST /documentos/boletas/inscripciones/{inscripcionId}` | `documentos.boleta.generar` | Body: `{lapso_hasta: 1\|2\|3, observacion?}`. Genera o actualiza al instante la boleta individual del estudiante y devuelve `Boleta`. |
| `POST /documentos/boletas/secciones/{seccionId}/publicar` | `documentos.boleta.publicar` | Publica todas las boletas ya generadas de la sección. |
| `POST /documentos/boletas/secciones/{seccionId}/despublicar` | `documentos.boleta.publicar` | Devuelve a `borrador` las boletas de la sección. |
| `POST /documentos/boletas/periodos/{periodoId}/publicar` | `documentos.boleta.publicar` | Publica todas las boletas generadas del periodo escolar. |
| `POST /documentos/boletas/periodos/{periodoId}/despublicar` | `documentos.boleta.publicar` | Devuelve a `borrador` todas las boletas del periodo escolar. |
| `POST /documentos/boletas/{boletaId}/publicar` | `documentos.boleta.publicar` | Publica una boleta individual. |
| `POST /documentos/boletas/{boletaId}/despublicar` | `documentos.boleta.publicar` | Despublica una boleta individual. |
| `GET /documentos/boletas/{boletaId}/descargar` | `documentos.boleta.show` \| `generar` \| `publicar` (+ `BoletaPolicy`) | Descarga `application/pdf` desde disco (`?inline=1` para previsualizar en navegador). |
| `GET /documentos/boletas/secciones/{seccionId}/zip` | `documentos.boleta.show` \| `generar` (+ `BoletaPolicy`) | Empaqueta y descarga el ZIP con las boletas ya generadas de la sección (sin renderizar PDFs). |

### 7.3 Plantillas Word del ministerio

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /documentos/plantillas` | `documentos.plantilla.update` \| `documentos.oficial.generar` | Lista los 4 slots de plantillas con metadatos, `variables_detectadas` y el diccionario de marcadores soportados por cada slot. |
| `POST /documentos/plantillas/{plantillaId}/archivo` | `documentos.plantilla.update` | Multipart `archivo` (`.docx`, máx. 5 MB). Valida con `TemplateProcessor`, guarda en disco `local` y devuelve variables detectadas + advertencias. |
| `DELETE /documentos/plantillas/{plantillaId}/archivo` | `documentos.plantilla.update` | Elimina el `.docx` personalizado y restaura la plantilla base del sistema. |
| `GET /documentos/plantillas/{plantillaId}/descargar` | `documentos.plantilla.update` | Descarga la plantilla actual (`?base=1` descarga la plantilla base del sistema). |

### 7.4 Documentos oficiales (`.docx`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /documentos/oficiales` | `documentos.oficial.show` \| `generar` | Historial paginado de `documentos_emitidos` con filtros `tipo`, `periodo_escolar_id`, `seccion_id`, `estudiante_id`, `estado`. |
| `GET /documentos/oficiales/{documentoId}` | `documentos.oficial.show` \| `generar` | Detalle y estado de un documento emitido (para sondeo de `resumen_final` en cola). |
| `POST /documentos/oficiales/resumen-final` | `documentos.oficial.generar` | Body: `{seccion_id, tipo_evaluacion?, mes_ano?}`. Encola `GenerarDocumentoOficial` (`default`) y devuelve `202` con `DocumentoEmitido`. |
| `POST /documentos/oficiales/notas-certificadas` | `documentos.oficial.generar` | Body: `{estudiante_id, periodo_ids?, lugar_fecha?}`. Genera `.docx` en el acto y devuelve `201` con `DocumentoEmitido` listo para descargar. |
| `POST /documentos/oficiales/constancia-estudios` | `documentos.oficial.generar` | Body: `{estudiante_id, periodo_escolar_id, destinatario?, motivo?, fecha_emision?}`. Genera `.docx` en el acto y devuelve `201` con `DocumentoEmitido`. |
| `GET /documentos/oficiales/{documentoId}/descargar` | `documentos.oficial.show` \| `generar` | Descarga `.docx` (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`). |

### 7.5 Integración `mis-estudiantes` (representantes)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /mis-estudiantes/{estudianteId}/boletas` | `mis-estudiantes.estudiante.show` (pertenencia → 404) | Lista las boletas `publicada` del estudiante (una por periodo escolar, ordenadas del más reciente al más antiguo, indicando `lapso_hasta` y `generada_at`). |
| `GET /mis-estudiantes/{estudianteId}/boletas/{boletaId}/descargar` | `mis-estudiantes.estudiante.show` (pertenencia + `publicada` → 404) | Sirve directamente el PDF pre-generado (`?inline=1` para ver en pestaña). |
| `GET /mis-estudiantes/{estudianteId}/notas` *(ajuste)* | `mis-estudiantes.estudiante.show` | Solo devuelve las calificaciones de cada periodo hasta `boleta.lapso_hasta` si existe boleta `publicada` (incluyendo revisiones y cierre anual solo cuando `lapso_hasta = 3`); sin boleta publicada el periodo no expone notas. |

---

## 8. Pantallas del frontend (`modules/documentos/` + integraciones)

Siguiendo la estética editorial plana del panel ([docs/guias/codigo-commits-prs.md](../guias/codigo-commits-prs.md)): `SectionLabel` contextual (`Administración · Documentos`), encabezado con `Divider` de alto contraste, filtros directamente sobre `background.default` (sin paper contenedor) y tarjetas/tablas sobre `background.surface`.

### 8.1 Registro del módulo (`modules/documentos/config.js`)

Ubicación en `apps/registry.js`: `usuarios` → `academico` → `notas` → **`documentos`** → `mis-estudiantes`.

| Entrada del menú | Ruta | Permiso(s) |
|---|---|---|
| **Boletas** | `/gedure/documentos` (`index`) | `documentos.boleta.show` \| `generar` \| `publicar` |
| **Documentos oficiales** | `/gedure/documentos/oficiales` | `documentos.oficial.show` \| `generar` |
| **Plantillas Word** | `/gedure/documentos/plantillas` | `documentos.plantilla.update` |
| **Datos del plantel** | `/gedure/documentos/plantel` | `documentos.plantel.update` |

### 8.2 Pantallas principales

1. **`BoletasPage`** (`/gedure/documentos`):
   - Encabezado con acción secundaria **Acciones del periodo** (generar boletas en cola para todo el periodo escolar / publicar o despublicar todas las boletas del periodo).
   - Barra de filtros sin paper contenedor: selector de **Periodo escolar** y **Sección**.
   - Banda de resumen de la sección (Estudiantes activos, Generadas, Publicadas, Desactualizadas) y acciones primarias: **Generar / actualizar lote**, **Publicar / Despublicar sección**, **Descargar ZIP**.
   - Banner de progreso con sondeo automático (`pollingInterval: 2000`) cuando existe un `BoletaLote` en `pendiente`/`procesando`.
   - Tabla de estudiantes de la sección: N.º lista, Estudiante, Cédula, Consolidado hasta (`1.º lapso` / `2.º lapso` / `3.º lapso · Final`), Estado (*Sin generar* / *Borrador* / *Publicada* + chip *Desactualizada* si cambiaron notas o revisiones), Última generación y acciones por fila (**Generar / Actualizar**, **Publicar / Despublicar**, **Ver / Descargar PDF**).
   - Diálogo al generar lote (sección o periodo) o individual: elegir **hasta qué lapso consolidar** (`1`, `2` o `3`, preseleccionado con `lapso_sugerido`), observación institucional opcional y (en lote) marcar **Publicar al terminar**.
2. **`DocumentosOficialesPage`** (`/gedure/documentos/oficiales`):
   - Acciones superiores en tarjetas compactas para los 3 generadores (abren su diálogo con campos específicos):
     - **Resumen Final de Evaluación** (periodo + sección + tipo de evaluación + mes/año → encola y sondea hasta listo para descargar).
     - **Notas Certificadas** (buscador de estudiante de Media Técnica + selección opcional de años/periodos → descarga `.docx` inmediata).
     - **Constancia de Estudios** (buscador de estudiante + periodo + destinatario/motivo opcional + fecha con `DateHook` → descarga `.docx` inmediata).
   - Historial paginado de documentos emitidos con filtros por tipo y periodo, estado y botón **Descargar `.docx`**.
3. **`PlantillasPage`** (`/gedure/documentos/plantillas`):
   - 4 tarjetas (una por slot: Resumen Final MT, Resumen Final Primaria, Notas Certificadas, Constancia de Estudios) indicando si usa **Plantilla base** o **Personalizada** (con nombre de archivo y fecha).
   - Acciones: **Subir `.docx` oficial**, **Descargar actual**, **Descargar base**, **Restaurar base** y botón **Ver marcadores** (drawer/diálogo con la lista de `${...}` copiables y el estado de las variables detectadas en el `.docx` actual).
4. **`PlantelPage`** (`/gedure/documentos/plantel`):
   - Formulario por secciones limpias: **Identidad del plantel** (nombre, nombre corto, código DEA, RIF, dependencia), **Ubicación y contacto** (entidad federal, municipio, parroquia, ciudad, CDCE/zona educativa, dirección, teléfono, correo), **Autoridades firmantes** (Director/a y cédula, Coordinador/a de Evaluación y cédula) y **Escudo institucional** (vista previa + subir/restaurar).

### 8.3 Integraciones en módulos existentes

- **`modules/mis-estudiantes/MiEstudiantePage.jsx`:** nueva pestaña **Boletas** junto a *Ficha* y *Calificaciones* (una tarjeta por periodo escolar con la boleta publicada, indicando hasta qué lapso está actualizada y botones **Ver PDF** / **Descargar PDF**). La pestaña *Calificaciones* actúa como espejo móvil de las notas publicadas hasta `boleta.lapso_hasta`, mostrando aviso claro cuando aún no hay boleta publicada.
- **`modules/academico/secciones/SeccionPage.jsx` y `modules/notas/carga/NotasSeccionCard.jsx`:** acceso contextual **Boletas** hacia `/gedure/documentos?periodo_id=...&seccion_id=...` (visible solo con `documentos.boleta.*`).
- **`modules/usuarios/estudiantes/EstudiantePage.jsx`:** acción contextual **Emitir documento** hacia `/gedure/documentos/oficiales?estudiante_id=...` (visible solo con `documentos.oficial.generar`).
- **`modules/usuarios/permisos/permissionLabels.js`:** etiquetas legibles para los recursos `boleta`, `oficial`, `plantilla`, `plantel` y las acciones `generar`, `publicar`.
- **`store/services/baseApi.js`:** añadir tags `"Plantel"`, `"Boleta"`, `"PlantillaDocumento"`, `"DocumentoOficial"` e invalidación cruzada de `"Boleta"` al guardar/corregir notas o revisiones.

---

## 9. Plan de PRs pequeños y revisables

| PR | Scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-4-documentos.md`). |
| **PR #1** | `[feat(documentos)]` | Dependencias (`laravel-dompdf`, `phpword`, `gd` en Dockerfiles), escudo PNG base, migraciones/modelos/enums/permisos (`documentos.*`), seeder `ConfiguracionPlantel` + `PlantillaDocumento` y endpoints de **Configuración del plantel** + tests Pest. |
| **PR #2** | `[feat(documentos)]` | **Boletas PDF acumulativas**: `BoletaDataBuilder`, `GeneradorBoletaPdf`, vistas Blade (Media Técnica y Primaria), job `GenerarBoletasSeccion`, endpoints de lote por sección y por periodo, individual, publicar/despublicar, PDF, ZIP y detección de `desactualizada` + tests Pest. |
| **PR #3** | `[feat(documentos)]` | **Plantillas Word y Documentos Oficiales**: 4 plantillas `.docx` base, `PlantillaWordService`, generadores de Resumen Final (MT y Primaria), Notas Certificadas y Constancia de Estudios, job `GenerarDocumentoOficial` y endpoints CRUD/emisión/descarga + tests Pest. |
| **PR #4** | `[feat(documentos)]` | **Integración `mis-estudiantes`** en backend: listar y descargar boletas `publicada` (404 para ajenos y borradores) y sincronizar `GET /mis-estudiantes/{id}/notas` con `boleta.lapso_hasta` publicada + tests Pest. |
| **PR #5** | `[feat(front-documentos)]` | Registro del módulo `documentos`, etiquetas de permisos, `baseApi` tags, pantalla **Datos del plantel** y pantalla **Plantillas Word** (+ tests Vitest). |
| **PR #6** | `[feat(front-documentos)]` | Pantalla **Boletas** (lotes por sección y por periodo con sondeo, publicación, ZIP, desactualizadas) + pestaña **Boletas** en `mis-estudiantes` y enlaces contextuales (+ tests Vitest). |
| **PR #7** | `[feat(front-documentos)]` | Pantalla **Documentos oficiales** (asistentes de Resumen Final, Notas Certificadas y Constancia de Estudios + historial y descarga `.docx`) (+ tests Vitest). |
| **PR #8** | `[docs]` | Actualización de `docs/backend/permisos.md`, `docs/backend/api.md`, `docs/frontend/permisos.md`, `docs/fases/fase-4-documentos.md`, `docs/roadmap.md` y `README.md` + verificación completa. |

---

## 10. Decisiones aprobadas

1. **Documentos oficiales del MPPE:** Resumen Final (Media Técnica y Primaria), Notas Certificadas (Media Técnica) y Constancia de Estudios, entregados en **`.docx`** (sin LibreOffice en Docker), con **4 plantillas `.docx` base incluidas** y gestión desde el panel para subir/reemplazar el `.docx` oficial y restaurar la base.
2. **Boletas PDF acumulativas pre-generadas en cola:** **una sola boleta por estudiante y periodo escolar** (`UNIQUE (inscripcion_id)`), que se actualiza conforme avanzan los lapsos (`lapso_hasta`: `1` → `2` → `3` con definitiva/revisión/cierre anual), pre-generada en cola (`default`) por sección o periodo completo para no sobrecargar el VPS al descargar; ZIP empaquetado desde los PDFs ya en disco; detección automática de boletas `desactualizada` tras cambios de notas o revisiones.
3. **Retención por morosidad:** fuera de Fase 4; se integrará en **Fase 5 (Finanzas)** sobre el acceso de representantes a boletas.
4. **Configuración del plantel:** registro editable en base de datos desde el panel (`documentos.plantel.update`) con defaults precargados de *Complejo Educativo Privado APEP «La Candelaria»* y escudo personalizable.
5. **Representantes:** acceden únicamente a las boletas `publicada` de sus estudiantes vinculados desde `mis-estudiantes` (`mis-estudiantes.estudiante.show`, `404` ante acceso ajeno o boleta en borrador), y la vista web **Calificaciones** se sincroniza estrictamente con la boleta publicada (mostrando notas solo hasta `boleta.lapso_hasta` y ocultándose si no está publicada), de modo que el bloqueo por morosidad de Fase 5 controle ambas vistas desde un único punto.
