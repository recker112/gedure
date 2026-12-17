<?php

namespace App\Services\Academico;

use App\Models\Academico\Materia;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Catálogo único de materias del plantel
 * (docs/fases/fase-2-academico.md §2.5 y §4.2).
 */
class MateriaService
{
    /**
     * `POST /academico/materias`: crea una materia en el catálogo.
     *
     * @param  array{codigo: string, nombre: string, nombre_corto: string, area?: string|null, es_pasantia?: bool}  $datos
     */
    public function crear(array $datos): Materia
    {
        return Materia::create([
            'codigo' => $datos['codigo'],
            'nombre' => $datos['nombre'],
            'nombre_corto' => $datos['nombre_corto'],
            'area' => $datos['area'] ?? null,
            'es_pasantia' => (bool) ($datos['es_pasantia'] ?? false),
            'activa' => true,
        ]);
    }

    /**
     * `PATCH /academico/materias/{id}`: actualiza los campos enviados.
     *
     * @param  array{codigo?: string, nombre?: string, nombre_corto?: string, area?: string|null, es_pasantia?: bool, activa?: bool}  $datos
     */
    public function actualizar(Materia $materia, array $datos): Materia
    {
        return DB::transaction(function () use ($materia, $datos) {
            $materia = Materia::query()->whereKey($materia->id)->lockForUpdate()->firstOrFail();

            if ($datos !== []) {
                $materia->fill($datos)->save();
            }

            return $materia;
        });
    }

    /**
     * `DELETE /academico/materias/{id}`: 422 si está en uso en algún pensum,
     * asignación o materia pendiente.
     */
    public function eliminar(Materia $materia): void
    {
        DB::transaction(function () use ($materia) {
            $materia = Materia::query()->whereKey($materia->id)->lockForUpdate()->firstOrFail();

            if (
                $materia->pensumMaterias()->exists()
                || $materia->asignaciones()->exists()
                || $materia->materiasPendientes()->exists()
            ) {
                $this->fallar('academico.materia_en_uso_no_eliminable');
            }

            $materia->delete();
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
