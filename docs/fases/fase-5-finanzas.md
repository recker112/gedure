# Fase 5 · Finanzas (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-5--finanzas).

## 1. Objetivo y alcance

Construir el núcleo financiero de Gedure sobre los registros de estudiantes, representantes e inscripciones de las Fases 1–4: **catálogo de conceptos y tarifas**, **deudas individuales y lotes masivos en cola** (mensualidades, inscripción y otros conceptos), **monederos con libro mayor inmutable y transferencia de saldo entre cuentas**, **tasa oficial del BCV sincronizada** y **retención de boletas y calificaciones por morosidad** conectada al punto único preparado en la [Fase 4](fase-4-documentos.md).

| Dentro de la fase 5 | Fuera (fase en la que llega) |
|---|---|
| **Configuración financiera editable** (moneda por defecto, días de gracia, umbral y alcance del bloqueo por mora, **generación automática mensual** el día 1 y **autoservicio de transferencias desactivable**, apagado por defecto). | Reporte de pagos bancarios con comprobante y conciliación automática de estados de cuenta — **Fase 6 (Pagos)**. Los enums ya reservan `origen = pago_verificado` y `tipo = pago_verificado`. |
| **Tasa oficial del BCV** con sincronización programada, registro manual y tabla histórica por `fecha_valor`. | Recordatorios automáticos de deuda, avisos de bloqueo y reemplazo del sondeo de lotes por eventos en tiempo real — **Fase 7 (Comunicación)** y **Fase 9 (Web Push)**. |
| **Conceptos de cobro y tarifas** reutilizables (mensualidad, inscripción, otros) integrados con `estudiantes.becado`, nivel educativo y plan de estudio. | Facturación fiscal SENIAT / imprenta digital — fuera del alcance actual. |
| **Deudas individuales, generación automática mensual** (el 1.º de cada mes vía `schedule`) y **lote manual** en cola (`default`) para inscripción u otros conceptos, con previsualización, idempotencia, incidencias y abono automático opcional desde monedero. *(Pagar una deuda de inscripción no inscribe automáticamente en Académico.)* | |
| **Abonos en taquilla y desde monedero**, más **exoneración** y **anulación** auditadas con reverso automático de abonos hechos con monedero. | |
| **Monederos como crédito escolar en USD referencial**, con libro mayor inmutable (*append-only*), registro exacto de la moneda, monto recibido (Bs. o USD) y **tasa BCV del día de cada recarga**, y transferencia entre cuentas bajo bloqueo pesimista ordenado por `id`. | |
| **Retención por morosidad** integrada sobre `mis-estudiantes` (boletas PDF y pestaña *Calificaciones*) con **exenciones / convenios de pago** auditados. | |
| **Módulo `mis-finanzas`** para que los representantes consulten su saldo, deudas, tasa BCV, paguen con monedero y transfieran saldo (si está habilitado). | |

---

## 2. Convenciones técnicas y aritmética monetaria

### 2.1 Enteros exactos (`App\Support\Dinero`, nunca `float`)

La extensión `bcmath` **no está instalada** en el contenedor PHP (`app`), por lo que toda aritmética monetaria se encapsula en la clase pura **`App\Support\Dinero`** operando exclusivamente con enteros de 64 bits:

- **Montos en centavos** (`unsignedBigInteger`): p. ej. `$45.50` se almacena como `4550`.
- **Tasas BCV escaladas por `10000`** (`tasa_x10000`, `unsignedBigInteger`): p. ej. `54.3215` Bs./USD se almacena como `543215`.
- **Conversión USD ↔ VES con redondeo mitad hacia arriba** usando `intdiv` puro:
  - USD → VES: `intdiv($centavosUsd * $tasaX10000 + 5000, 10000)`.
  - VES → USD: `intdiv($centavosVes * 10000 + intdiv($tasaX10000, 2), $tasaX10000)`.
  - Sin dependencias extra y con cobertura unitaria al 100 % (`tests/Unit/Finanzas/DineroTest.php`).
- **Contrato JSON:**
  - **Entrada:** cadenas o números decimales validados por regex (`/^\d+(\.\d{1,2})?$/` para montos y `/^\d+(\.\d{1,4})?$/` para tasas), convertidos a entero en el `FormRequest` / Service mediante `Dinero::desdeDecimal()`.
  - **Salida:** cada monto expone `*_centavos` (`int`) junto a su cadena decimal exacta (`"45.50"`); cada tasa expone `tasa_x10000` (`int`) y `tasa` (`"54.3215"`).

### 2.2 Concurrencia y libro mayor

- Toda operación sobre `monederos` y `deudas` corre dentro de `DB::transaction()` adquiriendo **`lockForUpdate()`**.
- En transferencias entre dos cuentas, los registros de `monederos` se bloquean siempre en **orden ascendente de `id`** para eliminar riesgo de *deadlocks*.
- `monedero_movimientos` es **inmutable (*append-only*, `UPDATED_AT = null`)**: nunca se edita ni elimina una fila; las correcciones o reversos crean un movimiento compensatorio.

### 2.3 Zonas horarias

- Las fechas de emisión, vencimiento, `fecha_valor` del BCV, exenciones y el cálculo de días de mora se evalúan en **`SCHOOL_TIMEZONE` (`America/Caracas`)**.
- Los `timestamps` (`created_at`, `updated_at`, `pagada_at`, `anulada_at`, `revocada_at`, `completado_at`) se almacenan en **`UTC`**.

---

## 3. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): tablas en español ASCII, `#[Table]` explícito, `restrictOnDelete()` en claves foráneas financieras y académicas. Modelos en `App\Models\Finanzas\` y enums en `App\Enums\Finanzas\`.

### 3.1 `configuracion_finanzas` (`Finanzas\ConfiguracionFinanzas`)

