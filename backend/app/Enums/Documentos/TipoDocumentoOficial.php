<?php

namespace App\Enums\Documentos;

/**
 * Tipos de documentos oficiales del MPPE gestionados mediante plantillas `.docx`.
 */
enum TipoDocumentoOficial: string
{
    case ResumenFinal = 'resumen_final';
    case NotasCertificadas = 'notas_certificadas';
    case ConstanciaEstudios = 'constancia_estudios';

    public function label(): string
    {
        return match ($this) {
            self::ResumenFinal => 'Resumen Final de Evaluación',
            self::NotasCertificadas => 'Certificación de Calificaciones',
            self::ConstanciaEstudios => 'Constancia de Estudios',
        };
    }
}
