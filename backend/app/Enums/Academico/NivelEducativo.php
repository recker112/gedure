<?php

namespace App\Enums\Academico;

/**
 * Nivel educativo de un plan de estudio (`planes_estudio.nivel`,
 * docs/fases/fase-2-academico.md §2.3).
 *
 * El plantel no tiene media general: primaria cubre 1.º–6.º grado y cada
 * mención técnica cubre 1.º–6.º año.
 */
enum NivelEducativo: string
{
    case Primaria = 'primaria';
    case MediaTecnica = 'media_tecnica';

    public function label(): string
    {
        return __('academico.nivel_educativo.'.$this->value);
    }

    /** Escala de evaluación oficial correspondiente al nivel. */
    public function escala(): EscalaEvaluacion
    {
        return match ($this) {
            self::Primaria => EscalaEvaluacion::Literal,
            self::MediaTecnica => EscalaEvaluacion::Numerica,
        };
    }

    /**
     * Plantilla estándar de los 6 grados del nivel (decisión 1).
     * En Primaria 6.º grado NO egresa (promueve a 1.er año de una mención);
     * en Media Técnica 6.º año sí marca `es_egreso = true`.
     *
     * @return list<array{orden: int, nombre: string, nombre_corto: string, es_egreso: bool}>
     */
    public function gradosPlantilla(): array
    {
        return match ($this) {
            self::Primaria => [
                ['orden' => 1, 'nombre' => '1.er Grado', 'nombre_corto' => '1G', 'es_egreso' => false],
                ['orden' => 2, 'nombre' => '2.º Grado', 'nombre_corto' => '2G', 'es_egreso' => false],
                ['orden' => 3, 'nombre' => '3.er Grado', 'nombre_corto' => '3G', 'es_egreso' => false],
                ['orden' => 4, 'nombre' => '4.º Grado', 'nombre_corto' => '4G', 'es_egreso' => false],
                ['orden' => 5, 'nombre' => '5.º Grado', 'nombre_corto' => '5G', 'es_egreso' => false],
                ['orden' => 6, 'nombre' => '6.º Grado', 'nombre_corto' => '6G', 'es_egreso' => false],
            ],
            self::MediaTecnica => [
                ['orden' => 1, 'nombre' => '1.er Año', 'nombre_corto' => '1A', 'es_egreso' => false],
                ['orden' => 2, 'nombre' => '2.º Año', 'nombre_corto' => '2A', 'es_egreso' => false],
                ['orden' => 3, 'nombre' => '3.er Año', 'nombre_corto' => '3A', 'es_egreso' => false],
                ['orden' => 4, 'nombre' => '4.º Año', 'nombre_corto' => '4A', 'es_egreso' => false],
                ['orden' => 5, 'nombre' => '5.º Año', 'nombre_corto' => '5A', 'es_egreso' => false],
                ['orden' => 6, 'nombre' => '6.º Año', 'nombre_corto' => '6A', 'es_egreso' => true],
            ],
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
