<?php

namespace App\Services\Notas;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Academico\EstadoPeriodo;
use App\Enums\Notas\AccionHistorialNota;
use App\Enums\Notas\NotaLiteral;
use App\Enums\Notas\OrigenNota;
use App\Enums\Permission;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\Materia;
use App\Models\Academico\PensumMateria;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Notas\EvaluacionParcial;
use App\Models\Notas\NotaHistorial;
use App\Models\Notas\NotaLapso;
use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;

/**
 * Carga, consulta y corrección post-cierre de notas definitivas de lapso
 * (docs/fases/fase-3-notas.md §4.1).
 */
class NotaLapsoService
{
    /**
     * Valida que el lapso pertenezca al periodo de la sección y que la materia
     * pertenezca al pensum del grado; devuelve la escala de evaluación del plan.
     */
    public function validarContexto(Seccion $seccion, Materia $materia, Lapso $lapso): EscalaEvaluacion
    {
        if ($lapso->periodo_escolar_id !== $seccion->periodo_escolar_id) {
            $this->fallar('notas.lapso_otro_periodo');
        }

        $enPensum = PensumMateria::query()
            ->where('grado_id', $seccion->grado_id)
            ->where('materia_id', $materia->id)
            ->exists();

        if (! $enPensum) {
            $this->fallar('notas.materia_fuera_pensum');
        }

        $seccion->loadMissing(['periodoEscolar', 'grado.planEstudio']);

        return $seccion->grado->planEstudio->escala;
    }

    /**
     * `GET /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`:
     * planilla de carga con metadatos y filas ordenadas por número de lista.
     *
     * @return array<string, mixed>
     */
    public function planilla(User $actor, Seccion $seccion, Materia $materia, Lapso $lapso): array
    {
        $escala = $this->validarContexto($seccion, $materia, $lapso);

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with('estudiante')
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $notas = NotaLapso::query()
            ->whereIn('inscripcion_id', $inscripciones->pluck('id'))
            ->where('materia_id', $materia->id)
            ->where('lapso_id', $lapso->id)
            ->with('cargadaPor')
            ->get()
            ->keyBy('inscripcion_id');

        $puedeEditar = $seccion->periodoEscolar->estado !== EstadoPeriodo::Cerrado
            && $lapso->estado === EstadoLapso::Activo
            && (bool) $lapso->carga_abierta
            && $actor->can(Permission::NotasNotaUpdate->value);

        $puedeCorregir = $actor->can(Permission::NotasNotaCorregir->value);

        $filas = $inscripciones->map(function (Inscripcion $insc) use ($notas) {
            /** @var NotaLapso|null $nota */
            $nota = $notas->get($insc->id);

            return [
                'inscripcion_id' => $insc->id,
                'numero_lista' => $insc->numero_lista,
                'estudiante' => [
                    'id' => $insc->estudiante->id,
                    'cedula' => $insc->estudiante->cedula,
                    'nacionalidad' => $insc->estudiante->nacionalidad->value,
                    'nombres' => $insc->estudiante->nombres,
                    'apellidos' => $insc->estudiante->apellidos,
                ],
                'nota' => $nota !== null ? [
                    'id' => $nota->id,
                    'nota_numerica' => $nota->nota_numerica,
                    'nota_literal' => $nota->nota_literal?->value,
                    'descripcion' => $nota->descripcion,
                    'origen' => $nota->origen->value,
                    'cargada_por' => $nota->cargadaPor !== null ? [
                        'id' => $nota->cargadaPor->id,
                        'name' => $nota->cargadaPor->name,
                    ] : null,
                    'updated_at' => $nota->updated_at?->toJSON(),
                ] : null,
            ];
        })->values()->all();

        $tieneCuaderno = $escala === EscalaEvaluacion::Numerica
            && EvaluacionParcial::query()
                ->where('seccion_id', $seccion->id)
                ->where('materia_id', $materia->id)
                ->where('lapso_id', $lapso->id)
                ->exists();

        return [
            'seccion' => [
                'id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'grado' => $seccion->grado->nombre,
                'plan' => $seccion->grado->planEstudio->nombre,
                'nivel' => $seccion->grado->planEstudio->nivel->value,
                'escala' => $escala->value,
            ],
            'periodo_escolar' => [
                'id' => $seccion->periodoEscolar->id,
                'nombre' => $seccion->periodoEscolar->nombre,
                'estado' => $seccion->periodoEscolar->estado->value,
            ],
            'materia' => [
                'id' => $materia->id,
                'codigo' => $materia->codigo,
                'nombre' => $materia->nombre,
                'nombre_corto' => $materia->nombre_corto,
                'es_pasantia' => (bool) $materia->es_pasantia,
            ],
            'lapso' => [
                'id' => $lapso->id,
                'numero' => $lapso->numero,
                'nombre' => $lapso->nombre,
                'estado' => $lapso->estado->value,
                'carga_abierta' => (bool) $lapso->carga_abierta,
            ],
            'puede_editar' => $puedeEditar,
            'puede_corregir' => $puedeCorregir,
            'tiene_cuaderno' => $tieneCuaderno,
            'total_estudiantes' => count($filas),
            'total_cargadas' => $notas->count(),
            'estudiantes' => $filas,
        ];
    }

