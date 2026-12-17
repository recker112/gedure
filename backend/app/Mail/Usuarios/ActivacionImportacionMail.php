<?php

namespace App\Mail\Usuarios;

use App\Enums\QueueName;
use Illuminate\Queue\Attributes\Queue;

/**
 * Variante de `ActivacionCuentaMail` para cuentas creadas desde la importación
 * masiva (docs/fases/fase-1-usuarios.md §6 y §8): mismo contenido y enlace,
 * pero en la cola `emails` en lugar de `high` para no bloquear envíos
 * interactivos (2FA, alta manual).
 */
#[Queue(QueueName::Emails)]
class ActivacionImportacionMail extends ActivacionCuentaMail {}
