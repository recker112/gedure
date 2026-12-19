<?php

namespace App\Console\Commands\Finanzas;

use App\Services\Finanzas\TasaBcvService;
use Illuminate\Console\Command;
use RuntimeException;

/**
 * Sincroniza la tasa oficial del BCV desde el contenedor `schedule`
 * (docs/fases/fase-5-finanzas.md §4.1).
 */
class SincronizarTasaBcv extends Command
{
    protected $signature = 'finanzas:sincronizar-bcv';

    protected $description = 'Sincroniza la tasa de cambio oficial del BCV (USD → VES).';

    public function handle(TasaBcvService $service): int
    {
        try {
            $tasa = $service->sincronizar();
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $this->info("Tasa vigente {$tasa->fecha_valor->toDateString()}: {$tasa->tasaDecimal()} Bs./USD ({$tasa->origen->value}).");

        return self::SUCCESS;
    }
}
