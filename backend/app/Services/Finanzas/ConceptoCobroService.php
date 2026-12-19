<?php

namespace App\Services\Finanzas;

use App\Enums\Academico\NivelEducativo;
use App\Enums\Finanzas\TipoConcepto;
use App\Models\Academico\PlanEstudio;
use App\Models\Finanzas\ConceptoCobro;
use App\Support\Dinero;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Catálogo de conceptos de cobro y tarifas (`conceptos_cobro`,
 * docs/fases/fase-5-finanzas.md §3.3 y §6.1).
 */
class ConceptoCobroService
{
    /**
     * @param  array<string, mixed>  $filtros
     * @return Collection<int, ConceptoCobro>
     */
    public function listar(array $filtros = []): Collection
    {
        $query = ConceptoCobro::query()
            ->with('planEstudio:id,nombre,nivel,codigo_ministerio')
            ->orderByDesc('activo')
            ->orderBy('tipo')
            ->orderBy('nombre');

        if (! empty($filtros['tipo']) && ($tipo = TipoConcepto::tryFrom((string) $filtros['tipo'])) !== null) {
            $query->where('tipo', $tipo->value);
        }

        if (array_key_exists('activo', $filtros) && $filtros['activo'] !== null && $filtros['activo'] !== '') {
            $activo = filter_var($filtros['activo'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($activo !== null) {
                $query->where('activo', $activo);
            }
        }

        if (! empty($filtros['nivel']) && ($nivel = NivelEducativo::tryFrom((string) $filtros['nivel'])) !== null) {
            $query->where('nivel', $nivel->value);
        }

        if (! empty($filtros['search']) && is_string($filtros['search'])) {
            $query->buscar($filtros['search']);
        }

        return $query->get();
    }

    /** @param array<string, mixed> $datos */
    public function crear(array $datos): ConceptoCobro
    {
        $nivel = $this->resolverNivel($datos['nivel'] ?? null, $datos['plan_estudio_id'] ?? null);

        $concepto = ConceptoCobro::create([
            'nombre' => trim((string) $datos['nombre']),
            'tipo' => $datos['tipo'],
            'moneda' => $datos['moneda'],
            'monto_centavos' => Dinero::desdeDecimal($datos['monto']),
            'aplica_becados' => (bool) ($datos['aplica_becados'] ?? false),
            'nivel' => $nivel,
            'plan_estudio_id' => $datos['plan_estudio_id'] ?? null,
            'activo' => (bool) ($datos['activo'] ?? true),
        ]);

        return $concepto->load('planEstudio:id,nombre,nivel,codigo_ministerio');
    }

    /** @param array<string, mixed> $datos */
    public function actualizar(ConceptoCobro $concepto, array $datos): ConceptoCobro
    {
        $planId = array_key_exists('plan_estudio_id', $datos)
            ? $datos['plan_estudio_id']
            : $concepto->plan_estudio_id;
        $nivelInput = array_key_exists('nivel', $datos)
            ? $datos['nivel']
            : $concepto->nivel?->value;

        $nivel = $this->resolverNivel($nivelInput, $planId);

        $concepto->fill([
            'nombre' => array_key_exists('nombre', $datos) ? trim((string) $datos['nombre']) : $concepto->nombre,
            'tipo' => $datos['tipo'] ?? $concepto->tipo->value,
            'moneda' => $datos['moneda'] ?? $concepto->moneda->value,
            'monto_centavos' => array_key_exists('monto', $datos)
                ? Dinero::desdeDecimal($datos['monto'])
                : $concepto->monto_centavos,
            'aplica_becados' => array_key_exists('aplica_becados', $datos)
                ? (bool) $datos['aplica_becados']
                : $concepto->aplica_becados,
            'nivel' => $nivel,
            'plan_estudio_id' => $planId,
            'activo' => array_key_exists('activo', $datos) ? (bool) $datos['activo'] : $concepto->activo,
        ]);

        $concepto->save();

        return $concepto->fresh(['planEstudio:id,nombre,nivel,codigo_ministerio']);
    }

    private function resolverNivel(?string $nivel, ?int $planEstudioId): ?string
    {
        if ($planEstudioId === null) {
            return $nivel;
        }

        $plan = PlanEstudio::query()->find($planEstudioId);
        if ($plan === null) {
            return $nivel;
        }

        if ($nivel !== null && $nivel !== $plan->nivel->value) {
            throw ValidationException::withMessages([
                'nivel' => [__('finanzas.concepto_nivel_incompatible')],
            ]);
        }

        return $plan->nivel->value;
    }
}
