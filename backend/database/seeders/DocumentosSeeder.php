<?php

namespace Database\Seeders;

use App\Models\Documentos\ConfiguracionPlantel;
use App\Models\Documentos\PlantillaDocumento;
use Illuminate\Database\Seeder;

/**
 * Siembra de forma idempotente la configuración base del plantel y los 4 slots
 * de plantillas `.docx` del MPPE (docs/fases/fase-4-documentos.md §3.1 y §3.4).
 */
class DocumentosSeeder extends Seeder
{
    public function run(): void
    {
        ConfiguracionPlantel::actual();
        PlantillaDocumento::asegurarCatalogo();
    }
}
