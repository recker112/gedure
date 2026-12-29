<?php

namespace App\Services\Cuenta;

use App\Enums\Auth\SecurityCodeResult;
use App\Enums\Usuarios\TipoActividad;
use App\Mail\Account\VerificarCambioCorreoMail;
use App\Mail\Usuarios\CorreoCambiadoMail;
use App\Models\Auth\PersonalAccessToken;
use App\Models\Auth\SecurityCode;
use App\Models\User;
use App\Services\Auth\PasswordChange;
use App\Services\Auth\SecurityCodeService;
use App\Services\Auth\SessionRevocation;
use App\Services\Usuarios\Bitacora;
use App\Support\EmailMask;
use App\Support\IpMask;
use App\Support\NotificationPreferences;
use App\Support\UserAgentParser;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class CuentaService
{
    public function __construct(
        private readonly PasswordChange $passwordChange,
        private readonly Bitacora $bitacora,
        private readonly SecurityCodeService $securityCodes,
    ) {}

    /** @param  array<string, mixed>  $datos */
    public function actualizarPerfil(User $user, array $datos): User
    {
        return DB::transaction(function () use ($user, $datos) {
            $permitidos = [
                'name' => trim((string) $datos['name']),
                'telefono' => $datos['telefono'] ?? null,
                'direccion' => $datos['direccion'] ?? null,
                'sexo' => $datos['sexo'] ?? null,
            ];

            $user->fill($permitidos);
            $cambiados = array_keys($user->getDirty());

            if ($cambiados !== []) {
                $user->save();
                $this->bitacora->registrar($user, TipoActividad::DatosActualizados, $user, [
                    'campos' => $cambiados,
                ]);
            }

            return $user->fresh('roles');
        });
    }

    public function cambiarPassword(User $user, string $password, int $currentTokenId): void
    {
        DB::transaction(function () use ($user, $password, $currentTokenId) {
            $locked = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            $this->passwordChange->changed($locked, $password, $currentTokenId);
            $this->bitacora->registrar($locked, TipoActividad::ContrasenaCambiada, $locked);
        });
    }

    public function solicitarCambioCorreo(User $user, string $nuevoCorreo): SecurityCode
    {
        $codigo = $this->securityCodes->createCode(
            $user,
            SecurityCode::TYPE_EMAIL_CHANGE,
            targetEmail: $nuevoCorreo,
        );

        $expireAt = $codigo->expire_at->diffForHumans(['options' => CarbonInterface::CEIL]);

        Mail::to($nuevoCorreo)->queue(new VerificarCambioCorreoMail(
            name: $user->name,
            code: (string) $codigo->code,
            expireAt: $expireAt,
        ));

        return $codigo;
    }

    /**
     * Verifica el código de cambio de correo fuera de la transacción (para no
     * revertir el contador de intentos si falla) y, si es válido, aplica el
     * cambio, revoca las demás sesiones, registra bitácora y avisa al correo
     * anterior.
     *
     * @return array{result: SecurityCodeResult, user: ?User}
     */
    public function confirmarCambioCorreo(User $user, string $otp, int $currentTokenId): array
    {
        $verificacion = $this->securityCodes->verifyEmailChangeCode($user, $otp);

        if ($verificacion['result'] !== SecurityCodeResult::Valid || $verificacion['email'] === null) {
            return ['result' => $verificacion['result'], 'user' => null];
        }

        $nuevoCorreo = $verificacion['email'];

        $updated = DB::transaction(function () use ($user, $nuevoCorreo, $currentTokenId) {
            $locked = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            $ocupado = User::withTrashed()
                ->where('email', $nuevoCorreo)
                ->whereKeyNot($locked->getKey())
                ->exists();

            if ($ocupado) {
                throw ValidationException::withMessages([
                    'email' => [__('validation.unique', ['attribute' => 'correo electrónico'])],
                ]);
            }

            $anterior = (string) $locked->email;
            $locked->forceFill([
                'email' => $nuevoCorreo,
                'email_verified_at' => now(),
            ])->save();

            $tokensQuery = $locked->tokens()->whereKeyNot($currentTokenId);
            $tokenIds = $tokensQuery->pluck('id')->all();
            $tokensQuery->delete();

            SessionRevocation::revoked($locked, $tokenIds, false, 'email_changed');

            $this->bitacora->registrar($locked, TipoActividad::CorreoCambiado, $locked, [
                'anterior' => EmailMask::mask($anterior),
                'nuevo' => $locked->email,
                'tokens' => count($tokenIds),
            ]);

            Mail::to($anterior)->queue(
                (new CorreoCambiadoMail(
                    name: $locked->name,
                    nuevo: EmailMask::mask($locked->email),
                    propio: true,
                ))->afterCommit(),
            );

            return $locked->fresh('roles');
        });

        return ['result' => SecurityCodeResult::Valid, 'user' => $updated];
    }

    /** @return list<array<string, mixed>> */
    public function listarSesiones(User $user, int $currentTokenId): array
    {
        return $user->tokens()
            ->get()
            ->filter(fn (PersonalAccessToken $token) => ! $token->isTemporary() && ! $token->isExpired() && ! $token->isIdle())
            ->sortByDesc(fn (PersonalAccessToken $token) => sprintf(
                '%d-%012d-%012d',
                (int) $token->id === $currentTokenId ? 1 : 0,
                ($token->last_used_at ?? $token->created_at)?->getTimestamp() ?? 0,
                (int) $token->id,
            ))
            ->values()
            ->map(fn (PersonalAccessToken $token) => $this->formatearSesion($token, $currentTokenId))
            ->all();
    }

    /** @return array<string, mixed> */
    private function formatearSesion(PersonalAccessToken $token, int $currentTokenId): array
    {
        $hasUserAgent = $token->user_agent !== null && trim($token->user_agent) !== '';
        $client = $hasUserAgent ? UserAgentParser::parse($token->user_agent) : null;

        return [
            'id' => (int) $token->id,
            'name' => $client !== null ? UserAgentParser::label($client) : 'Sesión web',
            'device' => $client['device'] ?? null,
            'browser' => $client['browser'] ?? null,
            'os' => $client['os'] ?? null,
            'ip' => IpMask::mask($token->ip_address),
            'remember' => in_array('remember_me', $token->abilities ?? [], true),
            'last_used_at' => $token->last_used_at?->toIso8601String(),
            'created_at' => $token->created_at?->toIso8601String(),
            'expires_at' => $token->expires_at?->toIso8601String(),
            'actual' => (int) $token->id === $currentTokenId,
        ];
    }

    /**
     * @return 'ok'|'not_found'|'current'
     */
    public function cerrarSesion(User $user, int $tokenId, int $currentTokenId): string
    {
        $token = $user->tokens()->whereKey($tokenId)->first();
        if ($token === null || $token->isTemporary()) {
            return 'not_found';
        }

        if ((int) $token->id === $currentTokenId) {
            return 'current';
        }

        DB::transaction(function () use ($user, $token) {
            $id = (int) $token->id;
            $token->delete();

            SessionRevocation::revoked($user, [$id], false, 'other');
            $this->bitacora->registrar($user, TipoActividad::SesionesCerradas, $user, [
                'tokens' => 1,
            ]);
        });

        return 'ok';
    }

    public function cerrarOtrasSesiones(User $user, int $currentTokenId): int
    {
        return DB::transaction(function () use ($user, $currentTokenId) {
            $tokens = $user->tokens()
                ->whereKeyNot($currentTokenId)
                ->get()
                ->reject(fn (PersonalAccessToken $token) => $token->isTemporary());

            $ids = $tokens->pluck('id')->map(fn ($id) => (int) $id)->values()->all();

            if ($ids === []) {
                return 0;
            }

            $user->tokens()->whereKey($ids)->delete();

            SessionRevocation::revoked($user, $ids, false, 'others');
            $this->bitacora->registrar($user, TipoActividad::SesionesCerradas, $user, [
                'tokens' => count($ids),
            ]);

            return count($ids);
        });
    }

    /** @return list<array{type: string, label: string, description: string, grupo: string, enabled: bool}> */
    public function listarPreferenciasNotificaciones(User $user): array
    {
        return NotificationPreferences::disponiblesPara($user);
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @return list<array{type: string, label: string, description: string, grupo: string, enabled: bool}>
     */
    public function actualizarPreferenciasNotificaciones(User $user, array $preferences): array
    {
        return DB::transaction(function () use ($user, $preferences) {
            $locked = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();
            $disponibles = NotificationPreferences::tiposDisponiblesPara($locked);
            $actuales = is_array($locked->notification_preferences) ? $locked->notification_preferences : [];

            $actualizadas = $actuales;
            foreach ($preferences as $clave => $valor) {
                if (in_array($clave, $disponibles, true)) {
                    $actualizadas[$clave] = (bool) $valor;
                }
            }

            $normalizadas = array_map('boolval', $actualizadas);
            $locked->forceFill(['notification_preferences' => $normalizadas])->save();

            return NotificationPreferences::disponiblesPara($locked);
        });
    }
}