Registro singleton (`id = 1`, creado por seeder) con las reglas globales del módulo financiero.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | Registro único (`1`). |
| `moneda_defecto` | `string(3)` | Enum `Moneda`: `USD` \| `VES`. Default: `USD` (referencial; pagadera en `VES` a tasa BCV del día). |
| `dia_vencimiento_mensualidad` | `unsignedTinyInteger` | Día del mes sugerido para lotes de mensualidad (`1`–`28`). Default: `5`. |
| `generacion_mensual_activa` | `boolean` | Activa la emisión automática mensual vía `schedule`. Default: `false`. |
| `dia_generacion_mensual` | `unsignedTinyInteger` | Día del mes para disparar la generación automática (`1`–`28`). Default: `1`. |
| `meses_generacion` | `json`, nullable | Meses habilitados (`1`–`12`, ej. `[9,10,11,12,1,2,3,4,5,6,7]`); `null` = todos los meses. |
| `auto_cobrar_mensualidad` | `boolean` | En lotes automáticos, descuenta automáticamente del monedero disponible. Default: `true`. |
| `dias_gracia_mora` | `unsignedTinyInteger` | Días posteriores a `fecha_vencimiento` antes de considerar la deuda vencida. Default: `5` (editable a `0` si se desea bloquear el día siguiente al vencimiento). |
| `bloquear_boletas_por_mora` | `boolean` | Interruptor global de retención en `mis-estudiantes`. Default: `true`. |
| `umbral_deudas_vencidas_bloqueo` | `unsignedTinyInteger` | Default: `1` (bloquea a partir de 1 deuda vencida, de cualquier tipo: mensualidad, inscripción u otro). |
| `bloquear_alcance` | `string(20)` | Enum `AlcanceBloqueo`: `estudiante` \| `representante`. Default: `estudiante`. |
| `mensaje_bloqueo_boleta` | `string(500)`, nullable | Texto opcional mostrado al representante cuando una boleta está retenida. |
| `permitir_transferencia_monedero` | `boolean` | Habilita o deshabilita las transferencias en autoservicio desde `mis-finanzas`. Default: `false` (activable desde Configuración). |
| `actualizada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `timestamps` | | |

### 3.2 `tasas_cambio` (`Finanzas\TasaCambio`)

Historial diario de tasas de cambio oficiales (USD → VES) para conversión exacta y trazabilidad de cada abono.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `moneda_origen` | `string(3)` | Default: `USD`. |
| `tasa_x10000` | `unsignedBigInteger` | Tasa escalada × `10000` (`> 0`). |
| `fecha_valor` | `date` | Fecha efectiva de la tasa (en `America/Caracas`). |
| `origen` | `string(20)` | Enum `OrigenTasaCambio`: `bcv_auto` \| `manual`. |
| `registrada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | `null` cuando la registró el scheduler automático. |
| `observacion` | `string(255)`, nullable | |
| `timestamps` | | |

- **Índices:** `UNIQUE (moneda_origen, fecha_valor)`, `(moneda_origen, fecha_valor DESC)`.

### 3.3 `conceptos_cobro` (`Finanzas\ConceptoCobro`)

Catálogo de conceptos y tarifas reutilizables para emitir deudas individuales y lotes masivos.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `nombre` | `string(120)` | Ej. `Mensualidad Primaria`, `Inscripción Media Técnica`. |
| `tipo` | `string(20)` | Enum `TipoConcepto`: `mensualidad` \| `inscripcion` \| `otro`. |
| `moneda` | `string(3)` | Enum `Moneda`: `USD` \| `VES`. |
| `monto_centavos` | `unsignedBigInteger` | Tarifa base en centavos (`> 0`). |
| `aplica_becados` | `boolean` | Default: `false`. Si es `false`, los estudiantes con `becado = true` se omiten por defecto. |
| `nivel` | `string(30)`, nullable | Enum `NivelEducativo` opcional para sugerir conceptos según nivel. |
| `plan_estudio_id` | `foreignId` → `planes_estudio` (`nullOnDelete`), nullable | Opcional para tarifas específicas por mención/plan. |
| `activo` | `boolean` | Default: `true`. |
| `timestamps` | | |

### 3.4 `deuda_lotes` (`Finanzas\DeudaLote`)

Seguimiento de cada generación masiva de deudas ejecutada en la cola `default` (mismo patrón de sondeo que `Importacion` y `BoletaLote` hasta que lleguen notificaciones en Fase 7).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`) | |
| `concepto_id` | `foreignId` → `conceptos_cobro` (`nullOnDelete`), nullable | |
| `origen` | `string(20)` | Enum `OrigenLoteFinanza`: `manual` \| `automatico`. Default: `manual`. |
| `tipo` | `string(20)` | Enum `TipoConcepto`. |
| `descripcion` | `string(180)` | Ej. `Mensualidad · Octubre 2026`. |
| `mes_correspondiente` | `string(7)`, nullable | Formato `YYYY-MM` (obligatorio cuando `tipo = mensualidad`). |
| `moneda` | `string(3)` | Enum `Moneda`. |
| `monto_centavos` | `unsignedBigInteger` | Monto unitario aplicado al lote. |
| `fecha_emision` | `date` | |
| `fecha_vencimiento` | `date` | |
| `alcance` | `json` | `{tipo: "periodo"|"plan"|"grado"|"seccion", id?: int, omitir_becados: bool, auto_cobrar_monedero: bool}`. |
| `estado` | `string(20)` | Enum `EstadoLoteFinanza`: `pendiente` \| `procesando` \| `completado` \| `fallido`. |
| `total_objetivo` | `unsignedInteger` default `0` | Inscripciones activas dentro del alcance. |
| `creadas` | `unsignedInteger` default `0` | Deudas efectivamente creadas. |
| `omitidas` | `unsignedInteger` default `0` | Ya facturadas (idempotencia) o becados omitidos. |
| `fallidas` | `unsignedInteger` default `0` | Incidencias (ej. estudiante sin representante principal). |
| `detalle_incidencias` | `json`, nullable | Lista resumida de `{estudiante_id, estudiante, motivo}` para revisión administrativa. |
| `solicitado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | `null` cuando el lote lo dispara el scheduler automático. |
| `completado_at` | `timestamp`, nullable | |
| `error` | `text`, nullable | |
| `timestamps` | | |

### 3.5 `deudas` (`Finanzas\Deuda`)

