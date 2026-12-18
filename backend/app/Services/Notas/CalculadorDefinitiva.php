<?php

namespace App\Services\Notas;

use App\Enums\Notas\NotaLiteral;

/**
 * Cálculos puros de evaluación académica según las reglas aprobadas
 * (docs/fases/fase-3-notas.md §3.1):
 * - Media Técnica (1–20): mínima aprobatoria 10; promedio de 3 lapsos redondeado
 *   al entero con `≥ 0,5` sube (`PHP_ROUND_HALF_UP`).
 * - Revisión (1.ª y 2.ª forma): la última forma rendida sustituye la definitiva anual.
 * - Cuaderno opcional: suma ponderada por porcentaje (debe sumar 100%), acotada a 1..20.
 * - Primaria (A–E): sugerencia del literal anual por promedio ordinal (A=5..E=1).
 */
final class CalculadorDefinitiva
{
    public const NOTA_MINIMA = 1;

    public const NOTA_MAXIMA = 20;

    public const NOTA_MINIMA_APROBATORIA = 10;

    /** Redondeo oficial MPPE: `≥ 0,5` sube al entero superior. */
    public static function redondearMp(float $valor): int
    {
        return (int) round($valor, 0, PHP_ROUND_HALF_UP);
    }

    /**
     * Calcula el resumen definitivo anual en escala numérica (`1–20`).
     *
     * @param  list<int|null>  $notasLapsos  Notas de los 3 lapsos (`[L1, L2, L3]`).
     * @return array{
     *     promedio_raw: float|null,
     *     promedio_final: int|null,
     *     definitiva: int|null,
     *     aprobada: bool|null,
     *     con_revision: bool,
     *     completa: bool
     * }
     */
    public static function definitivaNumerica(
        array $notasLapsos,
        ?int $revisionForma1 = null,
        ?int $revisionForma2 = null,
    ): array {
        $validas = array_values(array_filter($notasLapsos, fn ($n) => $n !== null));
        $completa = count($validas) === 3;

        $promedioRaw = $completa ? round(array_sum($validas) / 3, 2) : null;
        $promedioFinal = $completa ? self::redondearMp(array_sum($validas) / 3) : null;

        if ($revisionForma2 !== null) {
            $definitiva = $revisionForma2;
            $conRevision = true;
        } elseif ($revisionForma1 !== null) {
            $definitiva = $revisionForma1;
            $conRevision = true;
        } else {
            $definitiva = $promedioFinal;
            $conRevision = false;
        }

        return [
            'promedio_raw' => $promedioRaw,
            'promedio_final' => $promedioFinal,
            'definitiva' => $definitiva,
            'aprobada' => $definitiva !== null ? $definitiva >= self::NOTA_MINIMA_APROBATORIA : null,
            'con_revision' => $conRevision,
            'completa' => $completa,
        ];
    }

    /**
     * Calcula la nota de lapso (`1–20`) a partir de evaluaciones parciales
     * ponderadas por porcentaje (`porcentaje` debe sumar exactamente 100).
     *
     * @param  list<array{porcentaje: int, nota: float|int|null}>  $items
     */
    public static function definitivaDesdeParciales(array $items, bool $tratarVaciasComoCero = false): ?int
    {
        if ($items === []) {
            return null;
        }

        $totalPorcentaje = 0;
        $acumulado = 0.0;

        foreach ($items as $item) {
            $porcentaje = (int) $item['porcentaje'];
            $totalPorcentaje += $porcentaje;

            if ($item['nota'] === null) {
                if (! $tratarVaciasComoCero) {
                    return null;
                }
                $nota = 0.0;
            } else {
                $nota = (float) $item['nota'];
            }

            $acumulado += $nota * ($porcentaje / 100.0);
        }

        if ($totalPorcentaje !== 100) {
            return null;
        }

        return max(self::NOTA_MINIMA, min(self::NOTA_MAXIMA, self::redondearMp($acumulado)));
    }

    /**
     * Sugiere un literal anual de Primaria a partir de los literales cargados
     * en los lapsos (promedio ordinal `A=5..E=1` redondeado `HALF_UP`).
     *
     * @param  list<NotaLiteral|null>  $literales
     */
    public static function literalSugerido(array $literales): ?NotaLiteral
    {
        $validos = array_values(array_filter($literales, fn ($l) => $l instanceof NotaLiteral));

        if ($validos === []) {
            return null;
        }

        $suma = array_sum(array_map(fn (NotaLiteral $l) => $l->valorOrdinal(), $validos));

        return NotaLiteral::desdeOrdinal(self::redondearMp($suma / count($validos)));
    }
}
