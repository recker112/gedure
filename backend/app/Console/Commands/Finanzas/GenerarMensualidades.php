<?php

namespace App\Console\Commands\Finanzas;

use App\Services\Finanzas\LoteDeudaService;
use Illuminate\Console\Command;

/**
 * Evalúa y encola los lotes mensuales automáticos de deuda desde `schedule`
 * (docs/fases/fase-5-finanzas.md §4.2).
 */
class GenerarMensualidades extends Command
{
    protected $signature = 'finanzas:generar-mensualidades';

    protected $description = 'Genera lotes automáticos de mensualidades del mes en curso según configuración financiera.';

    public function handle(LoteDeudaService $service): int
    {
        $resultado = $service->encolarMensualidadesAutomaticas();

        if ($resultado['motivo'] !== null) {
            $this->line($resultado['motivo']);

            return self::SUCCESS;
        }

        $cantidad = count($resultado['encolados']);
        $this->info("Lotes automáticos encolados: {$cantidad}.");

        return self::SUCCESS;
    }
}
