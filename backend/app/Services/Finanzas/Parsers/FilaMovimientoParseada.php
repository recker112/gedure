<?php

namespace App\Services\Finanzas\Parsers;

/**
 * Crédito bancario extraído de un estado de cuenta.
 */
final readonly class FilaMovimientoParseada
{
    public function __construct(
        public int $numeroFila,
        public string $fechaMovimiento,
        public string $referencia,
        public string $referenciaNormalizada,
        public ?string $referenciaSecundaria,
        public ?string $referenciaSecundariaNormalizada,
        public ?string $bancoOrigenCodigo,
        public int $montoVesCentavos,
        public ?string $descripcion,
    ) {}
}
