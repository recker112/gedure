<?php

namespace App\Services\Academico;

use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Events\Academico\EstadoAcademicoActualizado;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Ciclo de vida de los periodos escolares (docs/fases/fase-2-academico.md §2.1 y §4.1).
 *
 * El ciclo de vida es estrictamente manual (decisión 7): las fechas son de
 * planificación y documentos oficiales. Como mucho un periodo está `activo` a
 * la vez (garantizado bajo `lockForUpdate`).
 */
class PeriodoService
{
    /**
     * `POST /academico/periodos`: crea el periodo en `borrador` y genera sus 3
     * lapsos en `pendiente` repartiendo sus fechas dentro del rango del periodo.
     *
     * @param  array{nombre: string, fecha_inicio: string, fecha_fin: string}  $datos
     */
    public function crear(array $datos): PeriodoEscolar
    {
        return DB::transaction(function () use ($datos) {
            $inicio = CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_inicio'])->startOfDay();
            $fin = CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_fin'])->startOfDay();

            if (! $fin->gt($inicio)) {
                $this->fallar('academico.periodo_fechas_invalidas');
            }

            $periodo = PeriodoEscolar::create([
                'nombre' => $datos['nombre'],
                'fecha_inicio' => $inicio->toDateString(),
                'fecha_fin' => $fin->toDateString(),
                'estado' => EstadoPeriodo::Borrador,
            ]);

            $this->crearLapsosIniciales($periodo, $inicio, $fin);

            return $periodo;
        });
    }

    /**
     * `PATCH /academico/periodos/{id}`: actualiza nombre y/o fechas.
     * 422 si el periodo está `cerrado`, si `fecha_fin <= fecha_inicio` o si
     * algún lapso queda fuera del nuevo rango.
     *
     * @param  array{nombre?: string, fecha_inicio?: string, fecha_fin?: string}  $datos
     */
    public function actualizar(PeriodoEscolar $periodo, array $datos): PeriodoEscolar
    {
        return DB::transaction(function () use ($periodo, $datos) {
            $periodo = PeriodoEscolar::query()->whereKey($periodo->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.periodo_cerrado_no_editable');
            }

            $inicio = isset($datos['fecha_inicio'])
                ? CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_inicio'])->startOfDay()
                : CarbonImmutable::parse($periodo->fecha_inicio)->startOfDay();
            $fin = isset($datos['fecha_fin'])
                ? CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_fin'])->startOfDay()
                : CarbonImmutable::parse($periodo->fecha_fin)->startOfDay();

            if (! $fin->gt($inicio)) {
                $this->fallar('academico.periodo_fechas_invalidas');
            }

            if (isset($datos['fecha_inicio']) || isset($datos['fecha_fin'])) {
                $fueraDeRango = $periodo->lapsos()
                    ->where(function ($q) use ($inicio, $fin) {
                        $q->whereDate('fecha_inicio', '<', $inicio->toDateString())
                            ->orWhereDate('fecha_fin', '>', $fin->toDateString());
                    })
                    ->exists();

                if ($fueraDeRango) {
                    $this->fallar('academico.periodo_fechas_fuera_lapsos');
                }
            }

            if ($datos !== []) {
                $periodo->fill($datos)->save();
            }

            return $periodo;
        });
    }

    /**
     * `DELETE /academico/periodos/{id}`: solo en `borrador` y sin secciones.
     * Los 3 lapsos del borrador se eliminan por cascada en BD.
     */
    public function eliminar(PeriodoEscolar $periodo): void
    {
        DB::transaction(function () use ($periodo) {
            $periodo = PeriodoEscolar::query()->whereKey($periodo->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado !== EstadoPeriodo::Borrador) {
                $this->fallar('academico.periodo_solo_borrador_eliminable');
            }

            if ($periodo->secciones()->exists()) {
                $this->fallar('academico.periodo_con_secciones_no_eliminable');
            }

            $periodo->delete();
        });
    }

