<?php

namespace App\Models\Documentos;

use App\Enums\Documentos\AmbitoPlantilla;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Models\User;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Plantilla `.docx` oficial del MPPE o constancia institucional
 * (`plantillas_documento`, docs/fases/fase-4-documentos.md §3.4).
 */
#[Table('plantillas_documento')]
#[Fillable([
    'tipo',
    'ambito',
    'nombre',
    'descripcion',
    'archivo',
    'nombre_original',
    'es_personalizada',
    'variables_detectadas',
    'actualizada_por',
])]
class PlantillaDocumento extends Model
{
    /**
     * Slots fijos del catálogo inicial de plantillas `.docx`.
     *
     * @return list<array{tipo: TipoDocumentoOficial, ambito: AmbitoPlantilla, nombre: string, descripcion: string}>
     */
    public static function catalogoInicial(): array
    {
        return [
            [
                'tipo' => TipoDocumentoOficial::ResumenFinal,
                'ambito' => AmbitoPlantilla::MediaTecnica,
                'nombre' => 'Resumen Final de Evaluación (Media Técnica)',
                'descripcion' => 'Planilla oficial consolidada por sección para menciones de Media Técnica (escala 1–20).',
            ],
            [
                'tipo' => TipoDocumentoOficial::ResumenFinal,
                'ambito' => AmbitoPlantilla::Primaria,
                'nombre' => 'Resumen Final de Evaluación (Primaria)',
                'descripcion' => 'Planilla oficial consolidada por sección para Educación Primaria (escala literal A–E).',
            ],
            [
                'tipo' => TipoDocumentoOficial::NotasCertificadas,
                'ambito' => AmbitoPlantilla::MediaTecnica,
                'nombre' => 'Certificación de Calificaciones (Media Técnica)',
                'descripcion' => 'Historial oficial de calificaciones aprobadas/definitivas de un estudiante en Media Técnica.',
            ],
            [
                'tipo' => TipoDocumentoOficial::ConstanciaEstudios,
                'ambito' => AmbitoPlantilla::General,
                'nombre' => 'Constancia de Estudios / Inscripción',
                'descripcion' => 'Constancia institucional de inscripción activa en un periodo escolar (Primaria y Media Técnica).',
            ],
        ];
    }

    /**
     * Garantiza de forma idempotente la existencia de los 4 slots del catálogo.
     *
     * @return Collection<int, self>
     */
    public static function asegurarCatalogo(): Collection
    {
        foreach (self::catalogoInicial() as $slot) {
            static::query()->firstOrCreate(
                [
                    'tipo' => $slot['tipo']->value,
                    'ambito' => $slot['ambito']->value,
                ],
                [
                    'nombre' => $slot['nombre'],
                    'descripcion' => $slot['descripcion'],
                    'es_personalizada' => false,
                ],
            );
        }

        return static::query()->orderBy('id')->get();
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tipo' => TipoDocumentoOficial::class,
            'ambito' => AmbitoPlantilla::class,
            'es_personalizada' => 'boolean',
            'variables_detectadas' => 'array',
        ];
    }

    /** Nombre de archivo de la plantilla base embebida en el repositorio. */
    public function nombreArchivoBase(): string
    {
        return "{$this->tipo->value}_{$this->ambito->value}.docx";
    }

    /** Ruta absoluta de la plantilla base embebida en el repositorio. */
    public function rutaBaseAbsoluta(): string
    {
        $dir = rtrim((string) config('documentos.plantillas_base_dir', resource_path('documentos/plantillas')), '/');

        return "{$dir}/{$this->nombreArchivoBase()}";
    }

    /** Ruta absoluta del archivo `.docx` vigente (personalizado si existe, o base). */
    public function rutaVigenteAbsoluta(): string
    {
        if ($this->es_personalizada && is_string($this->archivo) && $this->archivo !== '' && Storage::disk('local')->exists($this->archivo)) {
            return Storage::disk('local')->path($this->archivo);
        }

        return $this->rutaBaseAbsoluta();
    }

    /** Elimina el archivo personalizado del disco privado si existe. */
    public function borrarArchivoPersonalizado(): void
    {
        if (is_string($this->archivo) && $this->archivo !== '') {
            Storage::disk('local')->delete($this->archivo);
        }
    }

    /** @return BelongsTo<User, $this> */
    public function actualizadaPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actualizada_por')->withTrashed();
    }
}
