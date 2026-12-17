<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Role;
use App\Models\Academico\Grado;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Alta, edición y eliminación de secciones
 * (docs/fases/fase-2-academico.md §2.7 y §4.3).
 */
class SeccionService
{
    /**
     * `POST /academico/secciones`.
     *
     * @param  array{periodo_escolar_id: int, grado_id: int, letra: string, codigo?: string|null, capacidad?: int|null, docente_guia_id?: int|null}  $datos
     */
    public function crear(array $datos): Seccion
    {
        return DB::transaction(function () use ($datos) {
            $periodo = PeriodoEscolar::query()->whereKey($datos['periodo_escolar_id'])->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.seccion_periodo_cerrado');
            }

            $grado = Grado::query()->with('planEstudio')->whereKey($datos['grado_id'])->lockForUpdate()->firstOrFail();

            if (! $grado->planEstudio->activo) {
                $this->fallar('academico.seccion_plan_inactivo');
            }

            $this->exigirUnicidad($periodo->id, $grado->id, $datos['letra'], $datos['codigo'] ?? null);

            if (! empty($datos['docente_guia_id'])) {
                $this->exigirProfesorActivo((int) $datos['docente_guia_id']);
            }

            return Seccion::create([
                'periodo_escolar_id' => $periodo->id,
                'grado_id' => $grado->id,
                'letra' => $datos['letra'],
                'codigo' => $datos['codigo'] ?? null,
                'capacidad' => $datos['capacidad'] ?? null,
                'docente_guia_id' => $datos['docente_guia_id'] ?? null,
                'activa' => true,
            ]);
        });
    }

    /**
     * `PATCH /academico/secciones/{id}`.
     *
     * @param  array{letra?: string, codigo?: string|null, capacidad?: int|null, docente_guia_id?: int|null, activa?: bool}  $datos
     */
    public function actualizar(Seccion $seccion, array $datos): Seccion
    {
        return DB::transaction(function () use ($seccion, $datos) {
            $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $seccion = Seccion::query()->whereKey($seccion->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.seccion_periodo_cerrado');
            }

            $letra = $datos['letra'] ?? $seccion->letra;
            $codigo = array_key_exists('codigo', $datos) ? $datos['codigo'] : $seccion->codigo;

            if (array_key_exists('letra', $datos) || array_key_exists('codigo', $datos)) {
                $this->exigirUnicidad($periodo->id, $seccion->grado_id, $letra, $codigo, ignorarId: $seccion->id);
            }

            if (array_key_exists('docente_guia_id', $datos) && $datos['docente_guia_id'] !== null) {
                $this->exigirProfesorActivo((int) $datos['docente_guia_id']);
            }

            if ($datos !== []) {
                $seccion->fill($datos)->save();
            }

            return $seccion;
        });
    }

    /**
     * `DELETE /academico/secciones/{id}`: 422 si tiene asignaciones o inscripciones.
     */
    public function eliminar(Seccion $seccion): void
    {
        DB::transaction(function () use ($seccion) {
            $seccion = Seccion::query()->whereKey($seccion->id)->lockForUpdate()->firstOrFail();

            if ($seccion->asignaciones()->exists() || $seccion->inscripciones()->exists()) {
                $this->fallar('academico.seccion_en_uso_no_eliminable');
            }

            $seccion->delete();
        });
    }

    private function exigirUnicidad(int $periodoId, int $gradoId, string $letra, ?string $codigo, ?int $ignorarId = null): void
    {
        $letraExiste = Seccion::query()
            ->where('periodo_escolar_id', $periodoId)
            ->where('grado_id', $gradoId)
            ->where('letra', $letra)
            ->when($ignorarId !== null, fn ($q) => $q->whereKeyNot($ignorarId))
            ->exists();

        if ($letraExiste) {
            $this->fallar('academico.seccion_letra_duplicada');
        }

        if ($codigo !== null) {
            $codigoExiste = Seccion::query()
                ->where('periodo_escolar_id', $periodoId)
                ->where('codigo', $codigo)
                ->when($ignorarId !== null, fn ($q) => $q->whereKeyNot($ignorarId))
                ->exists();

            if ($codigoExiste) {
                $this->fallar('academico.seccion_codigo_duplicado');
            }
        }
    }

    private function exigirProfesorActivo(int $userId): void
    {
        $profesor = User::withTrashed()->find($userId);

        if ($profesor === null || $profesor->trashed() || ! $profesor->hasRole(Role::Profesor)) {
            $this->fallar('academico.profesor_invalido');
        }
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