    /**
     * `PUT /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}`:
     * guarda en bloque las notas del lapso con carga abierta y registra
     * `notas_historial` solo para las filas que cambiaron.
     *
     * @param  list<array{inscripcion_id: int, nota_numerica?: int|null, nota_literal?: string|null, descripcion?: string|null}>  $filas
     * @return array{saved: int, unchanged: int}
     */
    public function guardarLote(
        User $actor,
        Seccion $seccion,
        Materia $materia,
        Lapso $lapso,
        array $filas,
        OrigenNota $origen = OrigenNota::Directa,
        AccionHistorialNota $accionCreate = AccionHistorialNota::Creada,
        AccionHistorialNota $accionUpdate = AccionHistorialNota::Actualizada,
    ): array {
        $escala = $this->validarContexto($seccion, $materia, $lapso);

        return DB::transaction(function () use (
            $actor,
            $seccion,
            $materia,
            $lapso,
            $filas,
            $escala,
            $origen,
            $accionCreate,
            $accionUpdate,
        ) {
            $periodo = PeriodoEscolar::query()->whereKey($seccion->periodo_escolar_id)->lockForUpdate()->firstOrFail();
            $lapsoLocked = Lapso::query()->whereKey($lapso->id)->lockForUpdate()->firstOrFail();

            if ($periodo->estado === EstadoPeriodo::Cerrado) {
                $this->fallar('notas.periodo_cerrado');
            }

            if ($lapsoLocked->estado !== EstadoLapso::Activo || ! $lapsoLocked->carga_abierta) {
                $this->fallar('notas.carga_cerrada');
            }

            $inscripcionIds = array_values(array_unique(array_map(fn ($f) => (int) $f['inscripcion_id'], $filas)));

            $validasIds = Inscripcion::query()
                ->where('seccion_id', $seccion->id)
                ->where('estado', EstadoInscripcion::Activa)
                ->whereIn('id', $inscripcionIds)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            if (count($validasIds) !== count($inscripcionIds)) {
                $this->fallar('notas.inscripcion_no_pertenece');
            }

            $existentes = NotaLapso::query()
                ->whereIn('inscripcion_id', $inscripcionIds)
                ->where('materia_id', $materia->id)
                ->where('lapso_id', $lapsoLocked->id)
                ->lockForUpdate()
                ->get()
                ->keyBy('inscripcion_id');

            $saved = 0;
            $unchanged = 0;

            foreach ($filas as $fila) {
                $inscripcionId = (int) $fila['inscripcion_id'];
                $normalizada = $this->normalizarSegunEscala($escala, $fila);

                /** @var NotaLapso|null $actual */
                $actual = $existentes->get($inscripcionId);

                if ($actual !== null) {
                    $anterior = $actual->snapshot();

                    if ($anterior === $normalizada) {
                        $unchanged++;

                        continue;
                    }

                    $actual->fill([
                        ...$normalizada,
                        'origen' => $origen,
                        'cargada_por' => $actor->id,
                    ])->save();

                    $this->registrarHistorial(
                        $actual,
                        $accionUpdate,
                        $anterior,
                        $actual->snapshot(),
                        null,
                        $actor,
                    );
                    $saved++;
                } else {
                    $nueva = NotaLapso::create([
                        'inscripcion_id' => $inscripcionId,
                        'materia_id' => $materia->id,
                        'lapso_id' => $lapsoLocked->id,
                        ...$normalizada,
                        'origen' => $origen,
                        'cargada_por' => $actor->id,
                    ]);

                    $this->registrarHistorial(
                        $nueva,
                        $accionCreate,
                        null,
                        $nueva->snapshot(),
                        null,
                        $actor,
                    );
                    $saved++;
                }
            }

            return ['saved' => $saved, 'unchanged' => $unchanged];
        });
    }

