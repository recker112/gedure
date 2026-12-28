# Fase 6 · Pagos (documento de diseño)

> **Estado: implementada.** Ver [roadmap.md](../roadmap.md#fase-6--pagos-hecha).

## 1. Objetivo y alcance

Extender los módulos `finanzas` y `mis-finanzas` de la [Fase 5](fase-5-finanzas.md) con el ciclo completo de **reporte de pagos por representantes**, **carga y conciliación automática de estados de cuenta bancarios** (con soporte para **Banco de Venezuela `0102`** en **PDF digital** directo de BDVenlínea y `.xlsx`/`.xls`/`.csv`, **Banco Bicentenario `0175`** en `.xlsx`, `.csv` y `.xls` en tabla HTML, además de plantilla genérica `.csv`/`.xlsx`), **revisión manual de excepciones** y **acreditación trazable al monedero con auto-cobro FIFO opcional**.

| Dentro de la fase 6 | Fuera (fase en la que llega) |
|---|---|
| **Cuentas bancarias receptoras configurables** (datos de transferencia y Pago Móvil visibles al representante, más perfil y ajustes opcionales del parser de estado de cuenta). | Notificaciones en tiempo real / correos al aprobar o rechazar pagos y reemplazo del sondeo de 2 s por eventos Reverb — **Fase 7 (Comunicación)** y **Fase 9 (Web Push)**. |
| **Reporte de pagos en `mis-finanzas`** con comprobante opcional (JPG/PNG/WebP/PDF, máx. 5 MB), catálogo Sudeban de bancos origen y casilla de **auto-cobro** (`auto_aplicar_deudas`). | Descarga automática con credenciales bancarias (*scraping*) o API bancaria directa (B2P / C2P / webhooks) — descartado por seguridad y fragilidad ante cambios del portal bancario. |
| **Carga de estados de cuenta** con previsualización síncrona obligatoria, importación idempotente de movimientos y **conciliación automática en cola `default`**. | Facturación fiscal SENIAT / imprenta digital. |
| **Revisión manual administrativa** (aprobar con vínculo opcional a movimiento sugerido, rechazar con motivo obligatorio, re-conciliar movimientos disponibles e ignorar/restaurar movimientos no escolares). | |
| **Acreditación al monedero** (`TipoMovimientoMonedero::PagoVerificado`) usando la tasa BCV de `fecha_pago` con snapshot inmutable de Bs. y tasa original, más aplicación FIFO opcional a deudas abiertas. | |
| **Integración completa dentro de `finanzas` y `mis-finanzas`** (sin crear un módulo raíz adicional en el menú). | |

---

## 2. Convenciones técnicas e invariantes

### 2.1 Aritmética monetaria (`App\Support\Dinero`, nunca `float`)

Igual que en la [Fase 5](fase-5-finanzas.md#21-enteros-exactos-appsupportdinero-nunca-float), la extensión `bcmath` no está instalada en PHP; toda operación monetaria usa exclusivamente enteros de 64 bits mediante **`App\Support\Dinero`**:

- Montos en bolívares y USD en centavos (`unsignedBigInteger`): `monto_ves_centavos`, `monto_usd_acreditado_centavos`.
- Tasas BCV escaladas por `10000` (`tasa_bcv_x10000`, `unsignedBigInteger`).
- Conversión VES → USD con redondeo mitad hacia arriba mediante `Dinero::vesAUsd()`.

### 2.2 Tasa BCV aplicable

- La conversión al acreditar un pago verificado usa la **tasa BCV vigente en `fecha_pago`** (`fecha_valor <= fecha_pago`, orden descendente por `fecha_valor`, `LIMIT 1`), cubriendo fines de semana y días feriados.
- Si **no** existe ninguna tasa registrada con `fecha_valor <= fecha_pago`, el pago **no se auto-acredita**: queda en estado `en_revision` con `motivo_revision` explícito para que administración cargue la tasa correspondiente o verifique manualmente.

### 2.3 Normalización de referencias (`App\Support\ReferenciaBancaria`)

- Elimina espacios, guiones, puntos y otros separadores no alfanuméricos, convirtiendo a mayúsculas.
- Si el resultado es puramente numérico, elimina los ceros a la izquierda (`ltrim($ref, '0')`, conservando `'0'` si todos eran ceros).
- Se almacenan siempre ambos valores: `referencia` (tal como se reportó o leyó del banco) y `referencia_normalizada` (indexada para emparejamiento).

### 2.4 Idempotencia y concurrencia

- **`movimientos_bancarios.hash_deduplicacion` (`UNIQUE`):** SHA-256 de `(cuenta_bancaria_id, fecha_movimiento, referencia_normalizada, monto_ves_centavos, secuencia_en_archivo)`. Incluir `secuencia_en_archivo` (índice de ocurrencia de esa tupla dentro del mismo archivo) permite registrar dos pagos reales idénticos ocurridos el mismo día en un mismo estado de cuenta sin perder ninguno, mientras volver a subir el mismo archivo omite los duplicados existentes.
- **`pagos_reportados.movimiento_bancario_id` (`UNIQUE`, nullable):** garantiza a nivel de base de datos que un movimiento bancario solo puede conciliarse con **un único** pago reportado.
- Toda verificación, acreditación, rechazo o re-conciliación corre dentro de `DB::transaction()` adquiriendo **`lockForUpdate()`** sobre `pagos_reportados`, `movimientos_bancarios` y `monederos`.

### 2.5 Almacenamiento privado

- **Comprobantes de pago:** disco privado `local`, ruta `finanzas/comprobantes/{yyyy}/{mm}/{uuid}.{ext}`. Se valida el MIME real del archivo (`image/jpeg`, `image/png`, `image/webp` o `application/pdf`, máx. `5 MB`). Nunca se exponen por URL pública; se entregan mediante controlador autorizado (`Content-Disposition: inline` con `X-Content-Type-Options: nosniff`).
- **Estados de cuenta:** disco privado `local`, ruta `finanzas/estados-cuenta/{yyyy}/{mm}/{uuid}.{ext}` (`.pdf` digital para BDV, `.xlsx`, `.xls` en tabla HTML, `.csv` o `.txt`, máx. `10 MB`).

### 2.6 Zonas horarias

- Las fechas bancarias (`fecha_movimiento`) y de pago (`fecha_pago`) se evalúan en **`SCHOOL_TIMEZONE` (`America/Caracas`)**.
- Los `timestamps` (`created_at`, `updated_at`, `verificado_at`, `completado_at`) se almacenan en **`UTC`**.

---

## 3. Modelo de datos

Convenciones ([convenciones.md](../backend/convenciones.md)): tablas en español ASCII, `#[Table]` explícito, `restrictOnDelete()` en claves foráneas críticas. Modelos en `App\Models\Finanzas\` y enums en `App\Enums\Finanzas\`.

### 3.1 Extensión de `configuracion_finanzas`

Se añaden 3 columnas al registro singleton existente (`Finanzas\ConfiguracionFinanzas`):

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `auto_aplicar_pagos_verificados` | `boolean`, default `false` | Valor predeterminado del auto-cobro FIFO al verificarse un pago. Editable por el representante al reportar y por administración al aprobar manualmente. |
| `conciliacion_ventana_dias` | `unsignedTinyInteger`, default `1` | Tolerancia `±N` días (`0`–`5`) entre `fecha_pago` y `fecha_movimiento`. |
| `conciliacion_digitos_referencia` | `unsignedTinyInteger`, default `6` | `0` = coincidencia exacta; `4`–`12` = comparación por los últimos `N` dígitos cuando el banco trunca referencias de Pago Móvil. |

### 3.2 `cuentas_bancarias` (`Finanzas\CuentaBancaria`)

Cuentas receptoras del plantel visibles al representante y asociadas a un perfil de parser de estado de cuenta.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `banco_codigo` | `string(4)` | Código Sudeban (ej. `0102` Banco de Venezuela, `0175` Banco Bicentenario). Catálogo estático en `config/bancos_ve.php` para bancos origen. |
| `banco_nombre` | `string(120)` | Ej. `Banco de Venezuela`. |
| `titular` | `string(150)` | Nombre o razón social titular de la cuenta. |
| `rif_titular` | `string(20)` | Ej. `J-12345678-9`. |
| `numero_cuenta` | `string(24)`, nullable | Requerido cuando `acepta_transferencia = true`. |
| `tipo_cuenta` | `string(20)`, nullable | `corriente` \| `ahorro`. |
| `acepta_transferencia` | `boolean`, default `true` | |
| `acepta_pago_movil` | `boolean`, default `false` | |
| `pago_movil_telefono` | `string(20)`, nullable | Requerido cuando `acepta_pago_movil = true`. |
| `pago_movil_documento` | `string(20)`, nullable | RIF o cédula vinculada al Pago Móvil. |
| `parser_formato` | `string(30)` | Enum `FormatoEstadoCuenta`: `bdv` \| `bicentenario` \| `generico_csv` \| `generico_xlsx`. El perfil `bdv` admite `.pdf` digital directo de BDVenlínea y `.xlsx`/`.xls`/`.csv`; `bicentenario` admite `.xlsx`, `.csv` y `.xls` (tabla HTML). |
| `parser_config` | `json`, nullable | Override opcional de delimitador, fila de encabezado, mapeo de columnas, códigos de crédito o formato de fecha (útil si el banco cambia el archivo). |
| `activa` | `boolean`, default `true` | Solo las cuentas activas se ofrecen al representante. |
| `instrucciones` | `string(500)`, nullable | Nota opcional mostrada al representante al reportar un pago. |
| `timestamps` | | |

### 3.3 `conciliaciones_bancarias` (`Finanzas\ConciliacionBancaria`)

Registro de cada carga y ejecución de conciliación procesada en la cola `default` (mismo patrón de sondeo de 2 s que `DeudaLote` hasta la llegada de Reverb en Fase 7).

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `cuenta_bancaria_id` | `foreignId` → `cuentas_bancarias` (`restrictOnDelete`) | |
| `formato` | `string(30)` | Enum `FormatoEstadoCuenta` usado en esta importación. |
| `archivo_nombre` | `string(255)` | Nombre original saneado. |
| `archivo_ruta` | `string(255)` | Ruta privada en disco `local`. |
| `archivo_hash` | `string(64)` | SHA-256 del archivo completo (para advertir si ya se cargó antes). |
| `estado` | `string(20)` | Enum `EstadoConciliacion`: `pendiente` \| `procesando` \| `completado` \| `fallido`. |
| `total_filas` | `unsignedInteger`, default `0` | Filas de datos detectadas (excluye encabezados y metadatos). |
| `movimientos_nuevos` | `unsignedInteger`, default `0` | Créditos insertados en `movimientos_bancarios`. |
| `movimientos_duplicados` | `unsignedInteger`, default `0` | Créditos omitidos por `hash_deduplicacion`. |
| `pagos_conciliados` | `unsignedInteger`, default `0` | Pagos verificados y acreditados automáticamente. |
| `pagos_ambiguos` | `unsignedInteger`, default `0` | Pagos pasados a `en_revision` por empate o falta de tasa BCV. |
| `filas_invalidas` | `unsignedInteger`, default `0` | Filas con formato de fecha/monto no interpretable. |
| `detalle_incidencias` | `json`, nullable | Lista resumida de `{fila, motivo}` y referencias ambiguas. |
| `subido_por` | `foreignId` → `users` (`restrictOnDelete`) | |
| `completado_at` | `timestamp`, nullable | |
| `error` | `text`, nullable | |
| `timestamps` | | |

### 3.4 `movimientos_bancarios` (`Finanzas\MovimientoBancario`)

Créditos bancarios extraídos de los estados de cuenta cargados. Los débitos/comisiones del banco se descartan al parsear.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `cuenta_bancaria_id` | `foreignId` → `cuentas_bancarias` (`restrictOnDelete`) | |
| `conciliacion_id` | `foreignId` → `conciliaciones_bancarias` (`restrictOnDelete`) | |
| `fecha_movimiento` | `date` | |
| `referencia` | `string(80)` | Referencia tal como aparece en el archivo. |
| `referencia_normalizada` | `string(80)` | Normalizada por `ReferenciaBancaria`. |
| `referencia_secundaria` | `string(80)`, nullable | Referencia del banco emisor extraída de `Concepto` en créditos interbancarios/inmediatos (ej. `Cr.Inm. 0108 283745859`). |
| `referencia_secundaria_normalizada` | `string(80)`, nullable | Versión normalizada de `referencia_secundaria` para emparejamiento dual. |
| `banco_origen_codigo` | `string(4)`, nullable | Código Sudeban del banco origen extraído de `Concepto` (ej. `0108`, `0102`, `0105`) o heredado de la cuenta en transferencias del mismo banco. |
| `monto_ves_centavos` | `unsignedBigInteger` | Siempre `> 0` (solo créditos). |
| `descripcion` | `string(255)`, nullable | Concepto / glosa del banco. |
| `hash_deduplicacion` | `string(64)`, `unique` | SHA-256 con secuencia en archivo. |
| `estado` | `string(20)` | Enum `EstadoMovimientoBancario`: `disponible` \| `conciliado` \| `ignorado`. |
| `motivo_ignorado` | `string(255)`, nullable | Obligatorio al marcar como `ignorado` (ej. depósito no escolar). |
| `timestamps` | | |

- **Índices:** `(cuenta_bancaria_id, estado, fecha_movimiento)`, `(cuenta_bancaria_id, monto_ves_centavos, fecha_movimiento)`, `referencia_normalizada`, `referencia_secundaria_normalizada`.

### 3.5 `pagos_reportados` (`Finanzas\PagoReportado`)

Pagos informados por los representantes desde `mis-finanzas`.

| Columna | Tipo / restricción | Notas |
|---|---|---|
| `id` | `id` | |
| `representante_id` | `foreignId` → `users` (`restrictOnDelete`) | |
| `cuenta_bancaria_id` | `foreignId` → `cuentas_bancarias` (`restrictOnDelete`) | |
| `metodo` | `string(20)` | Enum `MetodoPago`: `pago_movil` \| `transferencia`. |
| `banco_origen_codigo` | `string(4)`, nullable | Del catálogo `config/bancos_ve.php`. |
| `banco_origen_nombre` | `string(120)`, nullable | Snapshot del nombre del banco origen. |
| `referencia` | `string(80)` | |
| `referencia_normalizada` | `string(80)` | |
| `monto_ves_centavos` | `unsignedBigInteger` | Siempre `> 0` (en bolívares). |
| `fecha_pago` | `date` | En `America/Caracas`. |
| `telefono_origen` | `string(20)`, nullable | Útil en Pago Móvil. |
| `cedula_titular_origen` | `string(20)`, nullable | Cédula o RIF del pagador. |
| `observacion_representante` | `string(255)`, nullable | |
| `auto_aplicar_deudas` | `boolean` | Si `true`, al verificarse aplica FIFO a deudas abiertas; si `false`, deja el saldo en el monedero. |
| `comprobante_ruta` | `string(255)`, nullable | Ruta privada en disco `local`. |
| `comprobante_nombre` | `string(255)`, nullable | Nombre original saneado. |
| `comprobante_mime` | `string(60)`, nullable | MIME real verificado. |
| `estado` | `string(20)` | Enum `EstadoPagoReportado`: `pendiente` \| `en_revision` \| `verificado` \| `rechazado` \| `cancelado`. |
| `tipo_verificacion` | `string(20)`, nullable | Enum `TipoVerificacionPago`: `automatica` \| `manual`. |
| `movimiento_bancario_id` | `foreignId` → `movimientos_bancarios` (`restrictOnDelete`), `unique`, nullable | Presente cuando se vinculó a un movimiento bancario. |
| `monedero_movimiento_id` | `foreignId` → `monedero_movimientos` (`restrictOnDelete`), nullable | Movimiento `pago_verificado` creado al acreditar. |
| `tasa_bcv_x10000` | `unsignedBigInteger`, nullable | Snapshot de la tasa BCV aplicada al acreditar. |
| `monto_usd_acreditado_centavos` | `unsignedBigInteger`, nullable | Equivalente acreditado al monedero. |
| `motivo_revision` | `string(255)`, nullable | Ej. coincidencia ambigua o falta de tasa BCV para `fecha_pago`. |
| `motivo_rechazo` | `string(255)`, nullable | Obligatorio al rechazar; visible al representante. |
| `verificado_por` | `foreignId` → `users` (`nullOnDelete`), nullable | `null` cuando la verificación fue automática. |
| `verificado_at` | `timestamp`, nullable | |
| `timestamps` | | |

- **Índices:** `(representante_id, estado, fecha_pago)`, `(estado, cuenta_bancaria_id, fecha_pago)`, `(cuenta_bancaria_id, monto_ves_centavos, fecha_pago)`, `referencia_normalizada`.

---

## 4. Reglas de dominio y flujos clave

### 4.1 Reporte de pago del representante

1. El representante elige una `cuenta_bancaria` activa (viendo los datos de transferencia y/o Pago Móvil y sus `instrucciones`), método (`pago_movil` \| `transferencia`), **banco origen obligatorio** (`config/bancos_ve.php`), **referencia** (mínimo **6 caracteres**: referencia completa o al menos los últimos 6 dígitos), monto en Bs., `fecha_pago`, datos opcionales del pagador, observación y **comprobante opcional**.
2. El formulario incluye el interruptor **`auto_aplicar_deudas`**, prellenado desde `configuracion_finanzas.auto_aplicar_pagos_verificados`. La ayuda explica claramente que al dejarlo desactivado el saldo verificado quedará disponible en el monedero para que el representante pague una deuda específica.
3. **Prevención de duplicados (`422`):** se rechaza si ya existe un pago no `rechazado`/`cancelado` en la misma cuenta bancaria con la misma `(referencia_normalizada, monto_ves_centavos, fecha_pago)`.
4. **Auto-conciliación al reportar:** tras guardar el pago como `pendiente`, se consulta si ya existe un movimiento bancario `disponible` en esa cuenta que cumpla las reglas de emparejamiento de §4.3. Si hay exactamente uno y existe tasa BCV para `fecha_pago`, se verifica y acredita de inmediato (`tipo_verificacion = automatica`). Si hay empate o falta tasa, pasa a `en_revision` con `motivo_revision`.
5. **Cancelación:** el representante solo puede cancelar un pago propio mientras su estado sea `pendiente` o `en_revision`.

### 4.2 Parsers de estado de cuenta y previsualización

Se define la interfaz `App\Services\Finanzas\Parsers\EstadoCuentaParser` con tres implementaciones:

- **`BdvParser` (Banco de Venezuela — `0102`):** adaptado al estado de cuenta real exportado por **BDVenlínea**:
  - Soporta **`.pdf` digital** (vía `smalot/pdfparser`, reconstruyendo líneas por coordenadas `(x, y)` para respetar columnas y continuaciones de descripción en la misma página) y también **`.xlsx`**, **`.xls`** y **`.csv`/`.txt`**.
  - Reconoce las columnas `Referencia | Descripción | Fecha | Mov | Débito | Crédito | Saldo`, omite encabezados repetidos por página, pies legales (`Banco de Venezuela ... RIF ...`), `Pagina: ...`, `SALDO INICIAL` (`SI`) y débitos (`ND`).
  - Filtra créditos (`NC` por defecto, configurable en `parser_config.codigos_credito`) con monto `> 0`.
  - Extrae **`banco_origen_codigo`** desde `Descripción`: `PAGO RECIBIDO OTROS BANCOS <01XX>` → `<01XX>`, o mención `BDV` sin `OTROS BANCOS` → código de la propia cuenta (`0102`). Las cédulas del ordenante (`V12345678`) no se tratan como referencia secundaria.
- **`BicentenarioParser`:** adaptado a la estructura real exportada por **Banco Bicentenario**:
  - Soporta **`.xlsx`**, **`.csv`** (vía `openspout/openspout`) y **`.xls` en formato tabla HTML** (exportado directo del portal bancario, leído con `DOMDocument` nativo de PHP sin dependencias extra).
  - Reconoce las filas previas de metadatos (título del banco, rango de fechas) y detecta dinámicamente la fila de encabezado `Nro. | Fecha | Referencia | Código | Concepto | Débito | Crédito | Saldo` (con alias tolerantes si el banco renombra alguna columna).
  - Detección automática de codificación (`UTF-8` o `ISO-8859-1` / `Windows-1252`) y delimitador (`;` o `,`) en archivos `.csv`.
  - Filtra únicamente **créditos (`Crédito > 0`)**; cuando existe la columna `Código`, admite por defecto notas de crédito (`NC`, configurable vía `parser_config`). Descarta débitos, ceros y saldos informativos.
  - Extrae **`banco_origen_codigo`** y **`referencia_secundaria`** desde `Concepto` cuando coincide con patrones interbancarios/inmediatos (ej. `Cr.Inm. <cod_banco_4d> <ref>`) y asigna el código de la propia cuenta en `TRANSFERENCIA A TERCEROS`. Si el formato de `Concepto` varía, cae de forma segura a `null` sin abortar la fila, conservando `Referencia` y `Concepto`.
  - Fechas aceptadas: `DD-MM-YYYY`, `DD/MM/YYYY` y `YYYY-MM-DD`. Montos aceptados: formato venezolano (`1.234,56`) y estándar (`1234.56`).
  - Admite `parser_config` en la cuenta bancaria para fijar manualmente delimitador, índice de encabezado, nombres/índices de columna, códigos de crédito válidos o formato de fecha sin modificar código.
- **`GenericoSpreadsheetParser`:** lee `.csv` y `.xlsx` (mediante `openspout/openspout`, ya instalado) usando columnas estándar: `fecha`, `referencia`, `monto`, `descripcion`. Se ofrece descarga directa de **plantilla genérica** (`.xlsx` / `.csv`) desde el panel.

**Previsualización síncrona obligatoria:** antes de encolar una conciliación, `POST /finanzas/conciliaciones/previsualizar` parsea el archivo sin escribir en BD ni en disco definitivo (o validando sobre el temporal) y devuelve: `formato_usado`, `columnas_detectadas`, `total_filas`, `creditos_validos`, `nuevos_estimados`, `duplicados_estimados`, `filas_invalidas`, `archivo_ya_cargado`, muestra de hasta **10 movimientos** y hasta **20 incidencias**. Así administración confirma que las columnas y montos se interpretaron correctamente antes de ejecutar la conciliación.

### 4.3 Motor de conciliación automática (`ProcesarConciliacionBancaria` en cola `default`)

1. Al confirmar la carga, se guarda el archivo en `finanzas/estados-cuenta/...`, se crea `ConciliacionBancaria` (`pendiente`) y se despacha `ProcesarConciliacionBancaria` en la cola `default` ([colas.md](../backend/colas.md)).
2. El job inserta los créditos nuevos en `movimientos_bancarios` respetando `hash_deduplicacion` (contabilizando `movimientos_nuevos`, `movimientos_duplicados` y `filas_invalidas`).
3. Por cada pago `pendiente` o `en_revision` (por falta previa de movimiento) de esa cuenta bancaria, evalúa los movimientos `disponible` que cumplan **todas** estas condiciones:
   - `mov.monto_ves_centavos === pago.monto_ves_centavos` (exacto en centavos).
   - `|mov.fecha_movimiento - pago.fecha_pago| <= configuracion_finanzas.conciliacion_ventana_dias`.
   - **Banco origen (cuando está presente en ambos):** si tanto `pago.banco_origen_codigo` como `mov.banco_origen_codigo` están informados, deben coincidir (reduce drásticamente empates en montos repetidos como mensualidades).
   - **Referencia dual:** busca coincidencia de `pago.referencia_normalizada` contra **`mov.referencia_normalizada` O `mov.referencia_secundaria_normalizada`**, priorizando coincidencia **exacta** y, si no hay ninguna y `conciliacion_digitos_referencia > 0`, comparando los **últimos `N` dígitos** (mínimo `4` dígitos efectivos en ambos lados para evitar falsos positivos).
4. **Resolución 1:1 y manejo de ambigüedades:**
   - **1 único candidato** y existe tasa BCV `fecha_valor <= fecha_pago` → ejecuta `PagoAcreditacionService::acreditar()` dentro de su propia transacción (`tipo_verificacion = automatica`, `pagos_conciliados++`).
   - **2 o más candidatos** → **no** auto-acredita; marca el pago `en_revision` con `motivo_revision` explicando cuántos movimientos coinciden (`pagos_ambiguos++`).
   - **1 candidato pero sin tasa BCV `<= fecha_pago`** → marca el pago `en_revision` con `motivo_revision` indicando que falta tasa BCV para esa fecha (`pagos_ambiguos++`).
5. **Aislamiento por pago:** cada emparejamiento corre en una transacción independiente; un fallo puntual no aborta los demás movimientos ni pagos del lote.
6. **Re-conciliar:** acción administrativa (`POST /finanzas/conciliaciones/reconciliar`) que vuelve a ejecutar el paso 3–4 sobre pagos `pendiente`/`en_revision` contra los movimientos `disponible` ya cargados (útil después de cargar una tasa BCV faltante o ignorar un movimiento duplicado).

### 4.4 Acreditación al monedero y auto-cobro opcional (`PagoAcreditacionService`)

Al verificarse un pago (de forma automática o manual):

1. Bloquea el `PagoReportado` (y el `MovimientoBancario` si aplica) con `lockForUpdate()`.
2. Obtiene la tasa BCV (`tasa_bcv_x10000`) de `fecha_pago` (o la indicada por administración en verificación manual).
3. Calcula `monto_usd_acreditado_centavos = Dinero::vesAUsd($pago->monto_ves_centavos, $tasaX10000)`.
4. Llama a **`MonederoService::acreditarPagoVerificado()`**, que reutiliza el enum **`TipoMovimientoMonedero::PagoVerificado`** reservado en Fase 5 y guarda en el libro mayor inmutable:
   - `moneda_recibida = Moneda::Ves`
   - `monto_recibido_centavos = $pago->monto_ves_centavos`
   - `tasa_bcv_x10000 = $tasaX10000`
   - `referencia = $pago->referencia`
5. Marca el pago como `verificado` guardando `movimiento_bancario_id`, `monedero_movimiento_id`, `tasa_bcv_x10000`, `monto_usd_acreditado_centavos`, `tipo_verificacion`, `verificado_por` y `verificado_at`, y el movimiento bancario (si aplica) como `conciliado`.
6. Si `$autoAplicarDeudas === true`, ejecuta **`MonederoService::autoAplicarDeudasBloqueado()`** dentro de la misma transacción: los abonos resultantes quedan registrados con `OrigenAbono::Monedero` y `monedero_movimiento_id`, conservando compatibilidad completa con los reversos automáticos al anular una deuda en Fase 5.
7. Registra el evento correspondiente en `Bitacora` (`TipoActividad::PagoVerificado` o `TipoActividad::PagoRechazado`).

### 4.5 Revisión manual administrativa

- **Aprobar (`POST /finanzas/pagos/{id}/aprobar`):** solo sobre pagos `pendiente` o `en_revision`. Permite:
  - Vincular un `movimiento_bancario_id` `disponible` (la ficha del pago muestra candidatos sugeridos ordenados por coincidencia de monto, fecha y referencia), o aprobar sin movimiento bancario con `observacion` obligatoria (ej. verificación directa en banca en línea).
  - Confirmar o sobrescribir `auto_aplicar_deudas` y, si falta o requiere ajuste, la `tasa_bcv`.
- **Rechazar (`POST /finanzas/pagos/{id}/rechazar`):** solo sobre pagos `pendiente` o `en_revision`, con `motivo_rechazo` obligatorio visible al representante.
- **Ignorar / restaurar movimiento bancario:** permite marcar un crédito `disponible` como `ignorado` (con `motivo_ignorado` obligatorio, p. ej. depósito no escolar) para que no ensucie futuras conciliaciones, o restaurarlo a `disponible`.

---

## 5. Permisos y autorización

4 permisos nuevos en `App\Enums\Permission` (catálogo total: 54 → **58 permisos**).

| Módulo | Permiso | Qué autoriza | Rol por defecto |
|---|---|---|---|
| `finanzas` | `finanzas.pago.show` | Listar y ver pagos reportados, comprobantes, conciliaciones y movimientos bancarios. | `admin` |
| `finanzas` | `finanzas.pago.verificar` | Aprobar o rechazar pagos manualmente, ejecutar re-conciliación e ignorar/restaurar movimientos bancarios. | `admin` |
| `finanzas` | `finanzas.conciliacion.create` | Descargar plantilla genérica, previsualizar y cargar estados de cuenta bancarios. | `admin` |
| `mis-finanzas` | `mis-finanzas.pago.create` | Reportar pagos con comprobante y cancelar pagos propios pendientes o en revisión. | `admin`, `representante` |

- **`cuentas_bancarias`:** escritura protegida por `finanzas.configuracion.update` (existente); lectura compartida con `finanzas.pago.show` o `finanzas.conciliacion.create` (y cuentas activas en `mis-finanzas` con `mis-finanzas.cuenta.show`).
- **Consulta en `mis-finanzas`:** listar pagos propios, ver comprobante propio y consultar cuentas activas/bancos usa `mis-finanzas.cuenta.show`.
- **`AuthService::userPayload()`:** actualizar `tiene_finanzas` para incluir también la existencia de registros en `pagos_reportados` del usuario.
- **Pertenencia estricta:** consultar el comprobante o cancelar un pago que no pertenezca a `$request->user()` responde **`404`**.

---

## 6. Endpoints API

Todas las rutas bajo `/api/v1/...` con `auth.full` (`auth:sanctum` + `tfa.completed` + `account.active`).

### 6.1 Administración financiera (`/api/v1/finanzas/...`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /finanzas/cuentas-bancarias` | `finanzas.configuracion.update` \| `finanzas.pago.show` \| `finanzas.conciliacion.create` | Lista cuentas bancarias receptoras (filtro opcional `activa`). |
| `POST /finanzas/cuentas-bancarias` | `finanzas.configuracion.update` | Crea una cuenta bancaria receptora. |
| `PUT /finanzas/cuentas-bancarias/{id}` | `finanzas.configuracion.update` | Edita datos bancarios, `parser_formato`, `parser_config` o estado `activa`. |
| `GET /finanzas/pagos` | `finanzas.pago.show` | Listado paginado (filtros: `search`, `estado`, `cuenta_bancaria_id`, `metodo`, `representante_id`, `fecha_desde`, `fecha_hasta`). |
| `GET /finanzas/pagos/{id}` | `finanzas.pago.show` | Detalle del pago, datos de verificación y movimientos bancarios candidatos sugeridos. |
| `GET /finanzas/pagos/{id}/comprobante` | `finanzas.pago.show` | Entrega privada del comprobante (`inline`, `nosniff`). |
| `POST /finanzas/pagos/{id}/aprobar` | `finanzas.pago.verificar` | Aprueba manualmente (`movimiento_bancario_id?`, `auto_aplicar_deudas?`, `tasa_bcv?`, `observacion?`). |
| `POST /finanzas/pagos/{id}/rechazar` | `finanzas.pago.verificar` | Rechaza con `motivo_rechazo` obligatorio. |
| `GET /finanzas/conciliaciones/plantilla` | `finanzas.conciliacion.create` | Descarga plantilla genérica (`formato=xlsx\|csv`). |
| `POST /finanzas/conciliaciones/previsualizar` | `finanzas.conciliacion.create` | Previsualización síncrona del estado de cuenta sin escribir en BD. |
| `GET /finanzas/conciliaciones` | `finanzas.pago.show` \| `finanzas.conciliacion.create` | Historial paginado de conciliaciones. |
| `POST /finanzas/conciliaciones` | `finanzas.conciliacion.create` | Almacena el archivo y encola `ProcesarConciliacionBancaria` en `default` (`202`). |
| `GET /finanzas/conciliaciones/{id}` | `finanzas.pago.show` \| `finanzas.conciliacion.create` | Progreso e incidencias (sondeo cada 2 s mientras `pendiente`/`procesando`). |
| `POST /finanzas/conciliaciones/reconciliar` | `finanzas.pago.verificar` | Re-ejecuta emparejamiento contra movimientos `disponible` (`cuenta_bancaria_id?`). |
| `GET /finanzas/movimientos-bancarios` | `finanzas.pago.show` | Listado paginado (filtros: `cuenta_bancaria_id`, `conciliacion_id`, `estado`, `search`, `fecha_desde`, `fecha_hasta`). |
| `POST /finanzas/movimientos-bancarios/{id}/ignorar` | `finanzas.pago.verificar` | Marca un movimiento `disponible` como `ignorado` (`motivo_ignorado` obligatorio). |
| `POST /finanzas/movimientos-bancarios/{id}/restaurar` | `finanzas.pago.verificar` | Restaura un movimiento `ignorado` a `disponible`. |

### 6.2 Autoservicio del representante (`/api/v1/mis-finanzas/...`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `GET /mis-finanzas/cuentas-bancarias` | `mis-finanzas.cuenta.show` | Cuentas bancarias receptoras activas + catálogo `bancos_ve` + default `auto_aplicar_pagos_verificados`. |
| `GET /mis-finanzas/pagos` | `mis-finanzas.cuenta.show` | Pagos reportados propios paginados (filtros: `estado`, `fecha_desde`, `fecha_hasta`). |
| `POST /mis-finanzas/pagos` | `mis-finanzas.pago.create` | Reporta un pago (`multipart/form-data`, comprobante opcional). |
| `GET /mis-finanzas/pagos/{id}/comprobante` | `mis-finanzas.cuenta.show` | Descarga/visualización privada del comprobante propio (`404` si es ajeno). |
| `POST /mis-finanzas/pagos/{id}/cancelar` | `mis-finanzas.pago.create` | Cancela un pago propio en `pendiente` o `en_revision` (`404` si es ajeno). |

---

## 7. Pantallas del frontend (integrado en `modules/finanzas/` y `modules/mis-finanzas/`)

Todas las pantallas siguen la [guía de diseño UI y responsive](../guias/diseno-ui.md) y [codigo-commits-prs.md](../guias/codigo-commits-prs.md): tablas editoriales sin caja para listados de 4–6 columnas, tarjetas/formularios en `background.surface`, **`DateInput` / `DateHook` de MUI X** (nunca `type="date"` nativo), `minmax(0, 1fr)` en grids, `<Tabs>` desplazables, diálogos con estado `{ open, item, openKey }` y soporte verificado desde **375 px**.

### 7.1 Registro en `modules/finanzas/config.js`

`finanzas` pasa de 4 a **5 entradas** (no se crea un módulo nuevo):

| Entrada | Ruta | Permiso(s) |
|---|---|---|
| Deudas y lotes | `/gedure/finanzas` (`index`) | `finanzas.deuda.show` \| `finanzas.deuda.create` \| `finanzas.deuda.update` |
| **Pagos y conciliación** | `/gedure/finanzas/pagos` | `finanzas.pago.show` \| `finanzas.pago.verificar` \| `finanzas.conciliacion.create` |
| Monederos | `/gedure/finanzas/monederos` | `finanzas.monedero.show` |
| Morosidad | `/gedure/finanzas/morosidad` | `finanzas.deuda.show` |
| Configuración y BCV | `/gedure/finanzas/configuracion` | `finanzas.tasa.update` \| `finanzas.configuracion.update` \| `finanzas.concepto.update` |

### 7.2 Pantallas y cambios

1. **`PagosYConciliacionPage`** (`/gedure/finanzas/pagos`) con 3 `<Tabs>` desplazables y **`PaginationBar`** en todos sus listados:
   - **Pagos reportados:** filtros sin caja (`search`, `estado`, `cuenta_bancaria_id`, `metodo`, rango con `DateInput`), tabla editorial con badges de estado (`Pendiente`, `En revisión`, `Verificado`, `Rechazado`, `Cancelado`) y `PagoDetalleDialog` (`ResponsivePanel`, visor de comprobante privado, tasa BCV aplicada o sugerida, movimientos candidatos, botones **Aprobar** con casilla de auto-cobro y **Rechazar** con motivo).
   - **Conciliación bancaria:** botón **Cargar estado de cuenta** (`ConciliacionDialog` sobre `ResponsivePanel` con paso obligatorio de previsualización de filas/columnas + descarga de plantilla genérica), botón **Re-conciliar**, banner de progreso con sondeo (`pollingInterval: 2000`) e historial editorial de conciliaciones con modal de incidencias.
   - **Movimientos bancarios:** filtros por cuenta/estado/fecha/búsqueda, tabla editorial y acciones **Ignorar** (con motivo) / **Restaurar**.
2. **`FinanzasConfigPage`** (`/gedure/finanzas/configuracion`):
   - Nueva pestaña **Cuentas bancarias:** CRUD en tabla editorial (`CuentaBancariaDialog` sobre `ResponsivePanel` con datos de transferencia, Pago Móvil, perfil de parser predeterminado `bdv` y `parser_config` avanzado opcional).
   - En la pestaña **Política y generación mensual:** bloque *Conciliación de pagos* con `auto_aplicar_pagos_verificados`, `conciliacion_ventana_dias` y `conciliacion_digitos_referencia`.
3. **`MisFinanzasPage`** (`/gedure/mis-finanzas`):
   - Nueva pestaña **Pagos:** tarjetas compactas con las cuentas bancarias activas (botón de copiar cuenta/teléfono/RIF), botón **Reportar pago** (`ReportarPagoPanel` sobre `ResponsivePanel` con `DateInput`, banco origen obligatorio, referencia mín. 6 caracteres, comprobante opcional e interruptor *Aplicar automáticamente a mis deudas abiertas*) e historial de pagos reportados paginado con `PaginationBar`, estado, tasa BCV aplicada, motivo de rechazo, visor de comprobante y acción **Cancelar**.
4. **Integraciones:**
   - `store/services/baseApi.js`: añadir tags `"CuentaBancaria"`, `"PagoReportado"`, `"ConciliacionBancaria"`, `"MovimientoBancario"` y `"MisPagos"`.
   - `modules/usuarios/permisos/permissionLabels.js`: etiquetas en español para `finanzas.pago.*`, `finanzas.conciliacion.*` y `mis-finanzas.pago.*`.

---

## 8. Plan de PRs pequeños y revisables

Títulos con el formato `[type(scope)]: título` según `.github/release.yml` (ver [codigo-commits-prs.md](../guias/codigo-commits-prs.md)).

| PR | Tipo / scope | Contenido |
|---|---|---|
| **PR #0** | `[docs]` | Este documento de diseño (`docs/fases/fase-6-pagos.md`). |
| **PR #1** | `[feat(pagos)]` | Permisos (54 → 58), enums, migraciones, modelos, `config/bancos_ve.php`, extensión de `ConfiguracionFinanzas`, `App\Support\ReferenciaBancaria`, `MonederoService::acreditarPagoVerificado()`, `TipoActividad` (`pago_verificado` / `pago_rechazado`) y CRUD de **cuentas bancarias** + tests Pest. |
| **PR #2** | `[feat(pagos)]` | **Parsers de estado de cuenta** (`EstadoCuentaParser`, `BicentenarioParser`, `GenericoSpreadsheetParser`), descarga de plantilla genérica, previsualización síncrona y job **`ProcesarConciliacionBancaria`** en cola `default` + tests Pest con fixtures de Banco Bicentenario (`.xlsx`, `.csv` y `.xls`-HTML, UTF-8/ISO-8859-1, `;`/`,`, metadatos previos, `Cr.Inm. 0108 ...`, `TRANSFERENCIA A TERCEROS`, débitos/créditos y duplicados). |
| **PR #3** | `[feat(pagos)]` | **`PagoAcreditacionService`**, motor de emparejamiento 1:1, **administración de pagos** (listar, detalle con sugerencias, comprobante privado, aprobar, rechazar, re-conciliar) y **movimientos bancarios** (ignorar/restaurar) + tests Pest (concurrencia, ambigüedad, falta de tasa BCV, auto-cobro vs saldo libre). |
| **PR #4** | `[feat(pagos)]` | **Endpoints `mis-finanzas`** de pagos (cuentas activas + `bancos_ve`, listar, reportar con comprobante privado y auto-conciliación inmediata, ver comprobante propio, cancelar) + actualización de `tiene_finanzas` + tests Pest de pertenencia (`404`) y duplicados. |
| **PR #5** | `[feat(front-finanzas)]` | Tags en `baseApi`, etiquetas en `permissionLabels`, pestaña **Cuentas bancarias** y campos de conciliación en **`FinanzasConfigPage`**, y entrada **Pagos y conciliación** (`PagosYConciliacionPage`: *Pagos reportados*, *Conciliación bancaria* con previsualización y sondeo 2 s, y *Movimientos bancarios*) + tests Vitest. |
| **PR #6** | `[feat(front-mis-finanzas)]` | Pestaña **Pagos** en **`MisFinanzasPage`** (datos bancarios con copiar, `ReportarPagoDialog` con comprobante opcional e interruptor de auto-cobro, historial, visor de comprobante y cancelación) + tests Vitest. |
| **PR #7** | `[docs]` | Actualización de `docs/backend/permisos.md`, `docs/backend/api.md`, `docs/backend/colas.md`, `docs/frontend/permisos.md`, `docs/fases/fase-6-pagos.md`, `docs/roadmap.md`, `docs/README.md` y `README.md` + verificación completa. |

---

## 9. Decisiones acordadas

1. **Banco y formato de estado de cuenta:** la escuela opera actualmente con **Banco de Venezuela (BDV `0102`)**. El perfil predeterminado es **`bdv` (`BdvParser`)**, que lee **`.pdf` digital** directo de BDVenlínea (vía `smalot/pdfparser`, reconstruyendo líneas por coordenadas `(x, y)`) y hojas de cálculo (`.xlsx`, `.xls`, `.csv`), extrayendo `banco_origen_codigo` (`OTROS BANCOS <01XX>` o `0102` para menciones `BDV`) sin confundir cédulas con referencias secundarias. Se conservan `BicentenarioParser` (`.xlsx`, `.csv`, `.xls`-HTML) y `GenericoSpreadsheetParser` (`.csv`/`.xlsx` con plantilla descargable) como perfiles opcionales, y ajustes vía `cuentas_bancarias.parser_config`. Se descarta el *scraping* con credenciales bancarias por seguridad y fragilidad.
2. **Emparejamiento y revisión de excepciones:** `banco_origen_codigo` es obligatorio en el reporte del representante (catálogo Sudeban) y `referencia` exige mínimo **6 caracteres** (completa o últimos 6 dígitos). La conciliación automática evalúa monto exacto en centavos de `VES`, ventana configurable de `±N` días (default `1`), banco origen (cuando ambos registros lo informan) y referencia normalizada dual (`referencia` o `referencia_secundaria`, exacta prioritaria o últimos `6` dígitos configurables). Los empates o faltas de tasa BCV nunca se auto-acreditan y pasan a `en_revision`.
3. **Acreditación al monedero con auto-cobro configurable:** todo pago verificado se acredita al monedero (`TipoMovimientoMonedero::PagoVerificado`) usando la tasa BCV de `fecha_pago` con snapshot inmutable de `VES` y tasa original. El **auto-cobro FIFO** es configurable globalmente (`auto_aplicar_pagos_verificados`, default `false`) y por pago (`auto_aplicar_deudas` al reportar y al aprobar manualmente), permitiendo dejar el saldo libre para pagar una deuda específica.
4. **Comprobante opcional y privado:** el capture/PDF del pago es opcional (JPG/PNG/WebP/PDF, máx. 5 MB), se almacena en disco privado y solo se sirve mediante endpoint autorizado.
5. **Integración dentro de `finanzas` y `mis-finanzas`:** los pagos y la conciliación permanecen dentro de los módulos existentes (5.ª entrada del menú **Finanzas** y nueva pestaña **Pagos** en **Mis finanzas**), sin fragmentar la navegación.
