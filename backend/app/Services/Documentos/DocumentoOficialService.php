<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EstadoInscripcion;
use App\Enums\Academico\NivelEducativo;
use App\Enums\Documentos\AmbitoPlantilla;
use App\Enums\Documentos\EstadoLoteDocumento;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Http\Resources\Documentos\DocumentoEmitidoResource;
use App\Jobs\Documentos\GenerarDocumentoOficial;
use App\Models\Academico\Inscripcion;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Documentos\DocumentoEmitido;
use App\Models\User;
use App\Models\Usuarios\Estudiante;
use App\Services\Documentos\Oficiales\ConstanciaEstudiosGenerator;
use App\Services\Documentos\Oficiales\NotasCertificadasGenerator;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Emisión, cola e historial de documentos oficiales `.docx` del MPPE
 * (Resumen Final, Notas Certificadas y Constancia de Estudios,
 * docs/fases/fase-4-documentos.md §5 y §7.4).
 */
class DocumentoOficialService
{
    public function __construct(
        private readonly PlantillaWordService $plantillas,
        private readonly NotasCertificadasGenerator $notasCertificadas,
        private readonly ConstanciaEstudiosGenerator $constancias,
    ) {}

    /**
     * @param  array<string, mixed>  $filtros
     * @return LengthAwarePaginator<int, DocumentoEmitido>
     */
    public function listar(array $filtros): LengthAwarePaginator
    {
        $perPage = min(100, max(1, (int) ($filtros['per_page'] ?? 20)));

        return DocumentoEmitido::query()
            ->with(DocumentoEmitidoResource::RELACIONES)
            ->when(isset($filtros['tipo']) && $filtros['tipo'] !== '', fn (Builder $q) => $q->where('tipo', $filtros['tipo']))
            ->when(isset($filtros['periodo_escolar_id']), fn (Builder $q) => $q->where('periodo_escolar_id', (int) $filtros['periodo_escolar_id']))
            ->when(isset($filtros['seccion_id']), fn (Builder $q) => $q->where('seccion_id', (int) $filtros['seccion_id']))
            ->when(isset($filtros['estudiante_id']), fn (Builder $q) => $q->where('estudiante_id', (int) $filtros['estudiante_id']))
            ->when(isset($filtros['estado']) && $filtros['estado'] !== '', fn (Builder $q) => $q->where('estado', $filtros['estado']))
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /** Encola la generación del Resumen Final `.docx` para una sección (cola `default`). */
    public function encolarResumenFinal(
        User $actor,
        Seccion $seccion,
        string $tipoEvaluacion = 'final',
        ?string $mesAno = null,
    ): DocumentoEmitido {
        $seccion->loadMissing(['grado.planEstudio', 'periodoEscolar']);

        $activas = Inscripcion::query()
            ->where('seccion_id', $seccion->id)
            ->where('estado', EstadoInscripcion::Activa)
            ->count();

        if ($activas === 0) {
            throw ValidationException::withMessages([
                'seccion_id' => [__('documentos.seccion_sin_inscripciones')],
            ]);
        }

        $ambito = $seccion->grado->planEstudio->nivel === NivelEducativo::Primaria
            ? AmbitoPlantilla::Primaria
            : AmbitoPlantilla::MediaTecnica;

        $plantilla = $this->plantillas->obtenerPorSlot(TipoDocumentoOficial::ResumenFinal, $ambito);
        $slug = Str::slug("resumen-final-{$seccion->grado->nombre}-{$seccion->letra}-{$seccion->periodoEscolar->nombre}");

        $doc = DB::transaction(function () use ($actor, $seccion, $plantilla, $tipoEvaluacion, $mesAno, $slug): DocumentoEmitido {
            $doc = DocumentoEmitido::query()->create([
                'tipo' => TipoDocumentoOficial::ResumenFinal,
                'plantilla_id' => $plantilla->id,
                'periodo_escolar_id' => $seccion->periodo_escolar_id,
                'seccion_id' => $seccion->id,
                'estado' => EstadoLoteDocumento::Pendiente,
                'nombre_descarga' => "{$slug}.docx",
                'parametros' => [
                    'tipo_evaluacion' => $tipoEvaluacion,
                    'mes_ano' => $mesAno !== null && trim($mesAno) !== '' ? trim($mesAno) : null,
                ],
                'emitido_por' => $actor->id,
            ]);

            GenerarDocumentoOficial::dispatch($doc->id)->afterCommit();

            return $doc;
        });

        return $doc->load(DocumentoEmitidoResource::RELACIONES);
    }

    /**
     * Genera al instante la Certificación de Calificaciones (Notas Certificadas)
     * `.docx` para un estudiante de Media Técnica.
     *
     * @param  list<int>|null  $periodoIds
     */
    public function emitirNotasCertificadas(
        User $actor,
        Estudiante $estudiante,
        ?array $periodoIds = null,
        ?string $lugarFecha = null,
    ): DocumentoEmitido {
        $plantilla = $this->plantillas->obtenerPorSlot(
            TipoDocumentoOficial::NotasCertificadas,
            AmbitoPlantilla::MediaTecnica,
        );

        $slug = Str::slug("notas-certificadas-{$estudiante->cedula}-{$estudiante->apellidos}-{$estudiante->nombres}");

        $doc = DocumentoEmitido::query()->create([
            'tipo' => TipoDocumentoOficial::NotasCertificadas,
            'plantilla_id' => $plantilla->id,
            'estudiante_id' => $estudiante->id,
            'estado' => EstadoLoteDocumento::Procesando,
            'nombre_descarga' => "{$slug}.docx",
            'parametros' => [
                'periodo_ids' => $periodoIds,
                'lugar_fecha' => $lugarFecha,
            ],
            'emitido_por' => $actor->id,
        ]);

        try {
            $ruta = $this->notasCertificadas->generar($doc, $estudiante, $plantilla, $periodoIds, $lugarFecha);

            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Completado,
                'archivo' => $ruta,
                'emitido_at' => now(),
                'error' => null,
            ])->save();
        } catch (ValidationException $e) {
            $doc->delete();
            throw $e;
        } catch (Throwable $e) {
            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Fallido,
                'error' => $e->getMessage(),
            ])->save();
            throw $e;
        }

        return $doc->fresh(DocumentoEmitidoResource::RELACIONES) ?? $doc;
    }

    /** Genera al instante la Constancia de Estudios `.docx` de un estudiante inscrito. */
    public function emitirConstanciaEstudios(
        User $actor,
        Estudiante $estudiante,
        PeriodoEscolar $periodo,
        ?string $destinatario = null,
        ?string $motivo = null,
        ?string $fechaEmision = null,
    ): DocumentoEmitido {
        $inscripcion = Inscripcion::query()
            ->where('estudiante_id', $estudiante->id)
            ->where('periodo_escolar_id', $periodo->id)
            ->where('estado', EstadoInscripcion::Activa)
            ->first();

        if ($inscripcion === null) {
            throw ValidationException::withMessages([
                'periodo_escolar_id' => [__('documentos.estudiante_sin_inscripcion_periodo')],
            ]);
        }

        $plantilla = $this->plantillas->obtenerPorSlot(
            TipoDocumentoOficial::ConstanciaEstudios,
            AmbitoPlantilla::General,
        );

        $slug = Str::slug("constancia-estudios-{$estudiante->cedula}-{$estudiante->apellidos}-{$periodo->nombre}");

        $doc = DocumentoEmitido::query()->create([
            'tipo' => TipoDocumentoOficial::ConstanciaEstudios,
            'plantilla_id' => $plantilla->id,
            'periodo_escolar_id' => $periodo->id,
            'seccion_id' => $inscripcion->seccion_id,
            'estudiante_id' => $estudiante->id,
            'estado' => EstadoLoteDocumento::Procesando,
            'nombre_descarga' => "{$slug}.docx",
            'parametros' => [
                'destinatario' => $destinatario,
                'motivo' => $motivo,
                'fecha_emision' => $fechaEmision,
            ],
            'emitido_por' => $actor->id,
        ]);

        try {
            $ruta = $this->constancias->generar($doc, $inscripcion, $plantilla, $destinatario, $motivo, $fechaEmision);

            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Completado,
                'archivo' => $ruta,
                'emitido_at' => now(),
                'error' => null,
            ])->save();
        } catch (Throwable $e) {
            $doc->forceFill([
                'estado' => EstadoLoteDocumento::Fallido,
                'error' => $e->getMessage(),
            ])->save();
            throw $e;
        }

        return $doc->fresh(DocumentoEmitidoResource::RELACIONES) ?? $doc;
    }
}