    /**
     * `POST /academico/periodos/{id}/activar`: `borrador` → `activo`.
     * Bloquea en orden determinista los periodos no cerrados para impedir dos
     * periodos activos simultáneos bajo concurrencia.
     */
    public function activar(PeriodoEscolar $periodo): PeriodoEscolar
    {
        return DB::transaction(function () use ($periodo) {
            // Bloquea todos los no cerrados en orden de id para serializar activaciones concurrentes
            $noCerrados = PeriodoEscolar::query()
                ->where('estado', '!=', EstadoPeriodo::Cerrado)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            $objetivo = PeriodoEscolar::query()->whereKey($periodo->id)->lockForUpdate()->firstOrFail();

            if ($objetivo->estado !== EstadoPeriodo::Borrador) {
                $this->fallar('academico.periodo_no_borrador_activar');
            }

            $hayOtroActivo = $noCerrados->contains(
                fn (PeriodoEscolar $p) => $p->estado === EstadoPeriodo::Activo && $p->id !== $objetivo->id
            );

            if ($hayOtroActivo) {
                $this->fallar('academico.periodo_ya_hay_activo');
            }

            $objetivo->forceFill([
                'estado' => EstadoPeriodo::Activo,
                'abierto_at' => now(),
            ])->save();

            EstadoAcademicoActualizado::dispatch($objetivo->id, null, 'periodo_activado');

            return $objetivo;
        });
    }

    /**
     * `POST /academico/periodos/{id}/cerrar`: `activo` → `cerrado`.
     * Exige que el periodo esté `activo` y todos sus lapsos estén `cerrado`.
     */
    public function cerrar(PeriodoEscolar $periodo, User $actor): PeriodoEscolar
    {
        return DB::transaction(function () use ($periodo, $actor) {
            $periodo = PeriodoEscolar::query()->whereKey($periodo->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado !== EstadoPeriodo::Activo) {
                $this->fallar('academico.periodo_no_activo_cerrar');
            }

            $lapsos = $periodo->lapsos()->lockForUpdate()->get();
            $sinCerrar = $lapsos->contains(fn (Lapso $l) => $l->estado !== EstadoLapso::Cerrado);

            if ($lapsos->count() < 3 || $sinCerrar) {
                $this->fallar('academico.periodo_lapsos_sin_cerrar');
            }

            $periodo->forceFill([
                'estado' => EstadoPeriodo::Cerrado,
                'cerrado_at' => now(),
                'cerrado_por' => $actor->id,
            ])->save();

            EstadoAcademicoActualizado::dispatch($periodo->id, null, 'periodo_cerrado');

            return $periodo;
        });
    }

    /**
     * Genera los 3 lapsos repartiendo el rango `[inicio, fin]` equitativamente.
     */
    private function crearLapsosIniciales(PeriodoEscolar $periodo, CarbonImmutable $inicio, CarbonImmutable $fin): void
    {
        $totalDias = (int) $inicio->diffInDays($fin);

        if ($totalDias < 2) {
            $medio = $inicio->addDay()->min($fin);
            $rangos = [
                1 => [$inicio, $inicio],
                2 => [$medio, $medio],
                3 => [$fin, $fin],
            ];
        } else {
            $diasInclusivos = $totalDias + 1;
            $base = intdiv($diasInclusivos, 3);
            $resto = $diasInclusivos % 3;
            $cursor = $inicio;
            $rangos = [];

            foreach ([1, 2, 3] as $numero) {
                $len = $base + (($numero - 1) < $resto ? 1 : 0);
                $lapsoFin = $numero === 3 ? $fin : $cursor->addDays($len - 1);
                $rangos[$numero] = [$cursor, $lapsoFin];
                $cursor = $lapsoFin->addDay();
            }
        }

        foreach (Lapso::NOMBRES_DEFECTO as $numero => $nombre) {
            [$lapsoInicio, $lapsoFin] = $rangos[$numero];

            $periodo->lapsos()->create([
                'numero' => $numero,
                'nombre' => $nombre,
                'fecha_inicio' => $lapsoInicio->toDateString(),
                'fecha_fin' => $lapsoFin->toDateString(),
                'estado' => EstadoLapso::Pendiente,
                'carga_abierta' => false,
            ]);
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