Cargo económico asignado a un representante responsable de pago (vinculado habitualmente a un estudiante).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `lote_id` | `foreignId` → `deuda_lotes` (`nullOnDelete`), nullable | |
| `concepto_id` | `foreignId` → `conceptos_cobro` (`nullOnDelete`), nullable | |
| `periodo_escolar_id` | `foreignId` → `periodos_escolares` (`restrictOnDelete`), nullable | |
| `estudiante_id` | `foreignId` → `estudiantes` (`restrictOnDelete`), nullable | Opcional solo para cargos generales a cuenta del representante. |
| `representante_id` | `foreignId` → `users` (`restrictOnDelete`) | Responsable de pago (por defecto `$estudiante->representantePrincipal()`). |
| `tipo` | `string(20)` | Enum `TipoConcepto`. |
| `descripcion` | `string(180)` | |
| `mes_correspondiente` | `string(7)`, nullable | Formato `YYYY-MM`. |
| `moneda` | `string(3)` | Enum `Moneda`. |
| `monto_original_centavos` | `unsignedBigInteger` | |
| `descuento_centavos` | `unsignedBigInteger` default `0` | |
| `monto_centavos` | `unsignedBigInteger` | `monto_original_centavos - descuento_centavos`. |
| `pagado_centavos` | `unsignedBigInteger` default `0` | Suma vigente de abonos aplicados en la moneda de la deuda. |
| `estado` | `string(20)` | Enum `EstadoDeuda`: `pendiente` \| `parcial` \| `pagada` \| `exonerada` \| `anulada`. |
| `fecha_emision` | `date` | |
| `fecha_vencimiento` | `date` | |
| `pagada_at` | `timestamp`, nullable | |
| `motivo_ajuste` | `string(255)`, nullable | Obligatorio en exoneración o anulación (y en descuentos). |
| `creada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `anulada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `anulada_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Estado `vencida` derivado (no almacenado):** una deuda se considera vencida cuando `estado IN ('pendiente', 'parcial')` y `hoy(America/Caracas) > fecha_vencimiento + dias_gracia_mora`.
- **Índices:** `(representante_id, estado, fecha_vencimiento)`, `(estudiante_id, estado, fecha_vencimiento)`, `(periodo_escolar_id, tipo, mes_correspondiente)`.

### 3.6 `deuda_abonos` (`Finanzas\DeudaAbono`)

Registro auditable de cada pago o abono aplicado a una deuda. Conserva la moneda recibida y la tasa BCV exacta usada en la conversión.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `deuda_id` | `foreignId` → `deudas` (`restrictOnDelete`) | |
| `monedero_movimiento_id` | `foreignId` → `monedero_movimientos` (`restrictOnDelete`), nullable | Presente cuando `origen = monedero`. |
| `origen` | `string(20)` | Enum `OrigenAbono`: `monedero` \| `taquilla` \| `pago_verificado` *(reservado Fase 6)*. |
| `monto_deuda_centavos` | `unsignedBigInteger` | Monto descontado de la deuda en `deuda.moneda`. |
| `moneda_recibida` | `string(3)` | Enum `Moneda` (`USD` \| `VES`). |
| `monto_recibido_centavos` | `unsignedBigInteger` | Monto realmente recibido/debitado. |
| `tasa_bcv_x10000` | `unsignedBigInteger`, nullable | Obligatoria cuando `moneda_recibida !== deuda.moneda`. |
| `referencia` | `string(80)`, nullable | |
| `observacion` | `string(255)`, nullable | |
| `registrado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `anulado_at` | `timestamp`, nullable | Solo se marca cuando se anula la deuda padre. |
| `anulado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `created_at` | `timestamp` | Sin `updated_at`. |

### 3.7 `monederos` (`Finanzas\Monedero`)

Cuenta de saldo a favor por usuario/representante. Se crea de forma perezosa mediante `MonederoService::obtenerOCrear(User)` en su primera consulta o movimiento.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `user_id` | `foreignId` → `users` (`restrictOnDelete`), `unique` | |
| `moneda` | `string(3)` | Fijada en `USD` (crédito escolar referencial; cada recarga registra su monto real y tasa BCV del día). |
| `saldo_centavos` | `unsignedBigInteger` default `0` | Siempre `>= 0`. |
| `timestamps` | | |

### 3.8 `monedero_movimientos` (`Finanzas\MonederoMovimiento`)

Libro mayor **inmutable (*append-only*)** de cada variación de saldo del monedero.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `monedero_id` | `foreignId` → `monederos` (`restrictOnDelete`) | |
| `tipo` | `string(30)` | Enum `TipoMovimientoMonedero`: `credito_manual` \| `debito_manual` \| `pago_verificado` *(Fase 6)* \| `pago_deuda` \| `reverso_pago_deuda` \| `transferencia_entrada` \| `transferencia_salida`. |
| `direccion` | `string(10)` | Enum `DireccionMovimiento`: `credito` \| `debito`. |
| `monto_centavos` | `unsignedBigInteger` | Siempre `> 0`. |
| `saldo_anterior_centavos` | `unsignedBigInteger` | |
| `saldo_posterior_centavos` | `unsignedBigInteger` | |
| `moneda_recibida` | `string(3)`, nullable | Enum `Moneda` (`VES` \| `USD`) recibida efectivamente en créditos/recargas. |
| `monto_recibido_centavos` | `unsignedBigInteger`, nullable | Monto exacto recibido ese día en `moneda_recibida` (ej. `Bs. 6.518,58` al acreditar `$120.00`). |
| `tasa_bcv_x10000` | `unsignedBigInteger`, nullable | **Obligatoria** en créditos recibidos en `VES`; snapshot histórico del día de la recarga para eventuales devoluciones a la tasa original. |
| `deuda_id` | `foreignId` → `deudas` (`nullOnDelete`), nullable | |
| `transferencia_par_id` | `foreignId` → `monedero_movimientos` (`nullOnDelete`), nullable | Movimiento espejo de la contraparte. |
| `contraparte_user_id` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `referencia` | `string(80)`, nullable | |
| `descripcion` | `string(255)` | Obligatoria para trazabilidad. |
| `registrado_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `created_at` | `timestamp` | `UPDATED_AT = null`. |

- **Índices:** `(monedero_id, created_at)`, `(monedero_id, tipo)`, `deuda_id`.

### 3.9 `exenciones_morosidad` (`Finanzas\ExencionMorosidad`)

