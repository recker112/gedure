<?php

namespace App\Services\Academico;

use App\Enums\Academico\NivelEducativo;
use App\Models\Academico\PlanEstudio;
use App\Models\Academico\Seccion;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Alta, edición y eliminación de planes de estudio
 * (docs/fases/fase-2-academico.md §2.3 y §4.2).
 */
class PlanEstudioService
{
    /**
     * `POST /academico/planes-estudio`: deriva `escala` del `nivel` y, si
     * `crear_grados_plantilla` viene en `true`, genera los 6 grados estándar.
     *
     * @param  array{nombre: string, codigo_ministerio: string, nivel: string, crear_grados_plantilla?: bool}  $datos
     */
    public function crear(array $datos): PlanEstudio
    {
        return DB::transaction(function () use ($datos) {
            $nivel = NivelEducativo::from($datos['nivel']);

            $plan = PlanEstudio::create([
                'nombre' => $datos['nombre'],
                'codigo_ministerio' => $datos['codigo_ministerio'],
                'nivel' => $nivel,
                'escala' => $nivel->escala(),
                'activo' => true,
            ]);

            if (! empty($datos['crear_grados_plantilla'])) {
                foreach ($nivel->gradosPlantilla() as $grado) {
                    $plan->grados()->create($grado);
                }
            }

            return $plan;
        });
    }

    /**
     * `PATCH /academico/planes-estudio/{id}`: actualiza los campos enviados.
     *
     * @param  array{nombre?: string, codigo_ministerio?: string, activo?: bool}  $datos
     */
    public function actualizar(PlanEstudio $plan, array $datos): PlanEstudio
    {
        return DB::transaction(function () use ($plan, $datos) {
            $plan = PlanEstudio::query()->whereKey($plan->id)->lockForUpdate()->firstOrFail();

            if ($datos !== []) {
                $plan->fill($datos)->save();
            }

            return $plan;
        });
    }

    /**
     * `DELETE /academico/planes-estudio/{id}`: elimina el plan junto con sus
     * grados (y pensum en cascada) si no tiene secciones registradas.
     */
    public function eliminar(PlanEstudio $plan): void
    {
        DB::transaction(function () use ($plan) {
            $plan = PlanEstudio::query()->whereKey($plan->id)->lockForUpdate()->firstOrFail();

            $tieneSecciones = Seccion::query()
                ->whereIn('grado_id', $plan->grados()->select('id'))
                ->exists();

            if ($tieneSecciones) {
                throw new HttpResponseException(response()->json([
                    'status' => 422,
                    'msg' => __('academico.plan_con_secciones_no_eliminable'),
                ], 422));
            }

            // `grados.plan_estudio_id` es `restrictOnDelete`: borramos los grados
            // explícitamente una vez verificado que no tienen historial.
            $plan->grados()->delete();
            $plan->delete();
        });
    }
}
