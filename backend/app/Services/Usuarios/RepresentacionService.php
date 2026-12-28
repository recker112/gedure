<?php

namespace App\Services\Usuarios;

use App\Enums\Role;
use App\Enums\Usuarios\Parentesco;
use App\Enums\Usuarios\TipoActividad;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Models\Usuarios\Representacion;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Vínculos N:M entre estudiantes y sus representantes (`estudiante_representante`,
 * docs/fases/fase-1-usuarios.md §2.4 y §4.5).
 *
 * Reglas de dominio (422): solo cuentas con rol `representante` y activas (no de
 * baja); sin vínculos duplicados; como mucho un representante principal por
 * estudiante (garantizado bajo `lockForUpdate` sobre la fila del estudiante).
 * Cada alta o baja de vínculo escribe su entrada en la bitácora del
 * representante (`estudiante_vinculado` / `estudiante_desvinculado`).
 */
class RepresentacionService
{
    public function __construct(private readonly Bitacora $bitacora) {}

    /** `POST /estudiantes/{id}/representantes`. */
    public function vincular(
        Estudiante $estudiante,
        int $userId,
        Parentesco $parentesco,
        bool $principal,
        User $actor,
    ): Estudiante {
        return DB::transaction(function () use ($estudiante, $userId, $parentesco, $principal, $actor) {
            $estudiante = $this->bloquearEstudiante($estudiante->id);
            $representante = $this->exigirRepresentanteValido($userId);

            if ($this->existeVinculo($estudiante->id, $representante->id)) {
                $this->fallar('usuarios.vinculo_duplicado');
            }

            if ($principal) {
                $this->limpiarPrincipal($estudiante->id);
            }

            $estudiante->representantes()->attach($representante->id, [
                'parentesco' => $parentesco->value,
                'principal' => $principal,
            ]);

            $this->bitacora->registrar($representante, TipoActividad::EstudianteVinculado, $actor, [
                'estudiante_id' => $estudiante->id,
                'nombre' => $estudiante->nombreCompleto(),
                'parentesco' => $parentesco->value,
            ]);

            return $estudiante;
        });
    }

    /**
     * Vínculos iniciales al crear un estudiante (`POST /estudiantes` con
     * `representantes?: [...]`). Debe llamarse dentro de la transacción de alta.
     *
     * @param  array<int, array{user_id: int, parentesco: string, principal?: bool}>  $representantes
     */
    public function vincularIniciales(Estudiante $estudiante, array $representantes, User $actor): void
    {
        $principales = array_filter($representantes, fn (array $r) => (bool) ($r['principal'] ?? false));
        if (count($principales) > 1) {
            $this->fallar('usuarios.vinculo_multiples_principales');
        }

        $vistos = [];

        foreach ($representantes as $item) {
            $userId = (int) $item['user_id'];
            if (in_array($userId, $vistos, true)) {
                $this->fallar('usuarios.vinculo_duplicado');
            }
            $vistos[] = $userId;

            $representante = $this->exigirRepresentanteValido($userId);
            $parentesco = Parentesco::from($item['parentesco']);
            $principal = (bool) ($item['principal'] ?? false);

            $estudiante->representantes()->attach($representante->id, [
                'parentesco' => $parentesco->value,
                'principal' => $principal,
            ]);

            $this->bitacora->registrar($representante, TipoActividad::EstudianteVinculado, $actor, [
                'estudiante_id' => $estudiante->id,
                'nombre' => $estudiante->nombreCompleto(),
                'parentesco' => $parentesco->value,
            ]);
        }
    }

    /**
     * `PATCH /estudiantes/{id}/representantes/{userId}` `{parentesco?, principal?}`.
     *
     * @param  array{parentesco?: string, principal?: bool}  $datos
     */
    public function actualizar(Estudiante $estudiante, int $userId, array $datos): Estudiante
    {
        return DB::transaction(function () use ($estudiante, $userId, $datos) {
            $estudiante = $this->bloquearEstudiante($estudiante->id);

            $vinculo = Representacion::query()
                ->where('estudiante_id', $estudiante->id)
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first() ?? $this->fallar('usuarios.vinculo_no_encontrado', 404);

            if (array_key_exists('principal', $datos) && (bool) $datos['principal']) {
                $this->limpiarPrincipal($estudiante->id, ignorarUserId: $userId);
            }

            $cambios = [];
            if (array_key_exists('parentesco', $datos)) {
                $cambios['parentesco'] = $datos['parentesco'];
            }
            if (array_key_exists('principal', $datos)) {
                $cambios['principal'] = (bool) $datos['principal'];
            }

            if ($cambios !== []) {
                $vinculo->forceFill($cambios)->save();
            }

            return $estudiante;
        });
    }

    /** `DELETE /estudiantes/{id}/representantes/{userId}`. */
    public function desvincular(Estudiante $estudiante, int $userId, User $actor): Estudiante
    {
        return DB::transaction(function () use ($estudiante, $userId, $actor) {
            $estudiante = $this->bloquearEstudiante($estudiante->id);

            $vinculo = Representacion::query()
                ->where('estudiante_id', $estudiante->id)
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first() ?? $this->fallar('usuarios.vinculo_no_encontrado', 404);

            $parentesco = $vinculo->parentesco instanceof Parentesco
                ? $vinculo->parentesco->value
                : (string) $vinculo->parentesco;

            $representante = User::withTrashed()->find($userId);

            $vinculo->delete();

            if ($representante !== null) {
                $this->bitacora->registrar($representante, TipoActividad::EstudianteDesvinculado, $actor, [
                    'estudiante_id' => $estudiante->id,
                    'nombre' => $estudiante->nombreCompleto(),
                    'parentesco' => $parentesco,
                ]);
            }

            return $estudiante;
        });
    }

    private function bloquearEstudiante(int $id): Estudiante
    {
        return Estudiante::query()->whereKey($id)->lockForUpdate()->firstOrFail();
    }

    private function exigirRepresentanteValido(int $userId): User
    {
        $user = User::withTrashed()->whereKey($userId)->lockForUpdate()->first()
            ?? $this->fallar('usuarios.no_encontrado', 404);

        if ($user->trashed()) {
            $this->fallar('usuarios.vinculo_representante_baja');
        }
        if (! $user->hasRole(Role::Representante)) {
            $this->fallar('usuarios.vinculo_sin_rol_representante');
        }

        return $user;
    }

    private function existeVinculo(int $estudianteId, int $userId): bool
    {
        return Representacion::query()
            ->where('estudiante_id', $estudianteId)
            ->where('user_id', $userId)
            ->exists();
    }

    private function limpiarPrincipal(int $estudianteId, ?int $ignorarUserId = null): void
    {
        Representacion::query()
            ->where('estudiante_id', $estudianteId)
            ->where('principal', true)
            ->when($ignorarUserId !== null, fn ($q) => $q->where('user_id', '!=', $ignorarUserId))
            ->update(['principal' => false]);
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
