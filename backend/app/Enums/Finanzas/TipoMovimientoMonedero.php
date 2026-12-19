<?php

namespace App\Enums\Finanzas;

/** Tipo de movimiento en el libro mayor inmutable del monedero. */
enum TipoMovimientoMonedero: string
{
    case CreditoManual = 'credito_manual';
    case DebitoManual = 'debito_manual';
    case PagoVerificado = 'pago_verificado';
    case PagoDeuda = 'pago_deuda';
    case ReversoPagoDeuda = 'reverso_pago_deuda';
    case TransferenciaEntrada = 'transferencia_entrada';
    case TransferenciaSalida = 'transferencia_salida';
}
