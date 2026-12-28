<?php

namespace App\Services\Notas\Cierre;

use App\Enums\Academico\EstadoMateriaPendiente;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Models\Academico\MateriaPendiente;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Notas\EvaluacionPendiente;
use App\Models\Notas\NotaHistorial;
use App\Models\User;
use App\Services\Notas\CalculadorDefinitiva;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Registro de momentos (`1..4`) de evaluación de materias pendientes
 * en Media Técnica (`docs/fases/fase-3-notas.md §4.3`).
 */
class EvaluacionPendienteService
{
    /**
     * `POST /notas/materias-pendientes/{id}/evaluaciones`:
     * registra un momento (`1..4`) de una materia pendiente y actualiza su estado
     * automáticamente si aprueba (`≥ 10`) o reprueba el 4.º momento (`< 10`).
     *
     * @param  array{momento: int, nota_numerica: int, fecha?: string|null, observaciones?: string|null}  $datos
     * @return array{evaluacion: EvaluacionPendiente, materia_pendiente: MateriaPendiente}
     */
    public function registrar(
        User $actor,
        MateriaPendiente $pendiente,
        array $datos,
    ): array {
        return DB::transaction(function () use ($actor, $pendiente, $datos) {
            $pendiente = MateriaPendiente::query()
                ->with(['inscripcion.periodoEscolar'])
                ->whereKey($pendiente->id)
                ->lockForUpdate()
                ->firstOrFail();

            $periodo = PeriodoEscolar::query()->whereKey($pendiente->inscripcion->periodo_escolar_id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('notas.periodo_cerrado');
            }

            if ($pendiente->estado === EstadoMateriaPendiente::Aprobada) {
                $this->fallar('notas.pendiente_ya_aprobada');
            }

            $momento = (int) $datos['momento'];
            $yaExiste = EvaluacionPendiente::query()
                ->where('materia_pendiente_id', $pendiente->id)
                ->where('momento', $momento)
                ->exists();

            if ($yaExiste) {
                $this->fallar('notas.pendiente_momento_duplicado');
            }

            $nota = (int) $datos['nota_numerica'];
            $fecha = $datos['fecha'] ?? now(config('app.school_timezone'))->toDateString();
            $obs = isset($datos['observaciones']) ? trim((string) $datos['observaciones']) : '';
            $obs = $obs === '' ? null : $obs;

            $evaluacion = EvaluacionPendiente::create([
                'materia_pendiente_id' => $pendiente->id,
                'momento' => $momento,
                'nota_numerica' => $nota,
                'fecha' => $fecha,
                'observaciones' => $obs,
                'registrada_por' => $actor->id,
            ]);

            if ($nota >= CalculadorDefinitiva::NOTA_MINIMA_APROBATORIA) {
                $pendiente->forceFill([
                    'estado' => EstadoMateriaPendiente::Aprobada,
                    'resuelta_at' => now(),
                ])->save();
            } elseif ($momento === 4) {
                $pendiente->forceFill([
                    'estado' => EstadoMateriaPendiente::Reprobada,
                    'resuelta_at' => now(),
                ])->save();
            }

            NotaHistorial::create([
                'entidad_tipo' => NotaHistorial::TIPO_EVALUACION_PENDIENTE,
                'entidad_id' => $evaluacion->id,
                'inscripcion_id' => $pendiente->inscripcion_id,
                'materia_id' => $pendiente->materia_id,
                'lapso_id' => null,
                'accion' => AccionHistorialNota::Creada,
                'valor_anterior' => null,
                'valor_nuevo' => $evaluacion->snapshot(),
                'motivo' => null,
                'actor_id' => $actor->id,
            ]);

            return [
                'evaluacion' => $evaluacion,
                'materia_pendiente' => $pendiente->refresh(),
            ];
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
