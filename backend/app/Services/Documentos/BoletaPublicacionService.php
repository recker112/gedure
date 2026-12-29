<?php

namespace App\Services\Documentos;

use App\Enums\Documentos\EstadoBoleta;
use App\Http\Resources\Documentos\BoletaResource;
use App\Models\Academico\PeriodoEscolar;
use App\Models\Academico\Seccion;
use App\Models\Documentos\Boleta;
use App\Models\User;
use App\Notifications\Documentos\BoletaPublicadaNotification;

/**
 * Publicación, despublicación y notificación de boletas escolares
 * (individual, por sección o por periodo escolar).
 */
class BoletaPublicacionService
{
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
}
