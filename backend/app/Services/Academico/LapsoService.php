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
 * Ciclo de vida de los lapsos de un periodo escolar
 * (docs/fases/fase-2-academico.md §2.2 y §4.1).
 *
 * Toda operación bloquea primero el `PeriodoEscolar` padre (`lockForUpdate`)
 * para serializar cambios entre los 3 lapsos del mismo periodo.
 */
class LapsoService
{
    /**
     * `PATCH /academico/lapsos/{id}`: edita nombre y/o fechas de un lapso.
     * 422 si el lapso está `cerrado`, si `fecha_fin < fecha_inicio` o si las
     * fechas salen del rango del periodo escolar.
     *
     * @param  array{nombre?: string, fecha_inicio?: string, fecha_fin?: string}  $datos
     */
    public function actualizar(Lapso $lapso, array $datos): Lapso
    {
        return DB::transaction(function () use ($lapso, $datos) {
            [$periodo, $lapso] = $this->bloquearConPeriodo($lapso);

            if ($lapso->estado === EstadoLapso::Cerrado || $periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('academico.lapso_cerrado_no_editable');
            }

            $inicio = isset($datos['fecha_inicio'])
                ? CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_inicio'])->startOfDay()
                : CarbonImmutable::parse($lapso->fecha_inicio)->startOfDay();
            $fin = isset($datos['fecha_fin'])
                ? CarbonImmutable::createFromFormat('Y-m-d', $datos['fecha_fin'])->startOfDay()
                : CarbonImmutable::parse($lapso->fecha_fin)->startOfDay();

            if ($fin->lt($inicio)) {
                $this->fallar('academico.lapso_fechas_invalidas');
            }

            $periodoInicio = CarbonImmutable::parse($periodo->fecha_inicio)->startOfDay();
            $periodoFin = CarbonImmutable::parse($periodo->fecha_fin)->startOfDay();

            if ($inicio->lt($periodoInicio) || $fin->gt($periodoFin)) {
                $this->fallar('academico.lapso_fechas_fuera_periodo');
            }

            if ($datos !== []) {
                $lapso->fill($datos)->save();
            }

            return $lapso;
        });
    }

    /**
     * `POST /academico/lapsos/{id}/activar`: `pendiente` → `activo`.
     * Exige periodo `activo`, lapso `pendiente`, ningún otro lapso `activo` y
     * lapso anterior (`numero - 1`) `cerrado` si `numero > 1`. Arranca con
     * `carga_abierta = false`.
     */
    public function activar(Lapso $lapso): Lapso
    {
        return DB::transaction(function () use ($lapso) {
            [$periodo, $lapso] = $this->bloquearConPeriodo($lapso);

            if ($periodo->estado !== EstadoPeriodo::Activo) {
                $this->fallar('academico.lapso_periodo_no_activo');
            }

            if ($lapso->estado !== EstadoLapso::Pendiente) {
                $this->fallar('academico.lapso_no_pendiente_activar');
            }

            $lapsos = $periodo->lapsos()->lockForUpdate()->get()->keyBy('numero');

            $hayOtroActivo = $lapsos->contains(
                fn (Lapso $l) => $l->estado === EstadoLapso::Activo && $l->id !== $lapso->id
            );
            if ($hayOtroActivo) {
                $this->fallar('academico.lapso_ya_hay_activo');
            }

            if ($lapso->numero > 1) {
                $anterior = $lapsos->get($lapso->numero - 1);
                if ($anterior === null || $anterior->estado !== EstadoLapso::Cerrado) {
                    $this->fallar('academico.lapso_anterior_sin_cerrar');
                }
            }

            $lapso->forceFill([
                'estado' => EstadoLapso::Activo,
                'carga_abierta' => false,
                'activado_at' => now(),
            ])->save();

            EstadoAcademicoActualizado::dispatch($lapso->periodo_escolar_id, $lapso->id, 'lapso_activado');

            return $lapso;
        });
    }

    /**
     * `POST /academico/lapsos/{id}/abrir-carga`: exige `estado = activo` y
     * `carga_abierta = false`.
     */
    public function abrirCarga(Lapso $lapso): Lapso
    {
        return DB::transaction(function () use ($lapso) {
            [, $lapso] = $this->bloquearConPeriodo($lapso);

            if ($lapso->estado !== EstadoLapso::Activo) {
                $this->fallar('academico.lapso_no_activo_abrir_carga');
            }

            if ($lapso->carga_abierta) {
                $this->fallar('academico.lapso_carga_ya_abierta');
            }

            $lapso->forceFill(['carga_abierta' => true])->save();

            EstadoAcademicoActualizado::dispatch($lapso->periodo_escolar_id, $lapso->id, 'carga_abierta');

            return $lapso;
        });
    }

    /**
     * `POST /academico/lapsos/{id}/cerrar-carga`: exige `estado = activo` y
     * `carga_abierta = true` (reversible mientras el lapso siga activo).
     */
    public function cerrarCarga(Lapso $lapso): Lapso
    {
        return DB::transaction(function () use ($lapso) {
            [, $lapso] = $this->bloquearConPeriodo($lapso);

            if ($lapso->estado !== EstadoLapso::Activo) {
                $this->fallar('academico.lapso_no_activo_cerrar_carga');
            }

            if (! $lapso->carga_abierta) {
                $this->fallar('academico.lapso_carga_ya_cerrada');
            }

            $lapso->forceFill(['carga_abierta' => false])->save();

            EstadoAcademicoActualizado::dispatch($lapso->periodo_escolar_id, $lapso->id, 'carga_cerrada');

            return $lapso;
        });
    }

    /**
     * `POST /academico/lapsos/{id}/cerrar`: `activo` → `cerrado`.
     * Fuerza `carga_abierta = false` y registra `cerrado_at` y `cerrado_por`.
     */
    public function cerrar(Lapso $lapso, User $actor): Lapso
    {
        return DB::transaction(function () use ($lapso, $actor) {
            [, $lapso] = $this->bloquearConPeriodo($lapso);

            if ($lapso->estado !== EstadoLapso::Activo) {
                $this->fallar('academico.lapso_no_activo_cerrar');
            }

            $lapso->forceFill([
                'estado' => EstadoLapso::Cerrado,
                'carga_abierta' => false,
                'cerrado_at' => now(),
                'cerrado_por' => $actor->id,
            ])->save();

            EstadoAcademicoActualizado::dispatch($lapso->periodo_escolar_id, $lapso->id, 'lapso_cerrado');

            return $lapso;
        });
    }

    /** @return array{0: PeriodoEscolar, 1: Lapso} */
    private function bloquearConPeriodo(Lapso $lapso): array
    {
        $periodo = PeriodoEscolar::query()->whereKey($lapso->periodo_escolar_id)->lockForUpdate()->firstOrFail();
        $lapsoBloqueado = Lapso::query()->whereKey($lapso->id)->lockForUpdate()->firstOrFail();

        return [$periodo, $lapsoBloqueado];
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