    /**
     * `PATCH /notas/lapso/{id}/corregir`: corrige una nota existente (incluso
     * con carga o lapso cerrados) dejando motivo obligatorio en `notas_historial`.
     *
     * @param  array{nota_numerica?: int|null, nota_literal?: string|null, descripcion?: string|null, motivo: string}  $datos
     */
    public function corregir(User $actor, NotaLapso $nota, array $datos): NotaLapso
    {
        return DB::transaction(function () use ($actor, $nota, $datos) {
            $nota = NotaLapso::query()
                ->with(['inscripcion.seccion.grado.planEstudio'])
                ->whereKey($nota->id)
                ->lockForUpdate()
                ->firstOrFail();

            $escala = $nota->inscripcion->seccion->grado->planEstudio->escala;
            $normalizada = $this->normalizarSegunEscala($escala, $datos);
            $anterior = $nota->snapshot();

            $nota->fill([
                ...$normalizada,
                'origen' => OrigenNota::Correccion,
                'cargada_por' => $actor->id,
            ])->save();

            $this->registrarHistorial(
                $nota,
                AccionHistorialNota::Corregida,
                $anterior,
                $nota->snapshot(),
                trim($datos['motivo']),
                $actor,
            );

            return $nota->load('cargadaPor');
        });
    }

    /**
     * `POST /notas/secciones/{seccionId}/materias/{materiaId}/lapsos/{lapsoId}/corregir`:
     * permite a `notas.nota.corregir` cargar o corregir una nota post-cierre
     * incluso cuando el registro no existía previamente en `notas_lapso`.
     *
     * @param  array{inscripcion_id: int, nota_numerica?: int|null, nota_literal?: string|null, descripcion?: string|null, motivo: string}  $datos
     */
    public function corregirEnPlanilla(
        User $actor,
        Seccion $seccion,
        Materia $materia,
        Lapso $lapso,
        array $datos,
    ): NotaLapso {
        $escala = $this->validarContexto($seccion, $materia, $lapso);

        return DB::transaction(function () use ($actor, $seccion, $materia, $lapso, $escala, $datos) {
            $inscripcionId = (int) $datos['inscripcion_id'];

            $pertenece = Inscripcion::query()
                ->where('id', $inscripcionId)
                ->where('seccion_id', $seccion->id)
                ->exists();

            if (! $pertenece) {
                $this->fallar('notas.inscripcion_no_pertenece');
            }

            $normalizada = $this->normalizarSegunEscala($escala, $datos);
            $motivo = trim($datos['motivo']);

            $nota = NotaLapso::query()
                ->where('inscripcion_id', $inscripcionId)
                ->where('materia_id', $materia->id)
                ->where('lapso_id', $lapso->id)
                ->lockForUpdate()
                ->first();

            if ($nota !== null) {
                $anterior = $nota->snapshot();
                $nota->fill([
                    ...$normalizada,
                    'origen' => OrigenNota::Correccion,
                    'cargada_por' => $actor->id,
                ])->save();
            } else {
                $anterior = null;
                $nota = NotaLapso::create([
                    'inscripcion_id' => $inscripcionId,
                    'materia_id' => $materia->id,
                    'lapso_id' => $lapso->id,
                    ...$normalizada,
                    'origen' => OrigenNota::Correccion,
                    'cargada_por' => $actor->id,
                ]);
            }

            $this->registrarHistorial(
                $nota,
                AccionHistorialNota::Corregida,
                $anterior,
                $nota->snapshot(),
                $motivo,
                $actor,
            );

            return $nota->load('cargadaPor');
        });
    }

