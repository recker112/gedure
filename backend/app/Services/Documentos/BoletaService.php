<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\EstadoLapso;
use App\Enums\Documentos\EstadoBoleta;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Permission;
use App\Http\Resources\Documentos\BoletaLoteResource;
use App\Http\Resources\Documentos\BoletaResource;
use App\Jobs\Documentos\GenerarBoletasSeccion;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\Lapso;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\Documentos\BoletaLote;
use App\Models\User;
use App\Notifications\Documentos\BoletaPublicadaNotification;
use App\Services\Finanzas\MorosidadService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use ZipArchive;

/**
 * Orquestación de boletas PDF acumulativas: resumen de sección, lotes en cola
 * (por sección o periodo escolar), publicación y empaquetado ZIP
 * (docs/fases/fase-4-documentos.md §4.1 y §7.2).
 */
class BoletaService
{
    public function __construct(
        private readonly BoletaDataBuilder $builder,
        private readonly GeneradorBoletaPdf $generador,
        private readonly MorosidadService $morosidad,
    ) {}

    /**
     * Resumen completo de boletas para una sección: lapsos del periodo, lapso
     * sugerido, último lote, contadores y estado por estudiante (sin N+1).
     *
     * @return array<string, mixed>
     */
    public function resumenSeccion(Seccion $seccion): array
    {
        $seccion->loadMissing([
            'periodoEscolar.lapsos',
            'grado.planEstudio',
            'grado.pensum.materia',
            'docenteGuia:id,name',
        ]);

        $lapsos = $seccion->periodoEscolar->lapsos->sortBy('numero')->values();
        $lapsosPorNumero = $lapsos->keyBy('numero');
        $materiasPensum = $seccion->grado->pensum->sortBy('orden')->values();

        $lapsoSugerido = $this->determinarLapsoSugerido($lapsos);

        $loteActivo = BoletaLote::query()
            ->where('seccion_id', $seccion->id)
            ->with(BoletaLoteResource::RELACIONES)
            ->orderByDesc('id')
            ->first();

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with([
                'estudiante',
                'boleta.generadaPor:id,name',
                'boleta.publicadaPor:id,name',
                'notasLapso',
                'revisionesFinales',
                'materiasPendientes.evaluaciones',
                'calificacionFinalPrimaria',
            ])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $bloqueados = $this->morosidad->bloqueadosParaEstudiantes($inscripciones->pluck('estudiante_id')->all());

        $generadas = 0;
        $publicadas = 0;
        $desactualizadas = 0;

        $filas = $inscripciones->map(function (Inscripcion $insc) use (
            $seccion,
            $lapsosPorNumero,
            $materiasPensum,
            $bloqueados,
            &$generadas,
            &$publicadas,
            &$desactualizadas,
        ): array {
            $insc->setRelation('seccion', $seccion);
            $boleta = $insc->boleta;
            $boletaData = null;

            if ($boleta !== null) {
                $generadas++;
                if ($boleta->estaPublicada()) {
                    $publicadas++;
                }

                $hashActual = $this->builder->calcularHash(
                    $insc,
                    $boleta->lapso_hasta,
                    $lapsosPorNumero,
                    $materiasPensum,
                    $insc->notasLapso,
                    $insc->revisionesFinales,
                    $boleta->observacion,
                );

                $desactualizada = $hashActual !== $boleta->hash_datos || ! $boleta->existeArchivo();
                if ($desactualizada) {
                    $desactualizadas++;
                }

                $boleta->setAttribute('desactualizada', $desactualizada);
                $boletaData = BoletaResource::make($boleta)->resolve();
            }

            return [
                'inscripcion_id' => $insc->id,
                'numero_lista' => $insc->numero_lista,
                'estudiante' => [
                    'id' => $insc->estudiante->id,
                    'cedula' => $insc->estudiante->cedula,
                    'nacionalidad' => $insc->estudiante->nacionalidad?->value,
                    'nombres' => $insc->estudiante->nombres,
                    'apellidos' => $insc->estudiante->apellidos,
                    'nombre_completo' => $insc->estudiante->nombreCompleto(),
                ],
                'boleta' => $boletaData,
                'retenida_morosidad' => (bool) ($bloqueados[$insc->estudiante_id] ?? false),
            ];
        })->values()->all();

        return [
            'seccion' => [
                'id' => $seccion->id,
                'letra' => $seccion->letra,
                'codigo' => $seccion->codigo,
                'grado' => $seccion->grado->nombre,
                'plan' => $seccion->grado->planEstudio->nombre,
                'escala' => $seccion->grado->planEstudio->escala->value,
                'periodo_escolar_id' => $seccion->periodo_escolar_id,
                'periodo_nombre' => $seccion->periodoEscolar->nombre,
                'docente_guia' => $seccion->docenteGuia?->name,
            ],
            'lapsos' => $lapsos->map(fn ($l) => [
                'id' => $l->id,
                'numero' => $l->numero,
                'estado' => $l->estado->value,
                'carga_abierta' => (bool) $l->carga_abierta,
            ])->all(),
            'lapso_sugerido' => $lapsoSugerido,
            'lote_activo' => $loteActivo ? BoletaLoteResource::make($loteActivo)->resolve() : null,
            'resumen' => [
                'total_estudiantes' => count($filas),
                'generadas' => $generadas,
                'publicadas' => $publicadas,
                'desactualizadas' => $desactualizadas,
            ],
            'estudiantes' => $filas,
        ];
    }

