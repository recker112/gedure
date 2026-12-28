<?php

namespace App\Enums\Usuarios;

/**
 * Tipo de vivienda (`estudiantes.tipo_vivienda`, los 10 valores históricos del
 * colegio en docs/fases/fase-1-usuarios.md §2.3).
 */
enum TipoVivienda: string
{
    case Apto = 'apto';
    case AptoQuinta = 'apto_quinta';
    case Casa = 'casa';
    case CasaQuinta = 'casa_quinta';
    case Quinta = 'quinta';
    case RanchoBarrio = 'rancho_barrio';
    case Refugio = 'refugio';
    case CasaVecindad = 'casa_vecindad';
    case Improvisado = 'improvisado';
    case RanchoRural = 'rancho_rural';

    public function label(): string
    {
        return __('usuarios.tipo_vivienda.'.$this->value);
    }
}