    /**
     * Valida y normaliza `{nota_numerica, nota_literal, descripcion}` según la
     * escala oficial del plan (Media Técnica vs Primaria).
     *
     * @param  array{nota_numerica?: int|null, nota_literal?: string|null, descripcion?: string|null}  $datos
     * @return array{nota_numerica: int|null, nota_literal: string|null, descripcion: string|null}
     */
    private function normalizarSegunEscala(EscalaEvaluacion $escala, array $datos): array
    {
        $notaNumerica = isset($datos['nota_numerica']) && $datos['nota_numerica'] !== ''
            ? (int) $datos['nota_numerica']
            : null;
        $notaLiteral = isset($datos['nota_literal']) && $datos['nota_literal'] !== ''
            ? strtoupper(trim((string) $datos['nota_literal']))
            : null;
        $descripcion = isset($datos['descripcion']) ? trim((string) $datos['descripcion']) : '';
        $descripcion = $descripcion === '' ? null : $descripcion;

        if ($escala === EscalaEvaluacion::Numerica) {
            if ($notaLiteral !== null) {
                $this->fallar('notas.nota_literal_prohibida');
            }
            if ($notaNumerica === null || $notaNumerica < CalculadorDefinitiva::NOTA_MINIMA || $notaNumerica > CalculadorDefinitiva::NOTA_MAXIMA) {
                $this->fallar('notas.nota_numerica_requerida');
            }

            return [
                'nota_numerica' => $notaNumerica,
                'nota_literal' => null,
                'descripcion' => $descripcion,
            ];
        }

        if ($notaNumerica !== null) {
            $this->fallar('notas.nota_numerica_prohibida');
        }
        if ($notaLiteral === null || NotaLiteral::tryFrom($notaLiteral) === null || $descripcion === null) {
            $this->fallar('notas.nota_literal_requerida');
        }

        return [
            'nota_numerica' => null,
            'nota_literal' => $notaLiteral,
            'descripcion' => $descripcion,
        ];
    }

    /**
     * @param  array<string, mixed>|null  $anterior
     * @param  array<string, mixed>  $nuevo
     */
    private function registrarHistorial(
        NotaLapso $nota,
        AccionHistorialNota $accion,
        ?array $anterior,
        array $nuevo,
        ?string $motivo,
        User $actor,
    ): void {
        NotaHistorial::create([
            'entidad_tipo' => NotaHistorial::TIPO_NOTA_LAPSO,
            'entidad_id' => $nota->id,
            'inscripcion_id' => $nota->inscripcion_id,
            'materia_id' => $nota->materia_id,
            'lapso_id' => $nota->lapso_id,
            'accion' => $accion,
            'valor_anterior' => $anterior,
            'valor_nuevo' => $nuevo,
            'motivo' => $motivo,
            'actor_id' => $actor->id,
        ]);
    }

    private function fallar(string $msg, int $status = 422): never
    {
        throw new HttpResponseException(response()->json([
            'status' => $status,
            'msg' => __($msg),
        ], $status));
    }
}
