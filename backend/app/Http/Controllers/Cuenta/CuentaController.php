<?php

namespace App\Http\Controllers\Cuenta;

use App\Enums\Auth\SecurityCodeResult;
use App\Http\Controllers\Controller;
use App\Http\Requests\Cuenta\ConfirmEmailChangeRequest;
use App\Http\Requests\Cuenta\RequestEmailChangeRequest;
use App\Http\Requests\Cuenta\UpdateNotificacionesPreferenciasRequest;
use App\Http\Requests\Cuenta\UpdatePasswordCuentaRequest;
use App\Http\Requests\Cuenta\UpdatePerfilCuentaRequest;
use App\Http\Resources\SessionUserResource;
use App\Models\Auth\SecurityCode;
use App\Models\User;
use App\Services\Cuenta\CuentaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Gestión de la cuenta propia (`/cuenta/*`). Recibe ID escalar para el token
 * de sesión para mantener consistencia con `auth.full`.
 */
class CuentaController extends Controller
{
    /** Espera mínima entre dos códigos de cambio de correo del mismo usuario. */
    public const EMAIL_CHANGE_COOLDOWN_SECONDS = 25;

    public function __construct(private readonly CuentaService $cuenta) {}

    public function perfil(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing('roles');

        return response()->json([
            'status' => 200,
            'data' => $this->formatearPerfil($user),
        ]);
    }

    public function actualizarPerfil(UpdatePerfilCuentaRequest $request): JsonResponse
    {
        $user = $this->cuenta->actualizarPerfil($request->user(), $request->validated());

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_perfil_actualizado'),
            'data' => $this->formatearPerfil($user),
            'user' => (new SessionUserResource($user))->resolve($request),
        ]);
    }

    public function actualizarPassword(UpdatePasswordCuentaRequest $request): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = (int) $user->currentAccessToken()?->id;

        $this->cuenta->cambiarPassword($user, (string) $request->validated('password'), $currentTokenId);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_password_actualizada'),
        ]);
    }

    public function solicitarCambioEmail(RequestEmailChangeRequest $request): JsonResponse
    {
        $user = $request->user();
        $cooldownKey = $this->emailChangeCooldownKey($user);
        $until = now()->addSeconds(self::EMAIL_CHANGE_COOLDOWN_SECONDS)->getTimestamp();

        if (! Cache::add($cooldownKey, $until, self::EMAIL_CHANGE_COOLDOWN_SECONDS)) {
            $retryAfter = max(1, (int) Cache::get($cooldownKey) - now()->getTimestamp());

            return response()->json([
                'status' => 429,
                'msg' => __('comunicacion.cuenta_email_cooldown'),
                'retry_after' => $retryAfter,
            ], 429, ['Retry-After' => $retryAfter]);
        }

        $email = (string) $request->validated('email');
        $this->cuenta->solicitarCambioCorreo($user, $email);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_email_codigo_enviado'),
            'data' => [
                'email' => $email,
                'expires_in_minutes' => SecurityCode::TTL_MINUTES,
                'cooldown_seconds' => 30,
            ],
        ]);
    }

    public function confirmarCambioEmail(ConfirmEmailChangeRequest $request): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = (int) $user->currentAccessToken()?->id;

        $resultado = $this->cuenta->confirmarCambioCorreo(
            $user,
            (string) $request->validated('otp'),
            $currentTokenId,
        );

        if ($resultado['result'] !== SecurityCodeResult::Valid || $resultado['user'] === null) {
            $msg = $resultado['result'] === SecurityCodeResult::Exhausted
                ? 'Has superado el número de intentos. Solicita un código nuevo'
                : 'Código de verificación inválido o expirado';

            return response()->json([
                'status' => 422,
                'msg' => $msg,
                'errors' => ['otp' => [$msg]],
            ], 422);
        }

        Cache::forget($this->emailChangeCooldownKey($user));
        $updated = $resultado['user'];

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_email_actualizado'),
            'data' => $this->formatearPerfil($updated),
            'user' => (new SessionUserResource($updated))->resolve($request),
        ]);
    }

    public function sesiones(Request $request): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = (int) $user->currentAccessToken()?->id;

        return response()->json([
            'status' => 200,
            'data' => $this->cuenta->listarSesiones($user, $currentTokenId),
        ]);
    }

    public function cerrarSesion(Request $request, int $token): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = (int) $user->currentAccessToken()?->id;

        $resultado = $this->cuenta->cerrarSesion($user, $token, $currentTokenId);

        if ($resultado === 'not_found') {
            return response()->json([
                'status' => 404,
                'msg' => __('comunicacion.cuenta_sesion_no_encontrada'),
            ], 404);
        }

        if ($resultado === 'current') {
            return response()->json([
                'status' => 422,
                'msg' => __('comunicacion.cuenta_sesion_actual'),
            ], 422);
        }

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_sesion_cerrada'),
        ]);
    }

    public function cerrarOtrasSesiones(Request $request): JsonResponse
    {
        $user = $request->user();
        $currentTokenId = (int) $user->currentAccessToken()?->id;

        $cerradas = $this->cuenta->cerrarOtrasSesiones($user, $currentTokenId);

        return response()->json([
            'status' => 200,
            'msg' => __('comunicacion.cuenta_otras_sesiones_cerradas'),
            'data' => [
                'cerradas' => $cerradas,
            ],
        ]);
    }

    public function notificacionesPreferencias(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 200,
            'data' => $this->cuenta->listarPreferenciasNotificaciones($request->user()),
        ]);
    }

    public function actualizarNotificacionesPreferencias(UpdateNotificacionesPreferenciasRequest $request): JsonResponse
    {
        $data = $this->cuenta->actualizarPreferenciasNotificaciones(
            $request->user(),
            $request->validated('preferences'),
        );

        return response()->json([
            'status' => 200,
            'msg' => __('notificaciones.preferencias_actualizadas'),
            'data' => $data,
        ]);
    }

    private function emailChangeCooldownKey(User $user): string
    {
        return "email-change-cooldown:{$user->getKey()}";
    }

    /** @return array<string, mixed> */
    private function formatearPerfil(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'telefono' => $user->telefono,
            'direccion' => $user->direccion,
            'sexo' => $user->sexo?->value,
            'password_changed_at' => $user->password_changed_at?->toIso8601String(),
            'last_login_at' => $user->last_login_at?->toIso8601String(),
            'roles' => $user->roles->pluck('name')->values()->all(),
        ];
    }
}
