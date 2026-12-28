# Colas

Conexión `database` (tabla `jobs`). El `worker` atiende las colas con **prioridad estricta**: mientras `high` tenga trabajos, el resto espera.

## Colas actuales (`App\Enums\QueueName`)

| Cola | Qué va | Ejemplos |
|---|---|---|
| `high` | Lo que la persona espera con la pantalla abierta | `TfaCodeMail`, `SecurityCodeMail`, `ActivacionCuentaMail` (alta y reenvío; se encola con `afterCommit()`) |
| `events` | Notificaciones, broadcasts y listeners | `PermissionsUpdated`, `SessionRevoked`, `TerminateUserConnections`, `TrabajoActualizado`, `EstadoAcademicoActualizado`, `EnviarComunicado`, notificaciones `GedureNotification` |
| `default` | Lo que no indique otra cola | jobs pesados (`ValidarImportacion`, `AplicarImportacion`, lotes de boletas, Resumen Final, `GenerarLoteDeudas`, `ProcesarConciliacionBancaria`) |
| `emails` | Correos que nadie espera en el momento | `PasswordChangedMail`, `CorreoCambiadoMail` (aviso al correo anterior, `afterCommit()`), `ActivacionCuentaImportadaMail`, `ComunicadoMail`, `SoporteRespuestaMail` |

El orden de los casos del enum **es** la prioridad. `QueueName::workerList()` debe coincidir con `--queue` en `docker/prod/entrypoint.sh` y `docker/dev/entrypoint.sh` (lo vigila `tests/Feature/QueueRoutingTest.php`). Una cola nueva se añade en los tres sitios.

Si en el futuro hiciera falta una cola `commands` (entre `high` y `events`) para jobs lanzados por comandos de consola, se añade solo cuando aparezca un caso real.

## Cómo se fija la cola

En la **clase**, con el atributo, nunca con `->onQueue()` en la llamada:

```php
use App\Enums\QueueName;
use Illuminate\Queue\Attributes\Queue;

#[Queue(QueueName::High)]
class TfaCodeMail extends Mailable implements ShouldQueue { /* ... */ }
```

- La cola va en la clase, así que un mismo correo no cambia de cola según quién lo pida. `ActivacionCuentaMail` es `high`; las activaciones de la importación (PR #11 de la fase 1) deben ir en `emails`: una variante o subclase con `#[Queue(QueueName::Emails)]` (p. ej. `ActivacionCuentaImportadaMail extends ActivacionCuentaMail`), nunca `->onQueue()`.
- Correos: `Mail::to(...)->queue(new X)`, nunca `send()` (sin worker no sale ninguno).
- Notificaciones: `viaQueues()` (un trabajo por canal) y, para `broadcast`, `BroadcastMessage::onQueue(QueueName::Events->value)` (el evento interno de la notificación iría a `default`).
- Eventos `ShouldBroadcast` y listeners `ShouldQueue`: atributo en la clase y `afterCommit` cuando dependen de una transacción.

## Trabajos pesados previstos

| Fase | Trabajo | Cola propuesta | Nota |
|---|---|---|---|
| 1 | Importación masiva CSV/Excel de usuarios — **implementado** (`ValidarImportacion`, `AplicarImportacion`) | `default` | Job por archivo, informe de filas fallidas; idempotente por cédula. |
| 4 | Generación de boletas PDF por sección — **implementado** | `default` | Un job por sección/periodo, resultado en disco; aviso por notificación al terminar. |
| 4 | Resumen final / documentos oficiales (Word) — **implementado** | `default` | Igual. |
| 5 | Lotes de deuda (mensualidades / inscripción) — **implementado** (`GenerarLoteDeudas`) | `default` | Una transacción por estudiante/representante, idempotencia y registro de incidencias en `detalle_incidencias`. |
| 6 | Conciliación de estado de cuenta — **implementado** (`ProcesarConciliacionBancaria`) | `default` | Lee PDF de BDV o `.xlsx`/`.xls`/`.csv`, deduplica por `hash_deduplicacion`, empareja 1:1 y acredita pagos con snapshot BCV. |
| 7 | Envío de comunicados a una audiencia — **implementado** (`EnviarComunicado`) | `events` | `chunkById(200)`, `insertOrIgnore` en `comunicado_lecturas`, audiencia calculada al ejecutar, `ComunicadoMail` opcional en `emails`. |

Si un trabajo largo empieza a retrasar `default`, se valora una cola `reports` por debajo de `default`.

## Tareas programadas

`routes/console.php`, contenedor `schedule` (con `withoutOverlapping()`):
- Diarios de mantenimiento: `auth:prune-idle-tokens` y `model:prune` de `SecurityCode` y `Activacion` (activaciones usadas o caducadas, tras 30 días: `usuarios.activacion.conservar_dias`).
- `finanzas:sincronizar-bcv`: lunes a viernes a las `09:00` y `17:30` (`America/Caracas`), sincroniza la tasa oficial del BCV (con respaldo en `rates.dolarvzla.com/bcv/current.json`).
- `finanzas:generar-mensualidades`: diario a las `06:00` (`America/Caracas`), idempotente; encola `GenerarLoteDeudas` si `generacion_mensual_activa` está encendido, el mes aplica y el día `>= dia_generacion_mensual`.
