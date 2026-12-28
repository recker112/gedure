<?php

namespace Database\Seeders;

use App\Models\Finanzas\ConfiguracionFinanzas;
use Illuminate\Database\Seeder;

/**
 * Siembra de forma idempotente la configuración financiera base del plantel
 * (docs/fases/fase-5-finanzas.md §3.1).
 */
class FinanzasSeeder extends Seeder
{
    public function run(): void
    {
        ConfiguracionFinanzas::actual();
    }
}