Convenios de pago o permisos temporales auditados que desbloquean la boleta y las calificaciones de un estudiante concreto aunque tenga deudas vencidas.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `estudiante_id` | `foreignId` → `estudiantes` (`restrictOnDelete`) | |
| `hasta_fecha` | `date`, nullable | `null` = exención indefinida hasta revocación manual. |
| `motivo` | `string(255)` | Ej. `Convenio de pago aprobado por dirección`. |
| `otorgada_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `revocada_por` | `foreignId` → `users` (`nullOnDelete`), nullable | |
| `revocada_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Índice:** `(estudiante_id, revocada_at, hasta_fecha)`.

---

## 4. Reglas de dominio y flujos clave

### 4.1 Tasa oficial del BCV

- **Comando programado (`finanzas:sincronizar-bcv`)** registrado en `routes/console.php`: se ejecuta de lunes a viernes a las `09:00` y `17:30` (`America/Caracas`) con `withoutOverlapping()`.
- **Estrategia de consulta:** proveedor primario (página oficial del BCV) con *fallback* JSON HTTPS configurable en `config/finanzas.php` (siempre validando TLS, nunca desactivando verificación de certificados).
- **Respaldo manual:** administración puede disparar la sincronización inmediata desde el panel o registrar/corregir manualmente la tasa para una `fecha_valor` con `observacion`. Si no existe tasa para el día actual, el sistema toma la tasa vigente más reciente (`ORDER BY fecha_valor DESC LIMIT 1`).

### 4.2 Lotes masivos y generación automática mensual (`GenerarLoteDeudas` en cola `default`)

1. **Generación automática mensual (`finanzas:generar-mensualidades`):**
   - Registrado en `routes/console.php`, se ejecuta diariamente a las `06:00` (`America/Caracas`) con `withoutOverlapping()`.
   - Verifica `generacion_mensual_activa === true`, la existencia de un periodo escolar `activo`, que el mes actual esté habilitado en `meses_generacion` y que el día del mes sea `>= dia_generacion_mensual`.
   - Gracias a la idempotencia por `(estudiante_id, periodo_escolar_id, mes_correspondiente)`, si el servidor estuvo caído el día 1 el proceso se recupera automáticamente al día siguiente sin duplicar deudas.
   - Encola un `DeudaLote` (`origen = automatico`, `solicitado_por = null`) por cada concepto activo de tipo `mensualidad`, respetando `aplica_becados` y `auto_cobrar_mensualidad`.
2. **Previsualización síncrona (`POST /finanzas/lotes/previsualizar`):** para lotes manuales (mensualidades puntuales, inscripción u otros cobros), sin escribir en BD, calcula y devuelve `total_objetivo`, `a_crear`, `ya_facturadas`, `becados_omitidos`, `sin_representante_principal` (con lista de estudiantes afectados) y el monto total estimado.
3. **Confirmación en cola:** al confirmar, se crea el `DeudaLote` (`origen = manual`, `pendiente`) y se despacha `GenerarLoteDeudas` en la cola `default` ([colas.md](../backend/colas.md)).
4. **Aislamiento por transacción:** el job procesa cada estudiante/representante en una transacción independiente; un fallo puntual queda registrado en `detalle_incidencias` (`fallidas++`) sin abortar el resto del lote.
5. **Idempotencia:**
   - Para `tipo = mensualidad`, omite al estudiante si ya existe una deuda no `anulada` con el mismo `(estudiante_id, periodo_escolar_id, mes_correspondiente)`.
   - Para `tipo = inscripcion`, omite al estudiante si ya existe una deuda no `anulada` con el mismo `(estudiante_id, periodo_escolar_id)`.
6. **Cobro automático opcional (`auto_cobrar_monedero`):** si el lote se lanza con esta opción activa y el representante principal tiene saldo positivo en su monedero (en USD o convertible a la tasa BCV vigente), se descuenta automáticamente hasta cubrir la deuda recién creada (total o parcial) dentro de la misma transacción.

> **Inscripción:** una deuda de tipo `inscripcion` es únicamente una obligación financiera. Pagada o pendiente, **no** inscribe automáticamente al estudiante en una sección; la formalización académica continúa haciéndose presencialmente en el módulo Académico.

### 4.3 Abonos, exoneraciones y anulaciones

- **Abono en `taquilla`:** acepta moneda `USD` o `VES`. Cuando difiere de `deuda.moneda`, exige tasa BCV vigente (o la provista si administración registra un ajuste histórico autorizado) y guarda `tasa_bcv_x10000` junto al monto recibido. No permite sobrepagar el saldo pendiente (`422`).
- **Abono desde `monedero`:** debita del monedero del representante responsable (o del usuario en sesión en `mis-finanzas`), genera el movimiento `pago_deuda` y vincula `deuda_abonos.monedero_movimiento_id`.
- **Transición de estado de la deuda:** `pagado_centavos === 0` → `pendiente`; `0 < pagado_centavos < monto_centavos` → `parcial`; `pagado_centavos === monto_centavos` → `pagada` (fija `pagada_at`).
- **Exoneración (`exonerada`):** exige `motivo`; solo permitida sobre deudas `pendiente` o `parcial`. Conserva los abonos previos y liquida el saldo restante.
- **Anulación (`anulada`):** exige `motivo`; si la deuda tenía abonos de origen `monedero`, **devuelve automáticamente el saldo** al monedero con movimiento `reverso_pago_deuda` en la misma transacción. Si tenía abonos de `taquilla`, el diálogo de UI advierte explícitamente que no se genera devolución automática en efectivo y marca `anulado_at` / `anulado_por` en esos abonos.

### 4.4 Monederos y transferencias entre cuentas

- **Crédito escolar en USD referencial con respaldo de tasa original:**
  - Permite que el representante adelante varias mensualidades (ej. abonar el equivalente a `$120` para cubrir 6 meses de `$20`) descontándose mes a mes sin pérdida por devaluación.
  - Cada crédito o recarga recibida en `VES` exige registrar `moneda_recibida = VES`, `monto_recibido_centavos` y la **`tasa_bcv_x10000` vigente de ese día**. Así, ante un retiro o reclamo de devolución del saldo no consumido, administración cuenta con la tasa exacta a la que ingresó cada recarga.
  - Al acreditar saldo manualmente (y en Fase 6 al verificar un pago), administración puede activar la opción de **auto-aplicar inmediatamente** el saldo a las deudas pendientes (de la más antigua a la más reciente).
