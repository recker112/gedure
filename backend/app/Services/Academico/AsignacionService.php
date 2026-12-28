<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Role;
use App\Models\Academico\Asignacion;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Sincronización de asignaciones profesor–materia–sección
 * (docs/fases/fase-2-academico.md §2.8 y §4.3).
 *
 * Si cambia el docente de una materia en mitad de año, actualiza `profesor_id`
 * sobre la misma fila para preservar la referencia en las notas de Fase 3.
 */
class AsignacionService
{
    /**
     * `PUT /academico/secciones/{id}/asignaciones`.
     *
     * @param  list<array{materia_id: int, profesor_id: int}>  $asignaciones
     * @return Collection<int, Asignacion>
     */
    public function sincronizar(Seccion $seccion, array $asignaciones): Collection
    {
        return DB::transaction(function () use ($seccion, $asignaciones) {
            $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $seccion = Seccion::query()->whereKey($seccion->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.asignacion_periodo_cerrado');
            }

            $pensumMateriaIds = PensumMateria::query()
                ->where('grado_id', $seccion->grado_id)
                ->pluck('materia_id')
                ->map(fn ($id) => (int) $id)
                ->all();

            $entrantes = collect($asignaciones)->keyBy(fn (array $item) => (int) $item['materia_id']);

            foreach ($entrantes->keys() as $materiaId) {
                if (! in_array($materiaId, $pensumMateriaIds, true)) {
                    $this->fallar('academico.asignacion_materia_fuera_pensum');
                }
            }

            $profesorIds = $entrantes->pluck('profesor_id')->map(fn ($id) => (int) $id)->unique()->values()->all();
            if ($profesorIds !== []) {
                $profesores = User::withTrashed()->with('roles')->whereIn('id', $profesorIds)->get()->keyBy('id');

                foreach ($profesorIds as $profesorId) {
                    $profesor = $profesores->get($profesorId);
                    if ($profesor === null || $profesor->trashed() || ! $profesor->hasRole(Role::Profesor)) {
                        $this->fallar('academico.profesor_invalido');
                    }
                }
            }

            $existentes = $seccion->asignaciones()->lockForUpdate()->get()->keyBy('materia_id');
            $porEliminar = $existentes->keys()->diff($entrantes->keys());

            if ($porEliminar->isNotEmpty()) {
                Asignacion::query()
                    ->where('seccion_id', $seccion->id)
                    ->whereIn('materia_id', $porEliminar->all())
                    ->delete();
            }

            foreach ($entrantes as $materiaId => $item) {
                $profesorId = (int) $item['profesor_id'];
                $actual = $existentes->get($materiaId);

                if ($actual !== null) {
                    if ($actual->profesor_id !== $profesorId) {
                        $actual->forceFill(['profesor_id' => $profesorId])->save();
                    }
                } else {
                    $seccion->asignaciones()->create([
                        'materia_id' => $materiaId,
                        'profesor_id' => $profesorId,
                    ]);
                }
            }

            return $seccion->asignaciones()->with(['materia', 'profesor'])->get();
        });
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