    /** Encola la generación masiva de boletas PDF para una sección. */
    public function encolarLoteSeccion(
        User $actor,
        Seccion $seccion,
        int $lapsoHasta,
        ?string $observacion = null,
        bool $publicarAlTerminar = false,
    ): BoletaLote {
        $this->verificarPermisoPublicarSiAplica($actor, $publicarAlTerminar);

        $totalActivas = Inscripcion::query()
            ->where('seccion_id', $seccion->id)
            ->where('estado', EstadoInscripcion::Activa)
            ->count();

        if ($totalActivas === 0) {
            throw ValidationException::withMessages([
                'seccion' => [__('documentos.seccion_sin_inscripciones')],
            ]);
        }

        if ($this->tieneLoteEnCurso($seccion->id)) {
            abort(response()->json([
                'status' => 409,
                'msg' => __('documentos.lote_ya_en_curso'),
            ], 409));
        }

        $lote = DB::transaction(function () use ($actor, $seccion, $lapsoHasta, $observacion, $publicarAlTerminar, $totalActivas): BoletaLote {
            $lote = BoletaLote::query()->create([
                'seccion_id' => $seccion->id,
                'periodo_escolar_id' => $seccion->periodo_escolar_id,
                'lapso_hasta' => $lapsoHasta,
                'estado' => EstadoLoteDocumento::Pendiente,
                'publicar_al_terminar' => $publicarAlTerminar,
                'observacion' => $observacion !== null && trim($observacion) !== '' ? trim($observacion) : null,
                'total' => $totalActivas,
                'procesadas' => 0,
                'fallidas' => 0,
                'solicitado_por' => $actor->id,
            ]);

            GenerarBoletasSeccion::dispatch($lote->id)->afterCommit();

            return $lote;
        });

        return $lote->load(BoletaLoteResource::RELACIONES);
    }

    /**
     * Encola un `BoletaLote` por cada sección con inscripciones activas del
     * periodo escolar, omitiendo las secciones que ya tienen un lote en curso.
     *
     * @return array{creados: int, omitidos: int, lotes: list<BoletaLote>}
     */
    public function encolarLotesPeriodo(
        User $actor,
        PeriodoEscolar $periodo,
        int $lapsoHasta,
        ?string $observacion = null,
        bool $publicarAlTerminar = false,
    ): array {
        $this->verificarPermisoPublicarSiAplica($actor, $publicarAlTerminar);

        $secciones = Seccion::query()
            ->where('periodo_escolar_id', $periodo->id)
            ->whereHas('inscripciones', fn ($q) => $q->where('estado', EstadoInscripcion::Activa))
            ->withCount([
                'inscripciones as activas_count' => fn ($q) => $q->where('estado', EstadoInscripcion::Activa),
            ])
            ->orderBy('id')
            ->get();

        if ($secciones->isEmpty()) {
            throw ValidationException::withMessages([
                'periodo' => [__('documentos.periodo_sin_inscripciones')],
            ]);
        }

        $obsLimpia = $observacion !== null && trim($observacion) !== '' ? trim($observacion) : null;
        $lotes = [];
        $omitidos = 0;

        DB::transaction(function () use ($actor, $secciones, $lapsoHasta, $obsLimpia, $publicarAlTerminar, &$lotes, &$omitidos): void {
            foreach ($secciones as $seccion) {
                if ($this->tieneLoteEnCurso($seccion->id)) {
                    $omitidos++;

                    continue;
                }

                $lote = BoletaLote::query()->create([
                    'seccion_id' => $seccion->id,
                    'periodo_escolar_id' => $seccion->periodo_escolar_id,
                    'lapso_hasta' => $lapsoHasta,
                    'estado' => EstadoLoteDocumento::Pendiente,
                    'publicar_al_terminar' => $publicarAlTerminar,
                    'observacion' => $obsLimpia,
                    'total' => (int) $seccion->activas_count,
                    'procesadas' => 0,
                    'fallidas' => 0,
                    'solicitado_por' => $actor->id,
                ]);

                GenerarBoletasSeccion::dispatch($lote->id)->afterCommit();
                $lotes[] = $lote->load(BoletaLoteResource::RELACIONES);
            }
        });

        return [
            'creados' => count($lotes),
            'omitidos' => $omitidos,
            'lotes' => $lotes,
        ];
    }