- **Ajustes manuales** (`credito_manual` / `debito_manual`): requieren `descripcion` obligatoria y dejan entrada en `Bitacora` (`App\Services\Usuarios\Bitacora`). Un débito que deje saldo negativo responde **`422`**.
- **Transferencias entre cuentas:**
  - Bloquea ambos monederos con `lockForUpdate()` en orden ascendente de `monederos.id`.
  - Rechaza auto-transferencia y cuentas suspendidas o dadas de baja (`422`).
  - Inserta dos movimientos inmutables enlazados por `transferencia_par_id` (`transferencia_salida` y `transferencia_entrada`) con `contraparte_user_id`.
- **Autoservicio en `mis-finanzas`:**
  - **Desactivado por defecto** (`permitir_transferencia_monedero = false`); administración puede activarlo desde Configuración.
  - Cuando está habilitado, el representante busca al destinatario **exclusivamente por cédula o usuario exacto** (endpoint con `throttle`, nunca listado general de usuarios) y confirma el nombre devuelto antes de ejecutar la transferencia.

### 4.5 Morosidad y retención de boletas (integración Fase 4)

`MorosidadService::estadoBloqueo(Estudiante $estudiante): array` evalúa en orden:

1. Si `configuracion_finanzas.bloquear_boletas_por_mora === false` → no bloqueado.
2. Si existe una `ExencionMorosidad` activa (`revocada_at IS NULL` y `hasta_fecha IS NULL OR hasta_fecha >= hoy(America/Caracas)`) → no bloqueado (indica `exencion_activa`).
3. Cuenta las deudas vencidas (`estado IN (pendiente, parcial)` y `hoy > fecha_vencimiento + dias_gracia_mora`):
   - Si `bloquear_alcance = estudiante`: deudas vencidas de ese `estudiante_id`.
   - Si `bloquear_alcance = representante`: deudas vencidas de su representante principal (o de cualquier representante vinculado si no tiene principal).
4. Si `deudas_vencidas >= umbral_deudas_vencidas_bloqueo` → **bloqueado**.

