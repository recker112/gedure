<?php

namespace App\Services\Finanzas\Parsers;

/**
 * Resultado completo de parsear un estado de cuenta bancario.
 */
final readonly class ResultadoParseoEstadoCuenta
{
    /**
     * @param  array<string, string>  $columnasDetectadas
     * @param  list<FilaMovimientoParseada>  $movimientos
     * @param  list<array{fila: int, motivo: string}>  $incidencias
     */
    public function __construct(
        public string $formatoUsado,
        public array $columnasDetectadas,
        public int $totalFilas,
        public array $movimientos,
        public array $incidencias,
    ) {}
}
