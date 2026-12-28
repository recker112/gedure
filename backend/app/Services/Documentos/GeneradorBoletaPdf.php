<?php

namespace App\Services\Documentos;

use App\Enums\Academico\EscalaEvaluacion;
use App\Enums\Documentos\EstadoBoleta;
use App\Models\Academico\Inscripcion;
use App\Models\Documentos\Boleta;
use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\User;
use App\Notifications\Documentos\BoletaPublicadaNotification;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;

/**
 * Renderiza y persiste el PDF de una boleta escolar acumulativa en el disco
 * privado `local` (docs/fases/fase-4-documentos.md §4.1).
 */
class GeneradorBoletaPdf
{
    public function __construct(private readonly BoletaDataBuilder $builder) {}

    /**
     * Genera o actualiza la boleta única de una inscripción hasta `lapso_hasta`.
     * Conserva el estado `publicada` si la boleta ya estaba publicada, o la
     * publica si `$publicar` es `true`.
     */
    public function generar(
        Inscripcion $inscripcion,
        int $lapsoHasta,
        User $actor,
        ?string $observacion = null,
        bool $publicar = false,
        ?ConfiguracionPlantel $plantel = null,
    ): Boleta {
        $paquete = $this->builder->construir($inscripcion, $lapsoHasta, $plantel, $observacion);

        $vista = $paquete['escala'] === EscalaEvaluacion::Numerica
            ? 'documentos.boletas.media-tecnica'
            : 'documentos.boletas.primaria';

        $pdf = Pdf::loadView($vista, $paquete['vista'])
            ->setPaper('letter', 'portrait');

        $bytes = $pdf->output();

        $ruta = $this->rutaArchivo($inscripcion);
        Storage::disk('local')->put($ruta, $bytes);

        $existente = Boleta::query()->where('inscripcion_id', $inscripcion->id)->first();
        $rutaAnterior = $existente?->archivo;

        $ahora = now();
        $eraPublicada = $existente?->estaPublicada() ?? false;
        $estadoFinal = ($publicar || $eraPublicada) ? EstadoBoleta::Publicada : EstadoBoleta::Borrador;

        $atributos = [
            'seccion_id' => $inscripcion->seccion_id,
            'periodo_escolar_id' => $inscripcion->periodo_escolar_id,
            'lapso_hasta' => $lapsoHasta,
            'estado' => $estadoFinal,
            'archivo' => $ruta,
            'hash_datos' => $paquete['hash_datos'],
            'observacion' => $paquete['vista']['observacion'],
            'generada_por' => $actor->id,
            'generada_at' => $ahora,
        ];

        if ($publicar && ! $eraPublicada) {
            $atributos['publicada_por'] = $actor->id;
            $atributos['publicada_at'] = $ahora;
        }

        $boleta = Boleta::query()->updateOrCreate(
            ['inscripcion_id' => $inscripcion->id],
            $atributos,
        );

        if (is_string($rutaAnterior) && $rutaAnterior !== '' && $rutaAnterior !== $ruta) {
            Storage::disk('local')->delete($rutaAnterior);
        }

        if ($publicar && ! $eraPublicada) {
            $inscripcion->loadMissing(['estudiante.representantes', 'periodoEscolar:id,nombre']);
            $estudiante = $inscripcion->estudiante;
            if ($estudiante !== null) {
                $periodoNombre = (string) ($inscripcion->periodoEscolar?->nombre ?? '');
                $estudianteNombre = $estudiante->nombreCompleto();
                foreach ($estudiante->representantes as $rep) {
                    if ($rep->trashed() || $rep->isSuspended()) {
                        continue;
                    }

                    $rep->notify(new BoletaPublicadaNotification(
                        boletaId: $boleta->id,
                        estudianteId: $estudiante->id,
                        estudianteNombre: $estudianteNombre,
                        periodoNombre: $periodoNombre,
                        lapsoHasta: $lapsoHasta,
                    ));
                }
            }
        }

        return $boleta;
    }

    private function rutaArchivo(Inscripcion $inscripcion): string
    {
        return "documentos/boletas/{$inscripcion->periodo_escolar_id}/{$inscripcion->seccion_id}/{$inscripcion->id}.pdf";
    }
}
