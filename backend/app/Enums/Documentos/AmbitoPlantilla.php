<?php

namespace App\Enums\Documentos;

/**
 * Ámbito educativo al que aplica una plantilla `.docx` (`plantillas_documento.ambito`).
 *
 * Evita `NULL` en el índice único `(tipo, ambito)` de MariaDB.
 */
enum AmbitoPlantilla: string
{
    case Primaria = 'primaria';
    case MediaTecnica = 'media_tecnica';
    case General = 'general';

    public function label(): string
    {
        return match ($this) {
            self::Primaria => 'Primaria',
            self::MediaTecnica => 'Media Técnica',
            self::General => 'General',
        };
    }
}