Aplicación sobre el punto único preparado en la [Fase 4](fase-4-documentos.md#10-decisiones-aprobadas):

- **`GET /mis-estudiantes/{id}/boletas`:** incluye `bloqueo_morosidad` (`{bloqueada, motivo, deudas_vencidas_count, monto_vencido_centavos, monto_vencido_decimal, moneda}`); cuando está bloqueada, marca cada boleta con `bloqueada: true, descargable: false`.
- **`GET /mis-estudiantes/{id}/boletas/{boletaId}/descargar`:** responde **`403`** con `{status: 403, code: "BOLETA_BLOQUEADA_MOROSIDAD", msg, bloqueo_morosidad}`.
- **`GET /mis-estudiantes/{id}/notas`:** cuando está bloqueado, oculta `materias`, `materias_pendientes` y `final_primaria` (`[]` / `null`) y devuelve `bloqueo_morosidad` para que la UI muestre el aviso con enlace directo a `/gedure/mis-finanzas`.
- **Administración / docentes (`documentos.boleta.show`):** nunca se bloquea la consulta ni descarga interna; `BoletasTable` solo muestra el chip informativo *«Retenida por mora»*.

---

## 5. Permisos y autorización

11 permisos nuevos en `App\Enums\Permission` (catálogo total: 43 → **54 permisos**).

| Módulo | Permiso | Qué autoriza | Rol por defecto |
|---|---|---|---|
| `finanzas` | `finanzas.deuda.show` | Listar/ver deudas, resumen financiero, lotes y estado de morosidad. | `admin` |
| `finanzas` | `finanzas.deuda.create` | Crear deudas individuales y lanzar lotes masivos (previsualización y confirmación). | `admin` |
| `finanzas` | `finanzas.deuda.update` | Registrar abonos en taquilla o desde monedero, exonerar, anular deudas y gestionar exenciones de morosidad. | `admin` |
| `finanzas` | `finanzas.concepto.update` | Crear, editar y activar/desactivar conceptos de cobro y tarifas. | `admin` |
| `finanzas` | `finanzas.monedero.show` | Listar y consultar saldo e historial de movimientos de monederos. | `admin` |
| `finanzas` | `finanzas.monedero.update` | Realizar créditos y débitos manuales en monederos (con descripción obligatoria). | `admin` |
| `finanzas` | `finanzas.monedero.transferir` | Transferir saldo entre dos cuentas desde administración. | `admin` |
| `finanzas` | `finanzas.tasa.update` | Sincronizar manualmente o registrar/corregir la tasa oficial del BCV. | `admin` |
| `finanzas` | `finanzas.configuracion.update` | Consultar y editar `configuracion_finanzas` (incluyendo política de mora y retención). | `admin` |
| `mis-finanzas` | `mis-finanzas.cuenta.show` | Consultar saldo, deudas, movimientos propios y pagar deudas propias con monedero. | `admin`, `representante` |
| `mis-finanzas` | `mis-finanzas.monedero.transferir` | Buscar destinatario por cédula exacta y transferir saldo propio. | `admin`, `representante` |

- **`admin`** sigue recibiendo `P::cases()` (incluidos `mis-finanzas.*` para poder otorgar el rol `representante` con `GrantGuard`).
- **`AuthService::userPayload()`** añade `tiene_finanzas: bool` (`true` si la cuenta tiene estudiantes vinculados, deudas o movimientos de monedero) para mostrar el menú `mis-finanzas` siguiendo el mismo patrón de `tiene_estudiantes`.
- **Pertenencia en `mis-finanzas`:** cualquier intento de consultar o pagar una deuda que no pertenezca a `$request->user()` responde **`404`**.

---

## 6. Endpoints API

Todas las rutas bajo `/api/v1/...` con `auth.full` (`auth:sanctum` + `tfa.completed` + `account.active`) y sus permisos correspondientes.

### 6.1 Administración financiera (`/api/v1/finanzas/...`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /finanzas/configuracion` | `finanzas.configuracion.update` \| `finanzas.deuda.show` \| `finanzas.tasa.update` | Configuración financiera actual (`ConfiguracionFinanzas`). |
| `PUT /finanzas/configuracion` | `finanzas.configuracion.update` | Actualiza reglas de moneda, vencimiento, generación automática mensual, mora, bloqueo y transferencias. |
| `GET /finanzas/tasas` | `finanzas.tasa.update` \| `finanzas.deuda.show` \| `finanzas.monedero.show` | Tasa vigente actual + historial paginado de `tasas_cambio`. |
| `POST /finanzas/tasas` | `finanzas.tasa.update` | Registra o actualiza manualmente la tasa para una `fecha_valor`. |
| `POST /finanzas/tasas/sincronizar` | `finanzas.tasa.update` | Ejecuta sincronización inmediata contra el proveedor BCV. |
| `GET /finanzas/conceptos` | `finanzas.concepto.update` \| `finanzas.deuda.show` \| `finanzas.deuda.create` | Lista conceptos de cobro (filtros: `tipo`, `activo`, `nivel`). |
| `POST /finanzas/conceptos` | `finanzas.concepto.update` | Crea concepto de cobro. |
| `PUT /finanzas/conceptos/{id}` | `finanzas.concepto.update` | Edita concepto de cobro o alterna `activo`. |
| `GET /finanzas/resumen` | `finanzas.deuda.show` | KPIs: total por cobrar, total vencido, recaudado del mes, estudiantes bloqueados por mora y tasa BCV vigente. |
| `GET /finanzas/deudas` | `finanzas.deuda.show` | Listado paginado con filtros (`search`, `estado` —admite `abiertas` = `pendiente`+`parcial` con orden cronológico ascendente—, `vencidas`, `tipo`, `periodo_escolar_id`, `estudiante_id`, `representante_id`, `mes_correspondiente`, `lote_id`). |
| `GET /finanzas/deudas/por-estudiante` | `finanzas.deuda.show` | Listado paginado agrupado por `(estudiante_id, representante_id)` con saldos exactos y sublista cronológica (`deudas`). Acepta los mismos filtros que `GET /finanzas/deudas`. |
| `GET /finanzas/representantes?q=` | `finanzas.deuda.create` | Busca hasta 10 representantes por nombre o cédula para asignar una deuda individual; solo expone `id`, `name` y `username`. |
| `POST /finanzas/deudas` | `finanzas.deuda.create` | Crea deuda individual. |
| `GET /finanzas/deudas/{id}` | `finanzas.deuda.show` | Detalle de la deuda con sus `abonos` y saldo del monedero del representante. |
| `POST /finanzas/deudas/{id}/abonos` | `finanzas.deuda.update` | Registra abono (`origen`: `taquilla` \| `monedero`). |
| `POST /finanzas/deudas/{id}/exonerar` | `finanzas.deuda.update` | Exonera saldo pendiente con `motivo` obligatorio. |
| `POST /finanzas/deudas/{id}/anular` | `finanzas.deuda.update` | Anula deuda con `motivo` obligatorio (reversa abonos de `monedero`). |
| `POST /finanzas/lotes/previsualizar` | `finanzas.deuda.create` | Previsualización sin escrituras de un lote masivo. |
| `GET /finanzas/lotes` | `finanzas.deuda.show` | Historial paginado de `deuda_lotes` con avance de cobro (`deudas_pagadas_count`, `deudas_abiertas_count`, `deudas_exoneradas_count`). |
| `POST /finanzas/lotes` | `finanzas.deuda.create` | Crea `DeudaLote` y encola `GenerarLoteDeudas` en `default` (`202`). |
| `GET /finanzas/lotes/{id}` | `finanzas.deuda.show` | Progreso e incidencias del lote (sondeo cada 2 s mientras `pendiente`/`procesando`). |
| `GET /finanzas/morosidad` | `finanzas.deuda.show` | Listado paginado de estudiantes con deudas vencidas, estado de bloqueo y exención activa. |
| `POST /finanzas/exenciones` | `finanzas.deuda.update` | Otorga exención/convenio de pago a un estudiante (`hasta_fecha?`, `motivo`). |
| `DELETE /finanzas/exenciones/{id}` | `finanzas.deuda.update` | Revoca una exención activa (registra `revocada_por` y `revocada_at`). |
| `GET /finanzas/monederos` | `finanzas.monedero.show` | Listado paginado de cuentas/monederos (búsqueda por cédula, usuario o nombre). |
| `GET /finanzas/monederos/{userId}` | `finanzas.monedero.show` | Saldo actual + movimientos paginados del usuario. |
| `POST /finanzas/monederos/{userId}/ajuste` | `finanzas.monedero.update` | Crédito o débito manual (`direccion`, `monto`, `moneda_recibida`, `monto_recibido?`, `tasa_bcv?`, `auto_aplicar_deudas?`, `descripcion`, `referencia?`). |
| `POST /finanzas/monederos/transferir` | `finanzas.monedero.transferir` | Transferencia entre dos cuentas (`origen_user_id`, `destino_user_id`, `monto`, `descripcion`). |

### 6.2 Autoservicio del representante (`/api/v1/mis-finanzas/...`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /mis-finanzas/resumen` | `mis-finanzas.cuenta.show` | Saldo del monedero, total pendiente/vencido, tasa BCV vigente, estado de transferencias, `estudiantes` y `estudiantes_bloqueados`. |
| `GET /mis-finanzas/deudas` | `mis-finanzas.cuenta.show` | Deudas propias paginadas (filtros: `estado` —admite `abiertas` y `cerradas`—, `estudiante_id`, `vencidas`, `mes_correspondiente`). |
| `POST /mis-finanzas/deudas/{id}/pagar` | `mis-finanzas.cuenta.show` | Paga total o parcialmente una deuda propia desde el monedero (`404` si es ajena). |
| `GET /mis-finanzas/movimientos` | `mis-finanzas.cuenta.show` | Historial paginado de movimientos del monedero propio. |
| `GET /mis-finanzas/transferencias/destinatario` | `mis-finanzas.monedero.transferir` (`throttle`) | Busca cuenta destino por `identificador` **exacto** (cédula o username); devuelve `{id, name, username}` o `404`. |
| `POST /mis-finanzas/transferencias` | `mis-finanzas.monedero.transferir` | Transfiere saldo propio a la cuenta indicada (`destino_user_id`, `monto`, `descripcion?`). |

### 6.3 Ajustes sobre `/api/v1/mis-estudiantes/...`

- `GET /mis-estudiantes/{id}/boletas` y `GET /mis-estudiantes/{id}/notas`: incorporan `bloqueo_morosidad` y ocultan notas / marcan boletas no descargables cuando aplica el bloqueo.
- `GET /mis-estudiantes/{id}/boletas/{boletaId}/descargar`: responde `403` con `code: "BOLETA_BLOQUEADA_MOROSIDAD"` si la boleta está retenida.

---

## 7. Pantallas del frontend (`modules/finanzas/` + `modules/mis-finanzas/` + integraciones)

Todas las pantallas siguen estrictamente la [guía de diseño UI y responsive](../guias/diseno-ui.md): `SectionLabel` contextual, filtros directos sobre `background.default`, formularios/tarjetas sobre `background.surface`, tablas editoriales sin caja para listados de 4–6 columnas, `minmax(0, 1fr)` en grids, `<Tabs>` desplazables, diálogos con estado `{ open, item }` separado y `key` prefijada cuando hay hermanos, con soporte verificado desde **375 px**.

### 7.1 Registro en `apps/registry.js`

Para mantener el panel ligero y sin pantallas redundantes, `finanzas` se agrupa en **4 entradas** de menú. Orden: `usuarios` → `academico` → `notas` → `documentos` → **`finanzas`** → `mis-estudiantes` → **`mis-finanzas`**.

| Módulo | Entrada | Ruta | Permiso(s) |
|---|---|---|---|
| **`finanzas`** | Deudas y lotes | `/gedure/finanzas` (`index`) | `finanzas.deuda.show` \| `finanzas.deuda.create` |
| **`finanzas`** | Monederos | `/gedure/finanzas/monederos` | `finanzas.monedero.show` |
| **`finanzas`** | Morosidad | `/gedure/finanzas/morosidad` | `finanzas.deuda.show` |
| **`finanzas`** | Configuración y BCV | `/gedure/finanzas/configuracion` | `finanzas.tasa.update` \| `finanzas.configuracion.update` \| `finanzas.concepto.update` |
| **`mis-finanzas`** | Mis finanzas | `/gedure/mis-finanzas` (`index`) | `mis-finanzas.cuenta.show` (visible con `user.tiene_finanzas`) |

### 7.2 Pantallas principales

1. **`DeudasYLotesPage`** (`/gedure/finanzas`): KPIs compactos (Por cobrar, Vencido, Recaudado del mes, Tasa BCV vigente) y `<Tabs>` desplazables:
   - **Deudas:** barra de filtros sin caja (búsqueda, estado —`Abiertas` por defecto con orden cronológico ascendente—, solo vencidas, periodo, mes, tipo y chips removibles de `lote_id`/`estudiante_id`/`representante_id`), conmutador de vista **Lista** / **Por estudiante** (filas expandibles con desglose cronológico de meses y acceso directo a *Ver detalle*), acción **Nueva deuda**, tabla editorial (`DeudasTable`) y diálogo de detalle con acciones **Registrar abono**, **Exonerar** y **Anular**.
   - **Lotes de deuda:** asistente **Generar lote manual** (periodo preseleccionado en el activo, concepto, mes, alcance por periodo/plan/grado/sección, casillas *Omitir becados* y *Auto-cobrar desde monedero*) con **previsualización obligatoria**, banner de progreso con sondeo (`pollingInterval: 2000`) e historial editorial de lotes (origen *Automático* vs *Manual*, avance de cobro `pagadas`/`abiertas`, botón **Ver deudas** hacia `?lote_id=` y modal de incidencias).
2. **`MonederosPage`** (`/gedure/finanzas/monederos`): buscador de cuentas, tabla editorial de saldos y vista/panel de movimientos mostrando la moneda, monto recibido y tasa BCV original de cada recarga, con diálogos **Ajuste manual** (con casilla *Auto-aplicar a deudas pendientes*) y **Transferir saldo**.
3. **`MorosidadPage`** (`/gedure/finanzas/morosidad`): tabla editorial de estudiantes con deudas vencidas, conteo/monto vencido, estado (*Retenida* / *Exenta* / *Al día*) y acciones **Otorgar exención** / **Revocar exención**.
4. **`FinanzasConfigPage`** (`/gedure/finanzas/configuracion`): `<Tabs>` desplazables o secciones sobre `background.surface`:
   - **Tasa del BCV:** tasa vigente, botón *Sincronizar ahora*, formulario de tasa manual e historial paginado.
   - **Política y generación mensual:** moneda por defecto, generación automática mensual (interruptor, día `1`–`28`, meses aplicables, auto-cobro), día de vencimiento, días de gracia, interruptor/umbral/alcance de bloqueo, mensaje personalizado y autoservicio de transferencias (desactivado por defecto).
   - **Conceptos y tarifas:** CRUD en tabla editorial de conceptos de cobro (tipo, moneda, monto, nivel/plan, *aplica a becados*, activo).
5. **`MisFinanzasPage`** (`/gedure/mis-finanzas`): tarjetas de resumen (saldo del crédito escolar en USD, pendiente/vencido y equivalente referencial en Bs. a tasa BCV vigente), nota transparente indicando que cada recarga guarda la tasa BCV oficial del día y `<Tabs>` desplazables: **Deudas** (separando **Por pagar** —`pendiente`/`parcial` ordenadas de la más antigua a la más reciente, ej. Mayo → Junio → Julio, con filtro/agrupación por estudiante cuando hay varios hijos y etiquetas *Vencida* / *Por vencer*— del **Historial**, con diálogo *Pagar con monedero*) y **Monedero y movimientos** (con botón *Transferir saldo* visible **solo** cuando `permitir_transferencia_monedero === true`).

### 7.3 Integraciones en módulos existentes

- **`modules/mis-estudiantes/`:** aviso claro de retención por morosidad en las pestañas *Calificaciones* y *Boletas* (con enlace directo a `/gedure/mis-finanzas`) cuando `bloqueo_morosidad.bloqueada === true`.
- **`modules/documentos/boletas/BoletasTable.jsx`:** chip informativo *«Retenida por mora»* para el personal.
- **`modules/usuarios/`:** enlaces contextuales hacia deudas del estudiante y hacia monedero/deudas del representante (controlados por permiso `finanzas.*`).
- **`modules/usuarios/permisos/permissionLabels.js`:** etiquetas en español para recursos y acciones de `finanzas.*` y `mis-finanzas.*`.
- **`store/services/baseApi.js`:** añadir tags `"FinanzasConfig"`, `"TasaBcv"`, `"ConceptoCobro"`, `"Deuda"`, `"DeudaLote"`, `"Monedero"`, `"Morosidad"` y `"MisFinanzas"`.

---

## 8. Plan de PRs pequeños y revisables

Títulos con el formato `[type(scope)]: título` según `.github/release.yml` (ver [codigo-commits-prs.md](../guias/codigo-commits-prs.md)).

| PR | Tipo / scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-5-finanzas.md`). |
| **PR #1** | `[feat(finanzas)]` | `App\Support\Dinero` (+ tests unitarios), permisos `finanzas.*` y `mis-finanzas.*`, enums, migraciones, modelos, seeder `ConfiguracionFinanzas` y endpoints de **Configuración**, **Tasa BCV** (con comando `finanzas:sincronizar-bcv`) y **Conceptos** + tests Pest. |
| **PR #2** | `[feat(finanzas)]` | **Monederos** (crédito escolar en USD con snapshot de moneda/monto recibido y tasa BCV original, libro mayor inmutable, ajustes manuales con auto-aplicación opcional, transferencias bajo `lockForUpdate` ordenado por ID, `Bitacora`) + endpoints admin y tests Pest de concurrencia/invariantes. |
| **PR #3** | `[feat(finanzas)]` | **Deudas, abonos, exoneraciones, anulaciones, lotes en cola y generación automática mensual** (`GenerarLoteDeudas` en `default`, comando `finanzas:generar-mensualidades` en `routes/console.php`, previsualización, idempotencia, auto-cobro desde monedero y reverso al anular) + tests Pest. |
| **PR #4** | `[feat(finanzas)]` | **Morosidad y exenciones** (`MorosidadService`, bloqueo sobre `mis-estudiantes` boletas/notas, chip en `BoletaController`) + endpoints de **`mis-finanzas`** (`tiene_finanzas` en sesión) + tests Pest. |
| **PR #5** | `[feat(front-finanzas)]` | Registro de `modules/finanzas/` (4 entradas), etiquetas de permisos, tags en `baseApi` y pantalla **Configuración y BCV** (Tasa BCV, Política/Generación mensual y Conceptos y tarifas) (+ tests Vitest). |
| **PR #6** | `[feat(front-finanzas)]` | Pantalla **Deudas y lotes** (resumen, filtros, detalle, abonos, exoneración, anulación y pestaña de lotes con previsualización, sondeo e incidencias) (+ tests Vitest). |
| **PR #7** | `[feat(front-finanzas)]` | Pantallas **Monederos** (con snapshot de tasa BCV original por recarga) y **Morosidad** (+ chip *Retenida por mora* en `BoletasTable` y enlaces contextuales en `usuarios`) (+ tests Vitest). |
| **PR #8** | `[feat(front-mis-finanzas)]` | Módulo **`mis-finanzas`** (saldo en USD con equivalente referencial en Bs., deudas, pago con monedero, movimientos y transferencia por cédula exacta si está habilitada) + avisos de bloqueo por mora en `mis-estudiantes` (+ tests Vitest). |
| **PR #9** | `[docs]` | Actualización de `docs/backend/permisos.md`, `docs/backend/api.md`, `docs/backend/colas.md`, `docs/frontend/permisos.md`, `docs/fases/fase-5-finanzas.md`, `docs/roadmap.md` y `README.md` + verificación completa. |

---

## 9. Decisiones acordadas

1. **Moneda de las deudas y pagos:** deudas expresadas en **USD referencial** por defecto (admitiendo `VES`), pagaderas en bolívares (`VES`) a la **tasa BCV del día del pago**.
2. **Monedero como crédito escolar USD con respaldo de tasa original:** permite adelantar mensualidades sin pérdida por devaluación, y cada recarga en `VES` almacena de forma inmutable `moneda_recibida`, `monto_recibido_centavos` y `tasa_bcv_x10000` de ese día para trazabilidad y eventuales devoluciones a la tasa original.
3. **Automatización mensual y aclaración de inscripción:** comando programado idempotente (`finanzas:generar-mensualidades`, por defecto el día **1** de cada mes, activable desde Configuración) con cobro automático opcional desde monedero; lotes manuales para **inscripción** y otros conceptos. Pagar la inscripción no inscribe automáticamente en el módulo Académico.
4. **Política de mora y retención de boletas:** bloqueo a partir de **1 deuda vencida** (`umbral = 1`, de cualquier tipo: mensualidad, inscripción u otro), con `dias_gracia` configurable (default `5`, editable a `0`) y alcance por defecto *por estudiante*.
5. **Autoservicio de transferencias entre representantes:** **desactivado por defecto** (`permitir_transferencia_monedero = false`) y activable desde Configuración; cuando está activo, exige búsqueda por cédula o usuario exacto.
6. **Becados y simplificación del panel:** estudiantes con `estudiantes.becado = true` se omiten por defecto en mensualidades (`aplica_becados = false`, configurable por concepto), y la administración de `finanzas` se agrupa en **4 pantallas** (*Deudas y lotes*, *Monederos*, *Morosidad* y *Configuración y BCV*).
7. **Seguimiento de deudas, morosidad y portal `mis-finanzas`:** en administración (`DeudasYLotesPage`), cada lote expone su avance de cobro (`pagadas / total`) y enlace **Ver deudas** (`?lote_id=`), la pestaña *Deudas* arranca en **Abiertas** ordenadas cronológicamente (más antiguas primero) y ofrece la vista agrupada **Por estudiante**. Las deudas directas al representante (`estudiante_id = null`) solo retienen y listan hijos en `/gedure/finanzas/morosidad` cuando `bloquear_alcance = representante`. El portal `/gedure/mis-finanzas` separa *Por pagar* (orden antiguo → reciente, agrupación/filtro por hijo y etiqueta *Vencida* / *Por vencer*) del *Historial*, y su visibilidad en el menú usa `user.tiene_finanzas` expuesto desde `useSessionUser`.
