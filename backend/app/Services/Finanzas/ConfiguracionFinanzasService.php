<?php

namespace App\Services\Finanzas;

use App\Models\Finanzas\ConfiguracionFinanzas;
use App\Models\User;

/**
 * Gestión de la configuración global financiera (`configuracion_finanzas`,
 * docs/fases/fase-5-finanzas.md §3.1 y §6.1).
 */
class ConfiguracionFinanzasService
{
    public function obtener(): ConfiguracionFinanzas
    {
        return ConfiguracionFinanzas::actual()->load('actualizadaPor:id,name,username');
    }

    /**
     * @param  array<string, mixed>  $datos
     */
    public function actualizar(array $datos, User $actor): ConfiguracionFinanzas
    {
        $config = ConfiguracionFinanzas::actual();

        if (array_key_exists('meses_generacion', $datos) && is_array($datos['meses_generacion'])) {
            $meses = array_values(array_unique(array_map('intval', $datos['meses_generacion'])));
            sort($meses);
            $datos['meses_generacion'] = $meses === [] ? null : $meses;
        }

        $config->fill($datos);
        $config->actualizada_por = $actor->id;
        $config->save();

        return $config->fresh(['actualizadaPor:id,name,username']);
    }
}
