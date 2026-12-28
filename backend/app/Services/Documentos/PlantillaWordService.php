<?php

namespace App\Services\Documentos;

use App\Enums\Documentos\AmbitoPlantilla;
use App\Enums\Documentos\TipoDocumentoOficial;
use App\Models\Documentos\PlantillaDocumento;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpWord\TemplateProcessor;
use Throwable;

/**
 * Gestión de las plantillas `.docx` del MPPE y constancias
 * (docs/fases/fase-4-documentos.md §5.2 y §7.3).
 */
class PlantillaWordService
{
    /**
     * Lista los 4 slots de plantillas con sus variables detectadas, alertas de
     * variables desconocidas y catálogo completo de marcadores soportados.
     *
     * @return list<array<string, mixed>>
     */
    public function listar(): array
    {
        $plantillas = PlantillaDocumento::asegurarCatalogo();
        $plantillas->load('actualizadaPor:id,name');

        return $plantillas->map(fn (PlantillaDocumento $p) => $this->formatear($p))->values()->all();
    }

    /** Busca una plantilla por tipo y ámbito (asegurando el catálogo si aún no existe). */
    public function obtenerPorSlot(TipoDocumentoOficial $tipo, AmbitoPlantilla $ambito): PlantillaDocumento
    {
        PlantillaDocumento::asegurarCatalogo();

        return PlantillaDocumento::query()
            ->where('tipo', $tipo->value)
            ->where('ambito', $ambito->value)
            ->firstOrFail();
    }

    /**
     * Valida el `.docx` subido con `TemplateProcessor`, lo almacena en el disco
     * privado `local` y registra sus variables detectadas.
     *
     * @return array<string, mixed>
     */
    public function subirArchivo(User $actor, PlantillaDocumento $plantilla, UploadedFile $archivo): array
    {
        $tmpPath = $archivo->getRealPath() ?: $archivo->path();
        $variables = $this->extraerVariables($tmpPath);

        $bytes = @file_get_contents($tmpPath);
        if ($bytes === false || $bytes === '') {
            throw ValidationException::withMessages(['archivo' => [__('documentos.plantilla_invalida')]]);
        }

        $ruta = "documentos/plantillas/{$plantilla->tipo->value}_{$plantilla->ambito->value}.docx";
        Storage::disk('local')->put($ruta, $bytes);

        $plantilla->forceFill([
            'archivo' => $ruta,
            'nombre_original' => mb_substr($archivo->getClientOriginalName(), 0, 180),
            'es_personalizada' => true,
            'variables_detectadas' => $variables,
            'actualizada_por' => $actor->id,
        ])->save();

        $plantilla->load('actualizadaPor:id,name');

        return $this->formatear($plantilla);
    }

    /**
     * Elimina el archivo personalizado y restaura la plantilla base del sistema.
     *
     * @return array<string, mixed>
     */
    public function restaurarBase(User $actor, PlantillaDocumento $plantilla): array
    {
        $plantilla->borrarArchivoPersonalizado();

        $variablesBase = $this->extraerVariablesSilencioso($plantilla->rutaBaseAbsoluta());

        $plantilla->forceFill([
            'archivo' => null,
            'nombre_original' => null,
            'es_personalizada' => false,
            'variables_detectadas' => $variablesBase,
            'actualizada_por' => $actor->id,
        ])->save();

        $plantilla->load('actualizadaPor:id,name');

        return $this->formatear($plantilla);
    }

    /**
     * Ruta absoluta y nombre de descarga de una plantilla (vigente o base).
     *
     * @return array{ruta: string, nombre: string}
     */
    public function rutaParaDescarga(PlantillaDocumento $plantilla, bool $base = false): array
    {
        if ($base || ! $plantilla->es_personalizada) {
            return [
                'ruta' => $plantilla->rutaBaseAbsoluta(),
                'nombre' => $plantilla->nombreArchivoBase(),
            ];
        }

        return [
            'ruta' => $plantilla->rutaVigenteAbsoluta(),
            'nombre' => $plantilla->nombre_original ?: $plantilla->nombreArchivoBase(),
        ];
    }

    /** @return array<string, mixed> */
    public function formatear(PlantillaDocumento $plantilla): array
    {
        $detectadas = $plantilla->variables_detectadas;
        if (! is_array($detectadas)) {
            $detectadas = $this->extraerVariablesSilencioso($plantilla->rutaVigenteAbsoluta());
        }

        $analisis = MarcadoresPlantilla::analizar($plantilla->tipo, $plantilla->ambito, $detectadas);

        return [
            'id' => $plantilla->id,
            'tipo' => $plantilla->tipo->value,
            'tipo_label' => $plantilla->tipo->label(),
            'ambito' => $plantilla->ambito->value,
            'ambito_label' => $plantilla->ambito->label(),
            'nombre' => $plantilla->nombre,
            'descripcion' => $plantilla->descripcion,
            'es_personalizada' => (bool) $plantilla->es_personalizada,
            'nombre_original' => $plantilla->nombre_original,
            'variables_detectadas' => $analisis['detectadas'],
            'variables_desconocidas' => $analisis['desconocidas'],
            'marcadores_disponibles' => MarcadoresPlantilla::catalogo($plantilla->tipo, $plantilla->ambito),
            'actualizada_por' => $plantilla->relationLoaded('actualizadaPor') && $plantilla->actualizadaPor ? [
                'id' => $plantilla->actualizadaPor->id,
                'name' => $plantilla->actualizadaPor->name,
            ] : null,
            'updated_at' => $plantilla->updated_at?->toJSON(),
        ];
    }

    /** @return list<string> */
    private function extraerVariables(string $ruta): array
    {
        try {
            $tp = new TemplateProcessor($ruta);

            return array_values(array_unique($tp->getVariables()));
        } catch (Throwable) {
            throw ValidationException::withMessages(['archivo' => [__('documentos.plantilla_invalida')]]);
        }
    }

    /** @return list<string> */
    private function extraerVariablesSilencioso(string $ruta): array
    {
        if (! is_file($ruta)) {
            return [];
        }

        try {
            $tp = new TemplateProcessor($ruta);

            return array_values(array_unique($tp->getVariables()));
        } catch (Throwable) {
            return [];
        }
    }
}