    /** Genera o actualiza de forma inmediata la boleta de un estudiante. */
    public function generarIndividual(
        User $actor,
        Inscripcion $inscripcion,
        int $lapsoHasta,
        ?string $observacion = null,
    ): Boleta {
        $boleta = $this->generador->generar($inscripcion, $lapsoHasta, $actor, $observacion);
        $boleta->load(BoletaResource::RELACIONES);
        $boleta->setAttribute('desactualizada', false);

        return $boleta;
    }

    /** Publica todas las boletas generadas de una sección. */
    public function publicarSeccion(User $actor, Seccion $seccion): int
    {
        return $this->publicarPorConsulta(
            $actor,
            Boleta::query()
                ->where('seccion_id', $seccion->id)
                ->where('estado', '!=', EstadoBoleta::Publicada->value),
        );
    }

    /** Devuelve a `borrador` todas las boletas publicadas de una sección. */
    public function despublicarSeccion(Seccion $seccion): int
    {
        return Boleta::query()
            ->where('seccion_id', $seccion->id)
            ->where('estado', EstadoBoleta::Publicada->value)
            ->update([
                'estado' => EstadoBoleta::Borrador->value,
                'publicada_por' => null,
                'publicada_at' => null,
                'updated_at' => now(),
            ]);
    }

    /** Publica todas las boletas generadas de un periodo escolar. */
    public function publicarPeriodo(User $actor, PeriodoEscolar $periodo): int
    {
        return $this->publicarPorConsulta(
            $actor,
            Boleta::query()
                ->where('periodo_escolar_id', $periodo->id)
                ->where('estado', '!=', EstadoBoleta::Publicada->value),
        );
    }

    /** Devuelve a `borrador` todas las boletas publicadas de un periodo escolar. */
    public function despublicarPeriodo(PeriodoEscolar $periodo): int
    {
        return Boleta::query()
            ->where('periodo_escolar_id', $periodo->id)
            ->where('estado', EstadoBoleta::Publicada->value)
            ->update([
                'estado' => EstadoBoleta::Borrador->value,
                'publicada_por' => null,
                'publicada_at' => null,
                'updated_at' => now(),
            ]);
    }

    public function publicarBoleta(User $actor, Boleta $boleta): Boleta
    {
        $estabaPublicada = $boleta->estaPublicada();

        $boleta->forceFill([
            'estado' => EstadoBoleta::Publicada,
            'publicada_por' => $actor->id,
            'publicada_at' => now(),
        ])->save();

        if (! $estabaPublicada) {
            $this->notificarBoletasPublicadas([$boleta->id]);
        }

        return $boleta->fresh(BoletaResource::RELACIONES) ?? $boleta;
    }

    /**
     * Publica las boletas seleccionadas y notifica una vez por
     * `(representante, estudiante)` activo solo para las que estaban en borrador.
     */
    private function publicarPorConsulta(User $actor, $query): int
    {
        $ids = (clone $query)->pluck('id')->all();
        if ($ids === []) {
            return 0;
        }

        $actualizadas = Boleta::query()
            ->whereIn('id', $ids)
            ->update([
                'estado' => EstadoBoleta::Publicada->value,
                'publicada_por' => $actor->id,
                'publicada_at' => now(),
                'updated_at' => now(),
            ]);

        if ($actualizadas > 0) {
            $this->notificarBoletasPublicadas($ids);
        }

        return $actualizadas;
    }

    /** @param list<int> $boletaIds */
    private function notificarBoletasPublicadas(array $boletaIds): void
    {
        $boletas = Boleta::query()
            ->whereIn('id', $boletaIds)
            ->with([
                'inscripcion.estudiante.representantes',
                'periodoEscolar:id,nombre',
            ])
            ->get();

        $enviados = [];
        foreach ($boletas as $boleta) {
            $estudiante = $boleta->inscripcion?->estudiante;
            if ($estudiante === null) {
                continue;
            }

            $periodoNombre = (string) ($boleta->periodoEscolar?->nombre ?? '');
            $estudianteNombre = $estudiante->nombreCompleto();

            foreach ($estudiante->representantes as $rep) {
                if ($rep->trashed() || $rep->isSuspended()) {
                    continue;
                }

                $clave = "{$rep->id}:{$estudiante->id}";
                if (isset($enviados[$clave])) {
                    continue;
                }
                $enviados[$clave] = true;

                $rep->notify(new BoletaPublicadaNotification(
                    boletaId: $boleta->id,
                    estudianteId: $estudiante->id,
                    estudianteNombre: $estudianteNombre,
                    periodoNombre: $periodoNombre,
                    lapsoHasta: (int) $boleta->lapso_hasta,
                ));
            }
        }
    }

