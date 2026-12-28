<?php

namespace App\Services\Academico;

use App\Models\Academico\Asignacion;
use App\Models\Academico\Grado;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PlanEstudio;
use App\Models\Notas\NotaLapso;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Grados de un plan de estudio y sincronización de su pensum
 * (docs/fases/fase-2-academico.md §2.4, §2.6 y §4.2).
 */
class GradoService
{
    /**
     * `POST /academico/planes-estudio/{id}/grados`: añade un grado al plan.
     *
     * @param  array{orden: int, nombre: string, nombre_corto: string, es_egreso?: bool}  $datos
     */
    public function crear(PlanEstudio $plan, array $datos): Grado
    {
        return DB::transaction(function () use ($plan, $datos) {
            $plan = PlanEstudio::query()->whereKey($plan->id)->lockForUpdate()->firstOrFail();

            if ($plan->grados()->where('orden', $datos['orden'])->exists()) {
                $this->fallar('academico.grado_orden_duplicado');
            }

            return $plan->grados()->create([
                'orden' => $datos['orden'],
                'nombre' => $datos['nombre'],
                'nombre_corto' => $datos['nombre_corto'],
                'es_egreso' => (bool) ($datos['es_egreso'] ?? false),
            ]);
        });
    }

    /**
     * `POST /academico/planes-estudio/{id}/grados/plantilla`: crea los 6 grados
     * estándar del nivel; 422 si el plan ya tiene algún grado.
     *
     * @return Collection<int, Grado>
     */
    public function crearPlantilla(PlanEstudio $plan): Collection
    {
        return DB::transaction(function () use ($plan) {
            $plan = PlanEstudio::query()->whereKey($plan->id)->lockForUpdate()->firstOrFail();

            if ($plan->grados()->exists()) {
                $this->fallar('academico.plan_ya_tiene_grados');
            }

            foreach ($plan->nivel->gradosPlantilla() as $item) {
                $plan->grados()->create($item);
            }

            return $plan->grados()->withCount('pensum')->get();
        });
    }

    /**
     * `PATCH /academico/grados/{id}`: actualiza los campos enviados del grado.
     *
     * @param  array{orden?: int, nombre?: string, nombre_corto?: string, es_egreso?: bool}  $datos
     */
    public function actualizar(Grado $grado, array $datos): Grado
    {
        return DB::transaction(function () use ($grado, $datos) {
            PlanEstudio::query()->whereKey($grado->plan_estudio_id)->lockForUpdate()->firstOrFail();
            $grado = Grado::query()->whereKey($grado->id)->lockForUpdate()->firstOrFail();

            if (isset($datos['orden']) && (int) $datos['orden'] !== $grado->orden) {
                $choca = Grado::query()
                    ->where('plan_estudio_id', $grado->plan_estudio_id)
                    ->where('orden', $datos['orden'])
                    ->whereKeyNot($grado->id)
                    ->exists();

                if ($choca) {
                    $this->fallar('academico.grado_orden_duplicado');
                }
            }

            if ($datos !== []) {
                $grado->fill($datos)->save();
            }

            return $grado;
        });
    }

    /**
     * `DELETE /academico/grados/{id}`: elimina un grado sin secciones ni historial.
     */
    public function eliminar(Grado $grado): void
    {
        DB::transaction(function () use ($grado) {
            $grado = Grado::query()->whereKey($grado->id)->lockForUpdate()->firstOrFail();

            if ($grado->secciones()->exists() || $grado->materiasPendientesOrigen()->exists()) {
                $this->fallar('academico.grado_en_uso_no_eliminable');
            }

            $grado->delete();
        });
    }

    /**
     * `PUT /academico/grados/{id}/pensum`: sincroniza el pensum del grado.
     *
     * @param  list<array{materia_id: int, orden: int, horas_semanales?: int|null, obligatoria?: bool}>  $materias
     * @return Collection<int, PensumMateria>
     */
    public function sincronizarPensum(Grado $grado, array $materias): Collection
    {
        return DB::transaction(function () use ($grado, $materias) {
            $grado = Grado::query()->whereKey($grado->id)->lockForUpdate()->firstOrFail();

            $existentes = $grado->pensum()->lockForUpdate()->get()->keyBy('materia_id');
            $entrantes = collect($materias)->keyBy(fn (array $item) => (int) $item['materia_id']);

            $porEliminar = $existentes->keys()->diff($entrantes->keys());
            if ($porEliminar->isNotEmpty()) {
                $conAsignaciones = Asignacion::query()
                    ->whereIn('materia_id', $porEliminar->all())
                    ->whereHas('seccion', fn ($q) => $q->where('grado_id', $grado->id))
                    ->exists();

                $conNotas = NotaLapso::query()
                    ->whereIn('materia_id', $porEliminar->all())
                    ->whereHas('inscripcion.seccion', fn ($q) => $q->where('grado_id', $grado->id))
                    ->exists();

                if ($conAsignaciones || $conNotas) {
                    $this->fallar('academico.pensum_materia_en_uso');
                }

                PensumMateria::query()
                    ->where('grado_id', $grado->id)
                    ->whereIn('materia_id', $porEliminar->all())
                    ->delete();
            }

            foreach ($entrantes as $materiaId => $item) {
                $atributos = [
                    'orden' => (int) $item['orden'],
                    'horas_semanales' => $item['horas_semanales'] ?? null,
                    'obligatoria' => (bool) ($item['obligatoria'] ?? true),
                ];

                $actual = $existentes->get($materiaId);
                if ($actual !== null) {
                    $actual->fill($atributos)->save();
                } else {
                    $grado->pensum()->create([
                        'materia_id' => $materiaId,
                        ...$atributos,
                    ]);
                }
            }

            return $grado->pensum()->with('materia')->get();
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
