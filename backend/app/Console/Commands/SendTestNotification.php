<?php

namespace App\Console\Commands;

use App\Events\Academico\EstadoAcademicoActualizado;
use App\Events\Auth\PermissionsUpdated;
use App\Events\Auth\SessionRevoked;
use App\Events\Comunicacion\TrabajoActualizado;
use App\Events\Usuarios\UsuarioActivado;
use App\Models\User;
use App\Notifications\Comunicacion\ComunicadoPublicadoNotification;
use App\Notifications\Comunicacion\SoporteCreadoNotification;
use App\Notifications\Comunicacion\SoporteRespondidoNotification;
use App\Notifications\Documentos\BoletaPublicadaNotification;
use App\Notifications\Finanzas\DeudaCreadaNotification;
use App\Notifications\Finanzas\PagoRechazadoNotification;
use App\Notifications\Finanzas\PagoReportadoNotification;
use App\Notifications\Finanzas\PagoVerificadoNotification;
use App\Notifications\GedureNotification;
use App\Notifications\Preseleccion\SolicitudPreseleccionRecibidaNotification;
use App\Notifications\Sistema\TrabajoFinalizadoNotification;
use App\Notifications\Usuarios\CuentaActivadaNotification;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

/**
 * Envía una notificación persistente o despacha un evento WebSocket de prueba
 * para comprobar en el navegador la bandeja, el contador y el socket en vivo.
 * Sale por la cola `events`, así que requiere `worker` y `reverb` activos.
 *
 * Solo se ejecuta en `local` y `testing`: fuera de esos entornos exige `--force`
 * para evitar dejar registros de prueba o cerrar sesiones de usuarios reales.
 */
#[Signature('notifications:test {user? : Correo, usuario (cédula) o ID del destinatario} {--type=comunicado_publicado : Tipo de notificación o evento broadcast} {--list : Muestra los tipos disponibles y sale} {--force : Permite ejecutarlo fuera de local/testing}')]
#[Description('Envía una notificación o evento WebSocket de prueba (solo desarrollo)')]
class SendTestNotification extends Command
{
    /**
     * Notificaciones persistentes disponibles (`type` => fábrica).
     *
     * @return array<string, callable(User): GedureNotification>
     */
    public static function notificationTypes(): array
    {
        return [
            'comunicado_publicado' => fn (User $user) => new ComunicadoPublicadoNotification(1, 'Comunicado de prueba', 'importante'),
            'boleta_publicada' => fn (User $user) => new BoletaPublicadaNotification(1, 1, 'Ana Ejemplo', '2026-2027', 2),
            'pago_reportado' => fn (User $user) => new PagoReportadoNotification(1, 'María Ejemplo', '1.850,00', '987654'),
            'pago_verificado' => fn (User $user) => new PagoVerificadoNotification(1, '987654', '35.00'),
            'pago_rechazado' => fn (User $user) => new PagoRechazadoNotification(1, '987654', 'Referencia no coincide con el estado de cuenta.'),
            'deuda_creada' => fn (User $user) => new DeudaCreadaNotification(1, 'USD', '35.00', 'Mensualidad de prueba', 1),
            'trabajo_finalizado' => fn (User $user) => new TrabajoFinalizadoNotification('boleta_lote', 1, 'completado', 'Lote de prueba completado (25 boletas generadas).', '/gedure/documentos'),
            'soporte_creado' => fn (User $user) => new SoporteCreadoNotification(1, 'SOP-0001', 'panel', 'consulta', 'Consulta de prueba'),
            'soporte_respondido' => fn (User $user) => new SoporteRespondidoNotification(1, 'SOP-0001', 'Consulta de prueba', 'respondido'),
            'preseleccion_recibida' => fn (User $user) => new SolicitudPreseleccionRecibidaNotification(1, 'PRE-2026-0001', 'Lucía Ejemplo', '1.er Año · Telemática'),
            'cuenta_activada' => fn (User $user) => new CuentaActivadaNotification(1, 'María Ejemplo', '25123456'),
        ];
    }