    public function despublicarBoleta(Boleta $boleta): Boleta
    {
        $boleta->forceFill([
            'estado' => EstadoBoleta::Borrador,
            'publicada_por' => null,
            'publicada_at' => null,
        ])->save();

        return $boleta->fresh(BoletaResource::RELACIONES) ?? $boleta;
    }

    /**
     * Empaqueta en un ZIP temporal las boletas ya generadas en disco de la
     * sección, ordenadas por número de lista (sin renderizar ningún PDF).
     *
     * @return array{ruta: string, nombre: string}
     */
    public function construirZipSeccion(Seccion $seccion): array
    {
        $seccion->loadMissing(['grado', 'periodoEscolar']);

        $inscripciones = Inscripcion::query()
            ->select('inscripciones.*')
            ->join('estudiantes', 'estudiantes.id', '=', 'inscripciones.estudiante_id')
            ->where('inscripciones.seccion_id', $seccion->id)
            ->where('inscripciones.estado', EstadoInscripcion::Activa)
            ->with(['estudiante', 'boleta'])
            ->orderByRaw('inscripciones.numero_lista IS NULL')
            ->orderBy('inscripciones.numero_lista')
            ->orderBy('estudiantes.apellidos')
            ->orderBy('estudiantes.nombres')
            ->get();

        $archivos = [];
        foreach ($inscripciones as $idx => $insc) {
            $boleta = $insc->boleta;
            if ($boleta === null || ! $boleta->existeArchivo()) {
                continue;
            }

            $orden = str_pad((string) ($insc->numero_lista ?? ($idx + 1)), 2, '0', STR_PAD_LEFT);
            $slugNombre = Str::slug($insc->estudiante->apellidos.'-'.$insc->estudiante->nombres);
            $archivos[] = [
                'entrada' => "{$orden}_{$insc->estudiante->cedula}_{$slugNombre}.pdf",
                'ruta' => Storage::disk('local')->path($boleta->archivo),
            ];
        }

        if ($archivos === []) {
            throw ValidationException::withMessages([
                'seccion' => [__('documentos.seccion_sin_boletas_zip')],
            ]);
        }

        $rutaZip = tempnam(sys_get_temp_dir(), 'gedure_boletas_');
        if ($rutaZip === false) {
            throw new \RuntimeException('No se pudo crear el archivo temporal ZIP.');
        }

        $zip = new ZipArchive;
        if ($zip->open($rutaZip, ZipArchive::OVERWRITE | ZipArchive::CREATE) !== true) {
            @unlink($rutaZip);
            throw new \RuntimeException('No se pudo inicializar el archivo ZIP.');
        }

        foreach ($archivos as $item) {
            $zip->addFile($item['ruta'], $item['entrada']);
        }
        $zip->close();

        $slug = Str::slug("boletas-{$seccion->grado->nombre}-{$seccion->letra}-{$seccion->periodoEscolar->nombre}");

        return [
            'ruta' => $rutaZip,
            'nombre' => "{$slug}.zip",
        ];
    }

    /** Nombre de descarga amigable para una boleta individual PDF. */
    public function nombreDescarga(Boleta $boleta): string
    {
        $boleta->loadMissing(['inscripcion.estudiante', 'periodoEscolar']);
        $est = $boleta->inscripcion->estudiante;
        $slug = Str::slug("boleta-{$est->cedula}-{$est->apellidos}-{$est->nombres}-{$boleta->periodoEscolar->nombre}");

        return "{$slug}.pdf";
    }

    private function tieneLoteEnCurso(int $seccionId): bool
    {
        return BoletaLote::query()
            ->where('seccion_id', $seccionId)
            ->whereIn('estado', [EstadoLoteDocumento::Pendiente->value, EstadoLoteDocumento::Procesando->value])
            ->exists();
    }

    private function verificarPermisoPublicarSiAplica(User $actor, bool $publicarAlTerminar): void
    {
        if ($publicarAlTerminar && ! $actor->can(Permission::DocumentosBoletaPublicar->value)) {
            throw new AuthorizationException(__('permission.forbidden'));
        }
    }

    /** @param Collection<int, Lapso> $lapsos */
    private function determinarLapsoSugerido($lapsos): int
    {
        $ultimoCerrado = $lapsos
            ->filter(fn ($l) => $l->estado === EstadoLapso::Cerrado)
            ->max('numero');

        if ($ultimoCerrado !== null) {
            return (int) $ultimoCerrado;
        }

        $activo = $lapsos->firstWhere('estado', EstadoLapso::Activo);

        return $activo !== null ? (int) $activo->numero : 1;
    }
}