    /**
     * Eventos WebSocket broadcast puros disponibles.
     *
     * @return array<string, array{requires_user: bool, channel: string, dispatch: callable(?User): void}>
     */
    public static function eventTypes(): array
    {
        return [
            'permissions_updated' => [
                'requires_user' => true,
                'channel' => 'presence-App.Models.User.{id}',
                'dispatch' => function (User $user): void {
                    PermissionsUpdated::dispatch($user);
                },
            ],
            'session_revoked' => [
                'requires_user' => true,
                'channel' => 'presence-App.Models.User.{id}',
                'dispatch' => function (User $user): void {
                    SessionRevoked::dispatch($user->id, [], true, 'closed');
                },
            ],
            'trabajo_actualizado' => [
                'requires_user' => true,
                'channel' => 'presence-App.Models.User.{id}',
                'dispatch' => function (User $user): void {
                    TrabajoActualizado::dispatch($user->id, 'boleta_lote', 1, 'completado', false, ['generadas' => 25, 'total' => 25]);
                },
            ],
            'academico_estado' => [
                'requires_user' => false,
                'channel' => 'presence-academico.estado',
                'dispatch' => function (?User $user = null): void {
                    EstadoAcademicoActualizado::dispatch(1, 1, 'lapso_abierto');
                },
            ],
            'usuario_activado' => [
                'requires_user' => false,
                'channel' => 'presence-usuarios.estado',
                'dispatch' => function (?User $user = null): void {
                    UsuarioActivado::dispatch(1);
                },
            ],
        ];
    }

    public function handle(): int
    {
        $notifications = self::notificationTypes();
        $events = self::eventTypes();

        if ($this->option('list')) {
            $rows = [];
            foreach (array_keys($notifications) as $name) {
                $rows[] = [$name, 'notificación', 'presence-App.Models.User.{id}'];
            }
            foreach ($events as $name => $meta) {
                $rows[] = [$name, 'evento', $meta['channel']];
            }

            $this->table(['Tipo', 'Clase', 'Canal'], $rows);

            return self::SUCCESS;
        }

        if (! app()->environment(['local', 'testing']) && ! $this->option('force')) {
            $this->error('Este comando solo se ejecuta en local o testing. Usa --force para forzarlo.');

            return self::FAILURE;
        }

        $type = (string) $this->option('type');

        if (! isset($notifications[$type]) && ! isset($events[$type])) {
            $available = implode(', ', [...array_keys($notifications), ...array_keys($events)]);
            $this->error("Tipo desconocido: {$type}. Disponibles: {$available}");

            return self::INVALID;
        }

        if (isset($events[$type]) && ! $events[$type]['requires_user']) {
            ($events[$type]['dispatch'])(null);
            $this->info("Evento {$type} encolado en {$events[$type]['channel']}");

            return self::SUCCESS;
        }

        $identifier = trim((string) $this->argument('user'));
        if ($identifier === '') {
            $this->error('Debes indicar el destinatario (correo, usuario/cédula o ID).');

            return self::INVALID;
        }

        $user = $this->resolveUser($identifier);
        if (! $user) {
            $this->error("No existe ningún usuario con el identificador {$identifier}");

            return self::FAILURE;
        }

        if (isset($notifications[$type])) {
            $user->notify($notifications[$type]($user));
            $this->info("Notificación {$type} encolada para {$user->username}");
        } else {
            ($events[$type]['dispatch'])($user);
            $this->info("Evento {$type} encolado para {$user->username}");
        }

        return self::SUCCESS;
    }

    private function resolveUser(string $identifier): ?User
    {
        $user = User::query()
            ->where('email', $identifier)
            ->orWhere('username', $identifier)
            ->first();

        if (! $user && ctype_digit($identifier)) {
            return User::query()->find((int) $identifier);
        }

        return $user;
    }
}
